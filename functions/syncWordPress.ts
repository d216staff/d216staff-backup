import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const wpUrl = Deno.env.get('WORDPRESS_API_URL');
    const wpKey = Deno.env.get('WORDPRESS_API_KEY');

    if (!wpUrl || !wpKey) {
      return Response.json({ 
        error: 'WordPress credentials not configured',
        message: 'Please set WORDPRESS_API_URL and WORDPRESS_API_KEY in settings'
      }, { status: 400 });
    }

    // Fetch members from WordPress/WooCommerce
    // Try as query params first (WooCommerce REST API standard)
    const url = new URL(`${wpUrl}/wp-json/wc/v3/customers`);
    const [consumerKey, consumerSecret] = wpKey.includes(':') ? wpKey.split(':') : [wpKey, ''];
    
    if (consumerSecret) {
      url.searchParams.append('consumer_key', consumerKey);
      url.searchParams.append('consumer_secret', consumerSecret);
    }
    
    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error(`WordPress API error: ${response.statusText}`);
    }

    const wpMembers = await response.json();
    let synced = 0;
    let created = 0;
    let updated = 0;

    for (const wpMember of wpMembers) {
      try {
        // Check if user exists by wordpress_id or email
        const existingUsers = await base44.asServiceRole.entities.User.filter({ 
          email: wpMember.email 
        });

        const memberData = {
          wordpress_id: wpMember.id.toString(),
          last_sync_date: new Date().toISOString()
        };

        // Determine membership tier from WooCommerce metadata
        if (wpMember.meta_data) {
          const tierMeta = wpMember.meta_data.find(m => m.key === 'membership_tier');
          if (tierMeta) {
            memberData.membership_tier = tierMeta.value;
          }
          
          // Get annual guest allowance based on tier
          const guestMeta = wpMember.meta_data.find(m => m.key === 'annual_guest_allowance');
          if (guestMeta) {
            memberData.annual_guest_allowance = parseInt(guestMeta.value);
          } else {
            // Default allowances by tier if not in metadata
            const tierAllowances = {
              'business': 12,
              'marquee': 8,
              'tdh': 6,
              'online': 0
            };
            memberData.annual_guest_allowance = tierAllowances[memberData.membership_tier] || 0;
          }
          
          // Get current guests remaining or reset to full allowance
          const guestsRemainingMeta = wpMember.meta_data.find(m => m.key === 'guests_remaining');
          if (guestsRemainingMeta) {
            memberData.guests_remaining = parseInt(guestsRemainingMeta.value);
          } else {
            memberData.guests_remaining = memberData.annual_guest_allowance;
          }

          // Get membership signup/renewal date for annual reset
          const joinedMeta = wpMember.meta_data.find(m => m.key === 'membership_start_date');
          if (joinedMeta) {
            memberData.joined_date = joinedMeta.value;
          }
        }

        if (existingUsers && existingUsers.length > 0) {
          // Update existing user's wordpress_id
          const existingUser = existingUsers[0];
          await base44.asServiceRole.entities.User.update(existingUser.id, {
            wordpress_id: wpMember.id.toString()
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
          // Create new user (Note: In production, you'd use WordPress webhook for user creation)
          // For now, we'll just create member records for existing users
          console.log(`User not found for WordPress member: ${wpMember.email}`);
        }

        synced++;
      } catch (memberError) {
        console.error(`Error syncing member ${wpMember.email}:`, memberError);
      }
    }

    return Response.json({ 
      success: true,
      synced,
      created,
      updated,
      message: `Synced ${synced} members from WordPress (${created} created, ${updated} updated)`
    });

  } catch (error) {
    console.error('WordPress sync error:', error);
    return Response.json({ 
      error: error.message,
      details: 'Check server logs for more information'
    }, { status: 500 });
  }
});