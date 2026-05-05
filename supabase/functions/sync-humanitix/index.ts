// supabase/functions/sync-humanitix/index.ts
// Syncs Humanitix orders → rsvps table for a specific event
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function generatePin(): string {
  return String(Math.floor(10000 + Math.random() * 90000));
}

function generateCheckInCode(): string {
  return 'HX-' + Math.random().toString(36).substring(2, 10).toUpperCase();
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const body = await req.json().catch(() => ({}));
    const HX_KEY = Deno.env.get('HUMANITIX_API_KEY') || '';

    if (!HX_KEY) {
      return new Response(
        JSON.stringify({ error: 'HUMANITIX_API_KEY not configured. Set it in Supabase secrets.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // If no event_id provided, sync ALL events that have a humanitix_id
    let events: any[] = [];
    let eventsImported = 0;

    if (body.event_id) {
      const { data: event, error: eventErr } = await supabase
        .from('events')
        .select('*')
        .eq('id', body.event_id)
        .single();
      if (eventErr || !event) {
        return new Response(JSON.stringify({ error: 'Event not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      events = [event];
    } else {
      const { data: allEvents } = await supabase
        .from('events')
        .select('*')
        .not('humanitix_id', 'is', null);
      events = allEvents || [];

      // If no linked events exist, try to import events from Humanitix.
      // Humanitix /v1/events requires `page` query param; iterate pages.
      if (events.length === 0) {
        const hxEvents: any[] = [];
        for (let page = 1; page <= 10; page++) {
          const orgResp = await fetch(
            `https://api.humanitix.com/v1/events?page=${page}&pageSize=50`,
            { headers: { 'x-api-key': HX_KEY } },
          );
          if (!orgResp.ok) break;
          const orgBody = await orgResp.json();
          const batch = orgBody.events || orgBody.data || [];
          if (batch.length === 0) break;
          hxEvents.push(...batch);
          if (batch.length < 50) break;
        }
        {
          for (const hxe of hxEvents) {
            const title = hxe.name || hxe.title || 'Untitled';
            const hxId = hxe.id || hxe._id;
            if (!hxId) continue;
            const { data: existing } = await supabase
              .from('events')
              .select('id')
              .eq('humanitix_id', String(hxId))
              .maybeSingle();
            const banner = hxe.bannerImage && typeof hxe.bannerImage === 'object'
              ? hxe.bannerImage.url
              : (hxe.bannerImage || hxe.image_url || null);
            const loc = hxe.eventLocation || {};
            const venue = loc.venueName || loc.venue || null;
            const address = loc.address || null;
            const hxUrl = hxe.url || (hxe.slug ? `https://events.humanitix.com/${hxe.slug}` : null);
            if (!existing) {
              const { data: inserted, error: insErr } = await supabase.from('events').insert({
                title,
                description: hxe.description || '',
                date: hxe.startDate || hxe.start_date || new Date().toISOString(),
                end_date: hxe.endDate || hxe.end_date || null,
                image_url: banner,
                humanitix_id: String(hxId),
                humanitix_url: hxUrl,
                venue: venue,
                location: address,
                capacity: hxe.totalCapacity || null,
              }).select().single();
              if (insErr) console.error('hx insert err', insErr.message, 'for', title);
              if (inserted) { events.push(inserted); eventsImported++; }
            } else {
              const { data: ev } = await supabase.from('events').select('*').eq('id', existing.id).single();
              if (ev) events.push(ev);
            }
          }
        }
      }
    }

    if (events.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'No events found on Humanitix. Check your API key.', synced: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    let totalCreated = 0;
    let totalUpdated = 0;
    let totalSynced = 0;

    for (const event of events) {
      if (!event.humanitix_id) continue;

      // Fetch orders from Humanitix (page param required)
      const resp = await fetch(
        `https://api.humanitix.com/v1/events/${event.humanitix_id}/orders?page=1&pageSize=100`,
        { headers: { 'x-api-key': HX_KEY } },
      );

      let orders: any[] = [];
      if (resp.ok) {
        const respBody = await resp.json();
        orders = respBody.orders || respBody.data || [];
      }

      for (const order of orders) {
        const tickets = order.tickets || order.items || [order];
        for (const ticket of tickets) {
          const email =
            (ticket.email || ticket.buyer_email || order.email || order.buyer?.email || '')
              .toLowerCase();
          if (!email) continue;

          const name =
            ticket.name ||
            ticket.buyer_name ||
            `${order.buyer?.first_name || ''} ${order.buyer?.last_name || ''}`.trim() ||
            email;

          const { data: existing } = await supabase
            .from('rsvps')
            .select('id')
            .eq('event_id', event.id)
            .eq('user_email', email)
            .maybeSingle();

          if (existing) {
            await supabase
              .from('rsvps')
              .update({ user_name: name, status: 'going' })
              .eq('id', existing.id);
            totalUpdated++;
          } else {
            await supabase.from('rsvps').insert({
              event_id: event.id,
              user_email: email,
              user_name: name,
              status: 'going',
              source: 'humanitix',
              check_in_code: generateCheckInCode(),
              pin: generatePin(),
              rsvp_date: order.created_at || new Date().toISOString(),
            });
            totalCreated++;
          }
        }
      }

      await supabase
        .from('events')
        .update({ humanitix_last_sync: new Date().toISOString() })
        .eq('id', event.id);

      totalSynced += orders.length;
    }

    return new Response(
      JSON.stringify({ success: true, events_processed: events.length, events_imported: eventsImported, synced: totalSynced, created: totalCreated, updated: totalUpdated }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
