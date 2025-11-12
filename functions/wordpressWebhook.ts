import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    // Validate webhook signature if configured
    const webhookSecret = Deno.env.get('WORDPRESS_WEBHOOK_SECRET');
    if (webhookSecret) {
      const signature = req.headers.get('X-WP-Signature');
      // In production, validate signature here
    }

    const payload = await req.json();
    const base44 = createClientFromRequest(req);

    // WordPress webhook payload structure
    const { action, user } = payload; // action: 'created', 'updated', 'deleted'

    if (!user || !user.email) {
      return Response.json({ error: 'Invalid payload' }, { status: 400 });
    }

    let result;

    if (action === 'created' || action === 'updated') {
      // Check if user exists in Base44
      const existingUsers = await base44.asServiceRole.entities.User.filter({ 
        email: user.email 
      });

      const memberData = {
        wordpress_id: user.id?.toString(),
        last_sync_date: new Date().toISOString()
      };

      // Extract membership tier from metadata
      if (user.meta_data) {
        const tierMeta = user.meta_data.find(m => m.key === 'membership_tier');
        if (tierMeta) {
          memberData.membership_tier = tierMeta.value;
          
          // Set guest allowance based on tier
          const guestAllowances = {
            'online': 0,
            'tdh': 6,
            'marquee': 8,
            'business': 12
          };
          memberData.annual_guest_allowance = guestAllowances[tierMeta.value] || 0;
          
          // Only reset guests_remaining on creation
          if (action === 'created') {
            memberData.guests_remaining = memberData.annual_guest_allowance;
          }
        }

        // Extract profile data
        const bioMeta = user.meta_data.find(m => m.key === 'bio');
        if (bioMeta) memberData.bio = bioMeta.value;

        const interestsMeta = user.meta_data.find(m => m.key === 'interests');
        if (interestsMeta) {
          memberData.interests = Array.isArray(interestsMeta.value) 
            ? interestsMeta.value 
            : interestsMeta.value.split(',').map(i => i.trim());
        }
      }

      if (existingUsers && existingUsers.length > 0) {
        // Update existing user
        const existingUser = existingUsers[0];
        await base44.asServiceRole.entities.User.update(existingUser.id, {
          wordpress_id: user.id?.toString(),
          full_name: user.display_name || user.first_name + ' ' + user.last_name
        });

        // Update or create Member record
        const existingMembers = await base44.asServiceRole.entities.Member.filter({ 
          created_by: existingUser.email 
        });
        
        if (existingMembers && existingMembers.length > 0) {
          // Don't overwrite guests_remaining on update
          const updateData = { ...memberData };
          delete updateData.guests_remaining;
          result = await base44.asServiceRole.entities.Member.update(existingMembers[0].id, updateData);
        } else {
          result = await base44.asServiceRole.entities.Member.create(memberData);
        }
      } else {
        // User doesn't exist - note that user creation should happen through Base44 auth
        console.log(`User not found in Base44: ${user.email}`);
        result = { note: 'User not found in Base44, skipping member sync' };
      }

      // Send notification if member tier changed
      if (action === 'updated' && memberData.membership_tier) {
        await base44.asServiceRole.entities.Notification.create({
          user_email: user.email,
          title: "Membership Updated",
          message: `Your membership has been updated to ${memberData.membership_tier} tier.`,
          type: "membership"
        });
      }
    }

    return Response.json({ 
      success: true,
      action,
      user_email: user.email,
      result
    });

  } catch (error) {
    console.error('WordPress webhook error:', error);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});