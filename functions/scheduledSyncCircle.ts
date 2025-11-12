import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

// This function is designed to be called by a cron job or scheduler
// Set up in your hosting environment to run daily at a specific time

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Validate this is a scheduled call (check for cron secret or service role)
    const cronSecret = Deno.env.get('CRON_SECRET');
    const authHeader = req.headers.get('Authorization');
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const apiKey = Deno.env.get('CIRCLE_SO_API_KEY');
    const communityId = Deno.env.get('CIRCLE_SO_COMMUNITY_ID');

    if (!apiKey || !communityId) {
      return Response.json({ 
        error: 'Circle.so credentials not configured',
        message: 'Please set CIRCLE_SO_API_KEY and CIRCLE_SO_COMMUNITY_ID in settings'
      }, { status: 400 });
    }

    let allMembers = [];
    let page = 1;
    let hasMore = true;

    // Fetch all members with pagination
    while (hasMore) {
      const response = await fetch(
        `https://app.circle.so/api/v1/community_members?community_id=${communityId}&page=${page}&per_page=100`,
        {
          headers: {
            'Authorization': `Token ${apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Circle.so API error: ${response.statusText}`);
      }

      const data = await response.json();
      const members = data.community_members || [];
      allMembers = allMembers.concat(members);

      hasMore = members.length === 100;
      page++;
    }

    let synced = 0;
    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const circleMember of allMembers) {
      try {
        const memberEmail = circleMember.email;
        
        if (!memberEmail) {
          skipped++;
          continue;
        }

        // Check if user exists by email
        const existingUsers = await base44.asServiceRole.entities.User.filter({ 
          email: memberEmail 
        });

        const memberData = {
          circle_so_id: circleMember.id.toString(),
          last_sync_date: new Date().toISOString()
        };

        // Map Circle.so profile data
        if (circleMember.bio) {
          memberData.bio = circleMember.bio;
        }

        if (circleMember.headline) {
          memberData.interests = circleMember.headline.split(',').map(i => i.trim()).filter(i => i);
        }

        if (existingUsers && existingUsers.length > 0) {
          // Update existing user's circle_so_id
          const existingUser = existingUsers[0];
          
          // Only update if circle_so_id is different or not set
          if (existingUser.circle_so_id !== circleMember.id.toString()) {
            await base44.asServiceRole.entities.User.update(existingUser.id, {
              circle_so_id: circleMember.id.toString()
            });
          }

          // Update or create Member record
          const existingMembers = await base44.asServiceRole.entities.Member.filter({ 
            created_by: existingUser.email 
          });
          
          if (existingMembers && existingMembers.length > 0) {
            // Only update if data has changed
            const existingMember = existingMembers[0];
            if (existingMember.circle_so_id !== circleMember.id.toString()) {
              await base44.asServiceRole.entities.Member.update(existingMember.id, memberData);
              updated++;
            } else {
              skipped++;
            }
          } else {
            await base44.asServiceRole.entities.Member.create(memberData);
            created++;
          }
        } else {
          skipped++;
          console.log(`User not found for Circle.so member: ${memberEmail}`);
        }

        synced++;
      } catch (memberError) {
        console.error(`Error syncing Circle.so member:`, memberError);
      }
    }

    // Log sync result
    console.log(`Circle.so scheduled sync completed: ${synced} processed, ${created} created, ${updated} updated, ${skipped} skipped`);

    return Response.json({ 
      success: true,
      scheduled: true,
      synced,
      created,
      updated,
      skipped,
      timestamp: new Date().toISOString(),
      message: `Scheduled Circle.so sync completed: ${synced} members processed`
    });

  } catch (error) {
    console.error('Scheduled Circle.so sync error:', error);
    return Response.json({ 
      error: error.message,
      details: 'Check server logs for more information'
    }, { status: 500 });
  }
});