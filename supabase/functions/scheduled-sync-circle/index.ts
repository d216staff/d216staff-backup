// supabase/functions/scheduled-sync-circle/index.ts
// Scheduled daily Circle.so sync (validates cron secret, supports v1+v2 API)
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function fetchCircleV2(token: string, communityId: string): Promise<any[]> {
  let allMembers: any[] = [];
  let cursor: string | null = null;
  while (true) {
    const params = new URLSearchParams({ limit: '100' });
    if (communityId) params.set('community_id', communityId);
    if (cursor) params.set('after', cursor);
    const resp = await fetch(`https://api.circle.so/api/v2/community_members?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) throw new Error(`Circle v2 ${resp.status}`);
    const body = await resp.json();
    const records = body.records || body.data || body.members || [];
    if (!Array.isArray(records) || records.length === 0) break;
    allMembers = allMembers.concat(records);
    if (body.has_next_page && body.next_cursor) { cursor = body.next_cursor; }
    else if (body.meta?.next_cursor) { cursor = body.meta.next_cursor; }
    else break;
  }
  return allMembers;
}

async function fetchCircleV1(token: string, communityId: string): Promise<any[]> {
  let page = 1;
  let allMembers: any[] = [];
  while (true) {
    const url = `https://app.circle.so/api/v1/community_members?community_id=${communityId}&per_page=100&page=${page}`;
    const resp = await fetch(url, { headers: { Authorization: `Token ${token}` } });
    if (!resp.ok) break;
    const members = await resp.json();
    if (!Array.isArray(members) || members.length === 0) break;
    allMembers = allMembers.concat(members);
    page++;
  }
  return allMembers;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    // Optional cron secret validation
    const cronSecret = Deno.env.get('CRON_SECRET');
    if (cronSecret) {
      const authHeader = req.headers.get('authorization') || '';
      const body = await req.clone().json().catch(() => ({}));
      if (body.cron_secret !== cronSecret && !authHeader.includes(cronSecret)) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const CIRCLE_TOKEN = Deno.env.get('CIRCLE_API_KEY') || Deno.env.get('CIRCLE_API_TOKEN') || '';
    const COMMUNITY_ID = Deno.env.get('CIRCLE_COMMUNITY_ID') || '';

    if (!CIRCLE_TOKEN) {
      return new Response(
        JSON.stringify({ error: 'CIRCLE_API_KEY not configured' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    let allMembers: any[] = [];
    let apiVersion = 'v2';
    try {
      allMembers = await fetchCircleV2(CIRCLE_TOKEN, COMMUNITY_ID);
    } catch {
      apiVersion = 'v1';
      allMembers = await fetchCircleV1(CIRCLE_TOKEN, COMMUNITY_ID);
    }

    let synced = 0, created = 0, updated = 0;

    for (const cm of allMembers) {
      const email = (cm.email || cm.user_email || '')?.toLowerCase();
      if (!email) continue;

      const fullName = cm.name || cm.display_name ||
        `${cm.first_name || ''} ${cm.last_name || ''}`.trim() || email;

      const { data: existing } = await supabase
        .from('members')
        .select('id')
        .eq('user_email', email)
        .maybeSingle();

      if (existing) {
        await supabase.from('members').update({
          full_name: fullName,
          name: fullName,
          circle_id: String(cm.id),
          bio: cm.bio || cm.headline || cm.about || '',
          interests: cm.tag_list || cm.tags || [],
          avatar_url: cm.avatar_url || cm.profile_image_url || cm.image_url || '',
        }).eq('id', existing.id);
        updated++;
      } else {
        await supabase.from('members').insert({
          user_email: email,
          created_by: email,
          full_name: fullName,
          name: fullName,
          circle_id: String(cm.id),
          bio: cm.bio || '',
          interests: cm.tag_list || cm.tags || [],
          avatar_url: cm.avatar_url || '',
          joined_date: cm.created_at || new Date().toISOString(),
        });
        created++;
      }
      synced++;
    }

    return new Response(
      JSON.stringify({ success: true, api_version: apiVersion, synced, created, updated, total: allMembers.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
