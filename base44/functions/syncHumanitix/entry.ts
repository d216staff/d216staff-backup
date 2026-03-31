import { createClientFromRequest } from './_shared/base44-compat.ts';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);

        // Verify user authentication
        const user = await base44.auth.me();
        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get request data
        const { event_id } = await req.json();

        if (!event_id) {
            return Response.json({ error: 'event_id is required' }, { status: 400 });
        }

        // Get the event
        const event = await base44.asServiceRole.entities.Event.filter({ id: event_id });
        if (event.length === 0) {
            return Response.json({ error: 'Event not found' }, { status: 404 });
        }

        const eventData = event[0];

        if (!eventData.humanitix_id) {
            return Response.json({ 
                error: 'No Humanitix ID configured for this event',
                message: 'Please add humanitix_id to the event to enable sync'
            }, { status: 400 });
        }

        const humanitixApiKey = Deno.env.get('HUMANITIX_API_KEY');
        if (!humanitixApiKey) {
            return Response.json({ 
                error: 'Humanitix API key not configured',
                message: 'Please set HUMANITIX_API_KEY in environment variables'
            }, { status: 500 });
        }

        // Fetch orders from Humanitix API
        const humanitixUrl = `https://api.humanitix.com/v1/events/${eventData.humanitix_id}/orders`;
        const response = await fetch(humanitixUrl, {
            headers: {
                'Authorization': `Bearer ${humanitixApiKey}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Humanitix API error:', errorText);
            return Response.json({ 
                error: 'Failed to fetch from Humanitix',
                details: errorText
            }, { status: response.status });
        }

        const humanitixData = await response.json();
        const orders = humanitixData.data || humanitixData.orders || [];

        console.log(`Fetched ${orders.length} orders from Humanitix for event: ${eventData.title}`);

        let newRsvps = 0;
        let existingRsvps = 0;

        // Process each order
        for (const order of orders) {
            const customer = order.customer || order.buyer || {};
            const customerEmail = customer.email;
            const customerName = customer.first_name && customer.last_name 
                ? `${customer.first_name} ${customer.last_name}`
                : customer.name || customerEmail;

            if (!customerEmail) {
                console.log('Skipping order without customer email');
                continue;
            }

            // Check if RSVP already exists
            const existingRsvps = await base44.asServiceRole.entities.RSVP.filter({
                event_id: event_id,
                user_email: customerEmail
            });

            if (existingRsvps.length === 0) {
                // Generate check-in code and PIN
                const checkInCode = `${event_id}-${customerEmail}-${Date.now()}`.replace(/[^a-zA-Z0-9]/g, '');
                const pin = Math.floor(10000 + Math.random() * 90000).toString();

                // Create RSVP
                await base44.asServiceRole.entities.RSVP.create({
                    event_id: event_id,
                    user_email: customerEmail,
                    user_name: customerName,
                    status: 'going',
                    guest_count: (order.tickets?.length || 1) - 1,
                    check_in_code: checkInCode,
                    pin: pin
                });

                newRsvps++;
                console.log(`Created RSVP for ${customerName} (${customerEmail})`);
            } else {
                existingRsvps++;
            }
        }

        // Update last sync time
        await base44.asServiceRole.entities.Event.update(event_id, {
            humanitix_last_sync: new Date().toISOString()
        });

        return Response.json({
            success: true,
            message: `Synced ${orders.length} orders from Humanitix`,
            new_rsvps: newRsvps,
            existing_rsvps: existingRsvps,
            event_title: eventData.title
        });

    } catch (error) {
        console.error('Humanitix sync error:', error);
        return Response.json({ 
            error: error.message,
            stack: error.stack
        }, { status: 500 });
    }
});