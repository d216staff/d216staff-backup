import { createClientFromRequest } from './_shared/base44-compat.ts';

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const base44 = createClientFromRequest(req);

    // Eventbrite webhook payload structure
    const { config, api_url } = payload;

    if (!api_url) {
      return Response.json({ error: 'Invalid webhook payload' }, { status: 400 });
    }

    // Fetch the actual data from the API URL
    const apiKey = Deno.env.get('EVENTBRITE_API_KEY');
    if (!apiKey) {
      return Response.json({ error: 'Eventbrite API key not configured' }, { status: 500 });
    }

    const response = await fetch(api_url, {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });

    if (!response.ok) {
      throw new Error(`Eventbrite API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Handle different webhook actions
    const action = config.action; // order.placed, attendee.updated, etc.

    let result;

    if (action === 'order.placed' || action === 'attendee.updated') {
      // Extract attendee info
      const attendees = data.attendees || [data];
      
      for (const attendee of attendees) {
        const profile = attendee.profile;
        const email = profile.email;
        const name = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
        
        // Find the corresponding event in Base44
        const events = await base44.asServiceRole.entities.Event.filter({ 
          eventbrite_id: attendee.event_id 
        });

        if (!events || events.length === 0) {
          console.log(`Event not found for Eventbrite ID: ${attendee.event_id}`);
          continue;
        }

        const event = events[0];

        // Check if RSVP already exists
        const existingRsvps = await base44.asServiceRole.entities.RSVP.filter({ 
          event_id: event.id,
          user_email: email
        });

        const rsvpData = {
          event_id: event.id,
          user_email: email,
          user_name: name || email,
          status: 'going',
          guest_count: 0,
          check_in_code: `EB-${attendee.id}`,
          pin: attendee.order_id ? attendee.order_id.toString().slice(-5) : Math.floor(10000 + Math.random() * 90000).toString()
        };

        if (existingRsvps && existingRsvps.length > 0) {
          // Update existing RSVP
          result = await base44.asServiceRole.entities.RSVP.update(existingRsvps[0].id, rsvpData);
        } else {
          // Create new RSVP
          result = await base44.asServiceRole.entities.RSVP.create(rsvpData);
          
          // Send confirmation notification
          await base44.asServiceRole.entities.Notification.create({
            user_email: email,
            title: "Ticket Confirmed",
            message: `Your ticket for ${event.title} has been confirmed. Check-in code: ${rsvpData.pin}`,
            type: "event",
            action_url: `/events`
          });
        }

        // Update event's last sync time
        await base44.asServiceRole.entities.Event.update(event.id, {
          eventbrite_last_sync: new Date().toISOString()
        });
      }
    }

    return Response.json({ 
      success: true,
      action,
      processed: true
    });

  } catch (error) {
    console.error('Eventbrite webhook error:', error);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});