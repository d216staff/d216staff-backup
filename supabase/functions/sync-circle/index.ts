// supabase/functions/sync-circle/index.ts
// Syncs Circle.so community members → members table
// Supports both Circle API v1 (legacy) and v2 (current)
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Circle API v2 uses cursor-based pagination
async function fetchCircleV2(token: string, communityId: string): Promise<any[]> {
  let allMembers: any[] = [];
  let cursor: string | null = null;

  while (true) {
    const params = new URLSearchParams({ limit: '100' });
    if (communityId) params.set('community_id', communityId);
    if (cursor) params.set('after', cursor);

    const url = `https://api.circle.so/api/v2/community_members?${params}`;
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`Circle API v2 error ${resp.status}: ${text}`);
    }

    const body = await resp.json();
    const records = body.records || body.data || body.members || [];
    if (!Array.isArray(records) || records.length === 0) break;

    allMembers = allMembers.concat(records);

    // Cursor pagination
    if (body.has_next_page && body.next_cursor) {
      cursor = body.next_cursor;
    } else if (body.meta?.next_cursor) {
      cursor = body.meta.next_cursor;
    } else {
      break;
    }
  }

  return allMembers;
}

// Fallback: Circle API v1 (page-based)
async function fetchCircleV1(token: string, communityId: string): Promise<any[]> {
  let page = 1;
  let allMembers: any[] = [];
  while (true) {
    const url = `https://app.circle.so/api/v1/community_members?community_id=${communityId}&per_page=100&page=${page}`;
    const resp = await fetch(url, {
      headers: { Authorization: `Token ${token}` },
    });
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

    // Try v2 first, fall back to v1
    let allMembers: any[] = [];
    let apiVersion = 'v2';
    try {
      allMembers = await fetchCircleV2(CIRCLE_TOKEN, COMMUNITY_ID);
    } catch {
      apiVersion = 'v1';
      allMembers = await fetchCircleV1(CIRCLE_TOKEN, COMMUNITY_ID);
    }

    let synced = 0;
    let created = 0;
    let updated = 0;

    for (const cm of allMembers) {
      const email = (cm.email || cm.user_email || '')?.toLowerCase();
      if (!email) continue;

      const fullName = cm.name || cm.display_name ||
        `${cm.first_name || ''} ${cm.last_name || ''}`.trim() || email;
      const bio = cm.bio || cm.headline || cm.about || '';
      const interests = cm.tag_list || cm.tags || [];
      const avatar = cm.avatar_url || cm.profile_image_url || cm.image_url || '';

      const { data: existing } = await supabase
        .from('members')
        .select('id')
        .eq('user_email', email)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('members')
          .update({
            full_name: fullName,
            name: fullName,
            circle_id: String(cm.id),
            bio,
            interests,
            avatar_url: avatar,
          })
          .eq('id', existing.id);
        updated++;
      } else {
        await supabase.from('members').insert({
          user_email: email,
          created_by: email,
          full_name: fullName,
          name: fullName,
          circle_id: String(cm.id),
          bio,
          interests,
          avatar_url: avatar,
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
