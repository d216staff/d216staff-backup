import { createClientFromRequest } from './_shared/base44-compat.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const apiKey = Deno.env.get('EVENTBRITE_API_KEY');
    const orgId = Deno.env.get('EVENTBRITE_ORGANIZATION_ID');

    if (!apiKey || !orgId) {
      return Response.json({ 
        error: 'Eventbrite credentials not configured',
        message: 'Please set EVENTBRITE_API_KEY and EVENTBRITE_ORGANIZATION_ID in settings'
      }, { status: 400 });
    }

    // Fetch organization events from Eventbrite
    const response = await fetch(
      `https://www.eventbriteapi.com/v3/organizations/${orgId}/events/?status=live,started,ended&order_by=start_desc`,
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Eventbrite API error: ${errorData.error_description || response.statusText}`);
    }

    const data = await response.json();
    const events = data.events || [];

    // Transform Eventbrite events to a simpler format
    const transformedEvents = events.map(event => ({
      id: event.id,
      title: event.name.text,
      description: event.description?.text || '',
      url: event.url,
      status: event.status,
      date: event.start.local,
      start: event.start,
      end: event.end,
      capacity: event.capacity,
      venue: {
        name: event.venue?.name || 'Online',
        address: event.venue?.address?.localized_address_display || ''
      },
      image_url: event.logo?.url || null,
      category: event.category?.name || 'Uncategorized'
    }));

    return Response.json({ 
      success: true,
      count: transformedEvents.length,
      events: transformedEvents
    });

  } catch (error) {
    console.error('Eventbrite fetch error:', error);
    return Response.json({ 
      error: error.message,
      details: 'Check server logs for more information'
    }, { status: 500 });
  }
});