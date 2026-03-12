import { createClientFromRequest } from './_shared/base44-compat.ts';

Deno.serve(async (req) => {
    try {
        // Create Base44 client with service role for webhook operations
        const base44 = createClientFromRequest(req);

        // Parse webhook payload from Humanitix
        const payload = await req.json();

        console.log('Humanitix webhook received:', JSON.stringify(payload, null, 2));

        // Humanitix webhook validation
        const humanitixSignature = req.headers.get('x-humanitix-signature');
        const webhookSecret = Deno.env.get('HUMANITIX_WEBHOOK_SECRET');
        
        if (webhookSecret) {
            if (!humanitixSignature) {
                return Response.json({ error: 'Missing signature' }, { status: 401 });
            }
            // HMAC-SHA256 signature verification
            const encoder = new TextEncoder();
            const key = await crypto.subtle.importKey(
                'raw', encoder.encode(webhookSecret),
                { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
            );
            const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(JSON.stringify(payload)));
            const computed = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
            if (computed !== humanitixSignature) {
                console.error('Invalid Humanitix webhook signature');
                return Response.json({ error: 'Invalid signature' }, { status: 401 });
            }
        }

        // Handle different Humanitix event types
        const eventType = payload.type || payload.event_type;

        if (eventType === 'ticket.purchased' || eventType === 'order.completed') {
            // Extract order/ticket information
            const order = payload.order || payload.data;
            const tickets = order.tickets || order.line_items || [];
            const customer = order.customer || order.buyer || {};
            
            const customerEmail = customer.email;
            const customerName = customer.first_name && customer.last_name 
                ? `${customer.first_name} ${customer.last_name}`
                : customer.name || customerEmail;

            // Get the Humanitix event ID
            const humanitixEventId = order.event_id || order.humanitix_event_id;

            if (!humanitixEventId) {
                console.error('No Humanitix event ID in webhook payload');
                return Response.json({ error: 'Missing event ID' }, { status: 400 });
            }

            // Find the corresponding event in our system
            const events = await base44.asServiceRole.entities.Event.filter({ 
                humanitix_id: humanitixEventId 
            });

            if (events.length === 0) {
                console.error(`No event found with humanitix_id: ${humanitixEventId}`);
                return Response.json({ 
                    error: 'Event not found',
                    message: `No event configured with Humanitix ID: ${humanitixEventId}`
                }, { status: 404 });
            }

            const event = events[0];

            // Check if user already exists
            let user = null;
            try {
                const users = await base44.asServiceRole.entities.User.filter({ email: customerEmail });
                user = users.length > 0 ? users[0] : null;
            } catch (error) {
                console.log('User lookup error (may not exist yet):', error.message);
            }

            // Generate unique check-in code and PIN
            const checkInCode = `${event.id}-${customerEmail}-${Date.now()}`.replace(/[^a-zA-Z0-9]/g, '');
            const pin = Math.floor(10000 + Math.random() * 90000).toString();

            // Check if RSVP already exists for this user and event
            const existingRsvps = await base44.asServiceRole.entities.RSVP.filter({
                event_id: event.id,
                user_email: customerEmail
            });

            if (existingRsvps.length === 0) {
                // Create new RSVP
                await base44.asServiceRole.entities.RSVP.create({
                    event_id: event.id,
                    user_email: customerEmail,
                    user_name: customerName,
                    status: 'going',
                    guest_count: tickets.length - 1, // Subtract 1 for the buyer
                    check_in_code: checkInCode,
                    pin: pin
                });

                console.log(`Created RSVP for ${customerName} (${customerEmail}) for event: ${event.title}`);
            } else {
                console.log(`RSVP already exists for ${customerEmail} at event: ${event.title}`);
            }

            // Send confirmation email if user exists
            if (user) {
                try {
                    await base44.asServiceRole.functions.invoke('sendEmail', {
                        type: 'rsvp_confirmation',
                        data: {
                            recipient_email: customerEmail,
                            user_name: customerName,
                            event_title: event.title,
                            event_date: new Date(event.date).toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit'
                            }),
                            event_location: event.location || 'TBD',
                            pin: pin,
                            app_url: 'https://staff.district216.com'
                        }
                    });
                } catch (emailError) {
                    console.error('Failed to send confirmation email:', emailError);
                }
            }

            return Response.json({ 
                success: true,
                message: 'Humanitix ticket purchase processed',
                event: event.title,
                attendee: customerName
            });
        }

        // Unknown event type
        console.log(`Unhandled Humanitix event type: ${eventType}`);
        return Response.json({ 
            success: true,
            message: 'Event type not processed'
        });

    } catch (error) {
        console.error('Humanitix webhook error:', error);
        return Response.json({ 
            error: error.message,
            stack: error.stack
        }, { status: 500 });
    }
});