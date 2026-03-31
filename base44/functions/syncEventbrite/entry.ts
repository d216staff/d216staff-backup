import { createClientFromRequest } from './_shared/base44-compat.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { event_id } = await req.json();

    if (!event_id) {
      return Response.json({ error: 'event_id is required' }, { status: 400 });
    }

    const apiKey = Deno.env.get('EVENTBRITE_API_KEY');

    if (!apiKey) {
      return Response.json({ 
        error: 'Eventbrite credentials not configured',
        message: 'Please set EVENTBRITE_API_KEY in settings'
      }, { status: 400 });
    }

    // Get the event to find eventbrite_id
    const event = await base44.asServiceRole.entities.Event.filter({ id: event_id });
    
    if (!event || event.length === 0 || !event[0].eventbrite_id) {
      return Response.json({ 
        error: 'Event not found or Eventbrite ID not set',
        message: 'Please set eventbrite_id on the event first'
      }, { status: 400 });
    }

    const eventbriteId = event[0].eventbrite_id;

    // Fetch attendees from Eventbrite
    const response = await fetch(`https://www.eventbriteapi.com/v3/events/${eventbriteId}/attendees/`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });

    if (!response.ok) {
      throw new Error(`Eventbrite API error: ${response.statusText}`);
    }

    const data = await response.json();
    const attendees = data.attendees || [];
    
    let synced = 0;
    let created = 0;
    let updated = 0;

    for (const attendee of attendees) {
      try {
        const profile = attendee.profile;
        const email = profile.email;
        const name = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
        
        // Check if RSVP already exists
        const existingRsvps = await base44.asServiceRole.entities.RSVP.filter({ 
          event_id: event_id,
          user_email: email
        });

        const rsvpData = {
          event_id: event_id,
          user_email: email,
          user_name: name || email,
          status: attendee.checked_in ? 'going' : 'going',
          guest_count: 0,
          check_in_code: `EB-${attendee.id}`,
          pin: attendee.order_id ? attendee.order_id.toString().slice(-5) : '00000'
        };

        if (existingRsvps && existingRsvps.length > 0) {
          // Update existing RSVP
          await base44.asServiceRole.entities.RSVP.update(existingRsvps[0].id, rsvpData);
          updated++;
        } else {
          // Create new RSVP
          await base44.asServiceRole.entities.RSVP.create(rsvpData);
          created++;
        }

        synced++;
      } catch (attendeeError) {
        console.error(`Error syncing Eventbrite attendee:`, attendeeError);
      }
    }

    // Update event's last sync time
    await base44.asServiceRole.entities.Event.update(event_id, {
      eventbrite_last_sync: new Date().toISOString()
    });

    return Response.json({ 
      success: true,
      synced,
      created,
      updated,
      message: `Synced ${synced} attendees from Eventbrite (${created} created, ${updated} updated)`
    });

  } catch (error) {
    console.error('Eventbrite sync error:', error);
    return Response.json({ 
      error: error.message,
      details: 'Check server logs for more information'
    }, { status: 500 });
  }
});