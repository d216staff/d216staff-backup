import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const apiKey = Deno.env.get('CIRCLE_API_KEY');
    const communityId = Deno.env.get('CIRCLE_COMMUNITY_ID');

    if (!apiKey || !communityId) {
      return Response.json({ 
        error: 'Circle.so credentials not configured',
        message: 'Please set CIRCLE_API_KEY and CIRCLE_COMMUNITY_ID in settings'
      }, { status: 400 });
    }

    // Fetch members from Circle.so
    console.log(`Fetching from Circle.so community: ${communityId}`);
    const response = await fetch(`https://app.circle.so/api/v1/community_members?community_id=${communityId}&per_page=100`, {
      headers: {
        'Authorization': `Token ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Circle.so API Error Response:', errorText);
      throw new Error(`Circle.so API error (${response.status}): ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Circle.so API Response:', JSON.stringify(data, null, 2));
    const circleMembers = data.community_members || [];
    console.log(`Found ${circleMembers.length} members in Circle.so`);
    
    let synced = 0;
    let created = 0;
    let updated = 0;

    for (const circleMember of circleMembers) {
      try {
        const memberEmail = circleMember.email;
        console.log(`Processing Circle.so member: ${memberEmail}`);
        
        // Check if user exists by circle_so_id or email
        const existingUsers = await base44.asServiceRole.entities.User.filter({ 
          email: memberEmail 
        });

        const memberData = {
          circle_so_id: circleMember.id.toString(),
          last_sync_date: new Date().toISOString(),
          bio: circleMember.bio || null,
          profile_photo_url: circleMember.avatar_url || null
        };

        // Map Circle.so profile data
        if (circleMember.name) {
          memberData.bio = circleMember.bio || '';
        }

        if (existingUsers && existingUsers.length > 0) {
          // Update existing user's circle_so_id
          const existingUser = existingUsers[0];
          await base44.asServiceRole.entities.User.update(existingUser.id, {
            circle_so_id: circleMember.id.toString()
          });

          // Update or create Member record
          const existingMembers = await base44.asServiceRole.entities.Member.filter({ 
            created_by: existingUser.email 
          });
          
          if (existingMembers && existingMembers.length > 0) {
            await base44.asServiceRole.entities.Member.update(existingMembers[0].id, memberData);
            updated++;
          } else {
            await base44.asServiceRole.entities.Member.create(memberData);
            created++;
          }
        } else {
          console.log(`User not found for Circle.so member: ${memberEmail}`);
        }

        synced++;
      } catch (memberError) {
        console.error(`Error syncing Circle.so member:`, memberError);
      }
    }

    return Response.json({ 
      success: true,
      synced,
      created,
      updated,
      message: `Synced ${synced} members from Circle.so (${created} created, ${updated} updated)`
    });

  } catch (error) {
    console.error('Circle.so sync error:', error);
    return Response.json({ 
      error: error.message,
      details: 'Check server logs for more information'
    }, { status: 500 });
  }
});