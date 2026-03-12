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

    const { event_id } = await req.json();
    const HX_KEY = Deno.env.get('HUMANITIX_API_KEY') || '';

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

    if (!event.humanitix_id) {
      return new Response(JSON.stringify({ error: 'No Humanitix ID linked to this event' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch orders from Humanitix
    const resp = await fetch(
      `https://api.humanitix.com/v1/events/${event.humanitix_id}/orders`,
      { headers: { 'x-api-key': HX_KEY } },
    );

    let orders: any[] = [];
    if (resp.ok) {
      const body = await resp.json();
      orders = body.orders || body.data || [];
    }

    let created = 0;
    let updated = 0;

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
            source: 'humanitix',
            check_in_code: generateCheckInCode(),
            pin: generatePin(),
            rsvp_date: order.created_at || new Date().toISOString(),
          });
          created++;
        }
      }
    }

    await supabase
      .from('events')
      .update({ last_sync: new Date().toISOString() })
      .eq('id', event_id);

    return new Response(
      JSON.stringify({ success: true, synced: orders.length, created, updated }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
