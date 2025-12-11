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
        message: 'Please set WORDPRESS_API_URL and WORDPRESS_API_KEY in format: consumer_key:consumer_secret'
      }, { status: 400 });
    }

    // Parse consumer key and secret
    const parts = wpKey.split(':');
    if (parts.length !== 2) {
      return Response.json({ 
        error: 'Invalid WORDPRESS_API_KEY format',
        message: 'WORDPRESS_API_KEY must be in format: consumer_key:consumer_secret (e.g., ck_xxx:cs_xxx)'
      }, { status: 400 });
    }
    
    const [consumerKey, consumerSecret] = parts;

    // Fetch members from WordPress/WooCommerce using query params
    const url = new URL(`${wpUrl}/wp-json/wc/v3/customers`);
    url.searchParams.append('consumer_key', consumerKey);
    url.searchParams.append('consumer_secret', consumerSecret);
    url.searchParams.append('per_page', '100');
    
    console.log('Fetching from URL:', url.origin + url.pathname);
    const response = await fetch(url.toString());

    if (!response.ok) {
      const errorText = await response.text();
      console.error('WordPress API Error Response:', errorText);
      throw new Error(`WordPress API error (${response.status}): ${response.statusText} - ${errorText}`);
    }

    const wpMembers = await response.json();
    console.log(`Found ${wpMembers.length} customers in WooCommerce`);
    let synced = 0;
    let created = 0;
    let updated = 0;

    for (const wpMember of wpMembers) {
      try {
        console.log(`Processing WooCommerce customer: ${wpMember.email}`);
        
        // Check if user exists by wordpress_id or email
        const existingUsers = await base44.asServiceRole.entities.User.filter({ 
          email: wpMember.email 
        });

        const memberData = {
          wordpress_id: wpMember.id.toString(),
          last_sync_date: new Date().toISOString(),
          profile_photo_url: wpMember.avatar_url || null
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