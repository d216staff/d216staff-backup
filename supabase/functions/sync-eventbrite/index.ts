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

    const { event_id } = await req.json();
    const EB_TOKEN = Deno.env.get('EVENTBRITE_API_KEY') || '';

    // Get event from DB
    const { data: event, error: eventErr } = await supabase
      .from('events')
      .select('*')
      .eq('id', event_id)
      .single();
    if (eventErr || !event) {
      return new Response(JSON.stringify({ error: 'Event not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!event.eventbrite_id) {
      return new Response(JSON.stringify({ error: 'No Eventbrite ID linked to this event' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch attendees from Eventbrite
    let allAttendees: any[] = [];
    let continuation: string | null = null;
    do {
      const url = `https://www.eventbriteapi.com/v3/events/${event.eventbrite_id}/attendees/?token=${EB_TOKEN}${continuation ? `&continuation=${continuation}` : ''}`;
      const resp = await fetch(url);
      if (!resp.ok) break;
      const body = await resp.json();
      allAttendees = allAttendees.concat(body.attendees || []);
      continuation = body.pagination?.has_more_items ? body.pagination.continuation : null;
    } while (continuation);

    let created = 0;
    let updated = 0;

    for (const att of allAttendees) {
      const email = att.profile?.email?.toLowerCase();
      if (!email) continue;
      const name = `${att.profile?.first_name || ''} ${att.profile?.last_name || ''}`.trim();

      const { data: existing } = await supabase
        .from('rsvps')
        .select('id')
        .eq('event_id', event_id)
        .eq('user_email', email)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('rsvps')
          .update({ user_name: name, status: 'going' })
          .eq('id', existing.id);
        updated++;
      } else {
        await supabase.from('rsvps').insert({
          event_id,
          user_email: email,
          user_name: name,
          status: 'going',
          source: 'eventbrite',
          check_in_code: generateCheckInCode(),
          pin: generatePin(),
          rsvp_date: att.created || new Date().toISOString(),
        });
        created++;
      }
    }

    // Update event's last_sync
    await supabase
      .from('events')
      .update({ last_sync: new Date().toISOString() })
      .eq('id', event_id);

    return new Response(
      JSON.stringify({ success: true, synced: allAttendees.length, created, updated }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
