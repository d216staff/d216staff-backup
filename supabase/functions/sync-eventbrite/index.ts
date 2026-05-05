// supabase/functions/sync-eventbrite/index.ts
// Syncs Eventbrite attendees → rsvps table for a specific event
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
  return 'EB-' + Math.random().toString(36).substring(2, 10).toUpperCase();
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const body = await req.json().catch(() => ({}));
    const EB_TOKEN = Deno.env.get('EVENTBRITE_API_KEY') || '';
    const EB_ORG_ID = Deno.env.get('EVENTBRITE_ORGANIZATION_ID') || '';

    if (!EB_TOKEN) {
      return new Response(
        JSON.stringify({ error: 'EVENTBRITE_API_KEY not configured. Set it in Supabase secrets.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // If no event_id provided, sync ALL events that have an eventbrite_id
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
      // First check for events that already have eventbrite_id
      const { data: allEvents } = await supabase
        .from('events')
        .select('*')
        .not('eventbrite_id', 'is', null);
      events = allEvents || [];

      // If no linked events exist AND we have an org ID, import events from Eventbrite.
      // Only pull events that are still upcoming/in-progress so we don't backfill
      // years of completed events on every run.
      if (events.length === 0 && EB_ORG_ID) {
        const startRange = new Date(Date.now() - 24 * 60 * 60 * 1000)
          .toISOString().replace(/\.\d{3}Z$/, 'Z');
        const orgResp = await fetch(
          `https://www.eventbriteapi.com/v3/organizations/${EB_ORG_ID}/events/?status=live,started&order_by=start_asc&start_date.range_start=${encodeURIComponent(startRange)}`,
          { headers: { Authorization: `Bearer ${EB_TOKEN}` } },
        );
        if (orgResp.ok) {
          const orgBody = await orgResp.json();
          const ebEvents = orgBody.events || [];
          for (const ebe of ebEvents) {
            const title = ebe.name?.text || ebe.name?.html || 'Untitled';
            const { data: existing } = await supabase
              .from('events')
              .select('id')
              .eq('eventbrite_id', ebe.id)
              .maybeSingle();
            if (!existing) {
              const { data: inserted, error: insErr } = await supabase.from('events').insert({
                title,
                description: ebe.description?.text || '',
                date: ebe.start?.local || new Date().toISOString(),
                end_date: ebe.end?.local || null,
                image_url: ebe.logo?.url || null,
                eventbrite_id: ebe.id,
                eventbrite_url: ebe.url || null,
              }).select().single();
              if (insErr) console.error('eb insert err', insErr.message, 'for', title);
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
        JSON.stringify({
          success: true,
          message: EB_ORG_ID
            ? 'No events found on Eventbrite for this organization'
            : 'No events with Eventbrite IDs found. Set EVENTBRITE_ORGANIZATION_ID to auto-import.',
          synced: 0,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    let totalCreated = 0;
    let totalUpdated = 0;
    let totalSynced = 0;

    for (const event of events) {
      if (!event.eventbrite_id) continue;

      // Fetch attendees from Eventbrite
      let allAttendees: any[] = [];
      let continuation: string | null = null;
      do {
        const url = `https://www.eventbriteapi.com/v3/events/${event.eventbrite_id}/attendees/?token=${EB_TOKEN}${continuation ? `&continuation=${continuation}` : ''}`;
        const resp = await fetch(url);
        if (!resp.ok) break;
        const respBody = await resp.json();
        allAttendees = allAttendees.concat(respBody.attendees || []);
        continuation = respBody.pagination?.has_more_items ? respBody.pagination.continuation : null;
      } while (continuation);

      for (const att of allAttendees) {
        const email = att.profile?.email?.toLowerCase();
        if (!email) continue;
        const name = `${att.profile?.first_name || ''} ${att.profile?.last_name || ''}`.trim();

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
            source: 'eventbrite',
            check_in_code: generateCheckInCode(),
            pin: generatePin(),
            rsvp_date: att.created || new Date().toISOString(),
          });
          totalCreated++;
        }
      }

      // Update event's last_sync
      await supabase
        .from('events')
        .update({ eventbrite_last_sync: new Date().toISOString() })
        .eq('id', event.id);

      totalSynced += allAttendees.length;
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
