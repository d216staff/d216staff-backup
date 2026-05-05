// Scheduled per-event sync for Eventbrite + Humanitix attendees.
// Runs on a cron (e.g. every 15 min). Picks up events in the next 30 days
// (and the last 24h) that have a ticket integration linked, then invokes
// sync-eventbrite / sync-humanitix per event_id so we never hit the
// 150s CPU limit on org-wide attendee pulls.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

Deno.serve(async (req) => {
  // Optional shared-secret guard for cron callers.
  const cronSecret = Deno.env.get('CRON_SECRET');
  if (cronSecret) {
    const provided = req.headers.get('x-cron-secret') ||
      req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    // Allow service-role JWT OR the shared secret.
    let allowed = provided === cronSecret;
    if (!allowed && provided) {
      try {
        const payload = JSON.parse(atob(provided.split('.')[1] || ''));
        allowed = payload.role === 'service_role';
      } catch { /* ignore */ }
    }
    if (!allowed) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
    auth: { persistSession: false },
  });

  // Refresh metadata across the board first (cheap, < 5s).
  await Promise.allSettled([
    admin.functions.invoke('sync-eventbrite', { body: { events_only: true } }),
    admin.functions.invoke('sync-humanitix', { body: { events_only: true } }),
  ]);

  // Fetch upcoming linked events (last 24h to next 30d).
  const cutoffPast = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const cutoffFuture = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data: events, error } = await admin
    .from('events')
    .select('id, title, eventbrite_id, humanitix_id, date')
    .or('eventbrite_id.not.is.null,humanitix_id.not.is.null')
    .gte('date', cutoffPast)
    .lte('date', cutoffFuture)
    .order('date', { ascending: true })
    .limit(50);

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  const results: any[] = [];
  for (const ev of events || []) {
    if (ev.eventbrite_id) {
      const r = await admin.functions.invoke('sync-eventbrite', {
        body: { event_id: ev.id, _system: true },
      });
      results.push({ event_id: ev.id, title: ev.title, platform: 'eventbrite', ok: !r.error, error: r.error?.message });
    }
    if (ev.humanitix_id) {
      const r = await admin.functions.invoke('sync-humanitix', {
        body: { event_id: ev.id, _system: true },
      });
      results.push({ event_id: ev.id, title: ev.title, platform: 'humanitix', ok: !r.error, error: r.error?.message });
    }
  }

  // Log the run for the IntegrationHealth widget.
  await admin.from('sync_logs').insert({
    integration: 'tickets',
    status: results.every(r => r.ok) ? 'success' : 'failure',
    metadata: { events_processed: events?.length || 0, results },
  });

  return Response.json({
    success: true,
    events_processed: events?.length || 0,
    results,
  });
});
