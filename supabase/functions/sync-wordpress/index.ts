// supabase/functions/sync-wordpress/index.ts
// Syncs WooCommerce customers → members table
// Accepts env vars from BOTH naming conventions (web + mobile)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    // Admin client (bypasses RLS)
    const admin = createClient(supabaseUrl, serviceKey);

    // User client (respects RLS, uses caller's JWT for auth check)
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });

    // Auth check — require authenticated user, auto-promote first admin
    const { data: { user: authUser }, error: authErr } = await userClient.auth.getUser();
    if (authErr || !authUser) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    // Ensure user has a row in public.users; auto-create if missing
    let { data: userProfile } = await admin.from('users').select('role').eq('id', authUser.id).maybeSingle();
    if (!userProfile) {
      // Check if any admin exists; if not, make this user admin
      const { count } = await admin.from('users').select('id', { count: 'exact', head: true }).eq('role', 'admin');
      const autoRole = (count === 0) ? 'admin' : 'member';
      await admin.from('users').insert({
        id: authUser.id, email: authUser.email,
        full_name: authUser.user_metadata?.full_name || authUser.email,
        role: autoRole,
      });
      userProfile = { role: autoRole };
      console.log(`Auto-created user ${authUser.email} with role ${autoRole}`);
    }
    const role = userProfile?.role || 'member';
    if (!['admin', 'manager'].includes(role)) {
      return new Response(JSON.stringify({ error: 'Unauthorized — admin or manager role required', your_role: role }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Accept BOTH env var naming conventions (web uses WORDPRESS_API_URL, mobile uses WORDPRESS_URL)
    const wpUrl = Deno.env.get('WORDPRESS_API_URL') || Deno.env.get('WORDPRESS_URL') || 'https://app.district216.com';
    const consumerKey = Deno.env.get('WORDPRESS_CONSUMER_KEY') || Deno.env.get('WC_CONSUMER_KEY') || '';
    const consumerSecret = Deno.env.get('WORDPRESS_CONSUMER_SECRET') || Deno.env.get('WC_CONSUMER_SECRET') || '';
    const wpUser = Deno.env.get('WORDPRESS_USERNAME') || '';
    const wpAppPass = Deno.env.get('WORDPRESS_APP_PASSWORD') || '';

    // Prefer Application Password auth, fallback to consumer keys
    const useBasicAuth = !!(wpUser && wpAppPass);
    const basicAuth = useBasicAuth ? `Basic ${btoa(`${wpUser}:${wpAppPass}`)}` : '';

    if (!useBasicAuth && (!consumerKey || !consumerSecret)) {
      return new Response(JSON.stringify({
        error: 'WordPress credentials not configured',
        message: 'Set WORDPRESS_API_URL + WORDPRESS_CONSUMER_KEY + WORDPRESS_CONSUMER_SECRET, or WORDPRESS_USERNAME + WORDPRESS_APP_PASSWORD as Supabase secrets',
      }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Paginate through all WooCommerce customers
    let page = 1;
    let allCustomers: any[] = [];
    while (true) {
      let url: string;
      const fetchHeaders: Record<string, string> = {};

      if (useBasicAuth) {
        url = `${wpUrl}/wp-json/wc/v3/customers?per_page=100&page=${page}`;
        fetchHeaders['Authorization'] = basicAuth;
      } else {
        url = `${wpUrl}/wp-json/wc/v3/customers?per_page=100&page=${page}&consumer_key=${consumerKey}&consumer_secret=${consumerSecret}`;
      }

      const resp = await fetch(url, { headers: fetchHeaders });
      if (!resp.ok) {
        if (page === 1) {
          const errText = await resp.text();
          throw new Error(`WordPress API error (${resp.status}): ${errText}`);
        }
        break;
      }
      const customers = await resp.json();
      if (!Array.isArray(customers) || customers.length === 0) break;
      allCustomers = allCustomers.concat(customers);
      page++;
    }

    console.log(`Found ${allCustomers.length} WooCommerce customers`);

    // DB constraint only allows these tier values
    const VALID_TIERS = ['online', 'tdh', 'marquee', 'business'];
    const TIER_MAP: Record<string, string> = {
      INITIATE: 'online', initiate: 'online', online: 'online', Online: 'online',
      ACOLYTE: 'tdh', acolyte: 'tdh', tdh: 'tdh', TDH: 'tdh',
      ADEPT: 'marquee', adept: 'marquee', marquee: 'marquee', Marquee: 'marquee',
      ARCHON: 'business', archon: 'business', business: 'business', Business: 'business',
    };
    const GUEST_ALLOWANCE: Record<string, number> = {
      business: 12, marquee: 8, tdh: 6, online: 0,
    };
    function normalizeTier(raw: string): string | null {
      if (!raw) return null;
      const mapped = TIER_MAP[raw] || TIER_MAP[raw.toLowerCase()];
      if (mapped) return mapped;
      if (VALID_TIERS.includes(raw.toLowerCase())) return raw.toLowerCase();
      return null; // Unknown tier — don't set it to avoid CHECK constraint failure
    }

    let synced = 0;
    let created = 0;
    let updated = 0;

    for (const customer of allCustomers) {
      try {
        const email = customer.email?.toLowerCase();
        if (!email) continue;

        const rawTier =
          customer.meta_data?.find((m: any) => m.key === 'membership_tier')?.value ||
          customer.meta_data?.find((m: any) => m.key === '_membership_level')?.value ||
          '';
        const tier = normalizeTier(rawTier);

        const fullName = `${customer.first_name || ''} ${customer.last_name || ''}`.trim() || email;
        const guestAllowance = tier ? (GUEST_ALLOWANCE[tier] ?? 0) : 0;

        // Upsert into members table (match by email or created_by)
        const { data: existingMember } = await admin
          .from('members')
          .select('id, guests_remaining')
          .or(`email.eq.${email},created_by.eq.${email}`)
          .maybeSingle();

        if (existingMember) {
          await admin.from('members').update({
            full_name: fullName,
            name: fullName,
            ...(tier ? { membership_tier: tier } : {}),
            wordpress_id: String(customer.id),
            last_sync_date: new Date().toISOString(),
            profile_photo_url: customer.avatar_url || undefined,
          }).eq('id', existingMember.id);
          updated++;
        } else {
          await admin.from('members').insert({
            email: email,
            created_by: email,
            full_name: fullName,
            name: fullName,
            membership_tier: tier || null,
            wordpress_id: String(customer.id),
            guests_remaining: guestAllowance,
            annual_guest_allowance: guestAllowance,
            joined_date: customer.date_created || new Date().toISOString(),
            last_sync_date: new Date().toISOString(),
            profile_photo_url: customer.avatar_url || null,
          });
          created++;
        }

        // Also update users table if the auth user exists
        const { data: userRow } = await admin
          .from('users')
          .select('id')
          .eq('email', email)
          .maybeSingle();
        if (userRow) {
          await admin.from('users').update({
            full_name: fullName,
            wordpress_id: String(customer.id),
          }).eq('id', userRow.id);
        }

        synced++;
      } catch (memberError: any) {
        console.error(`Error syncing WP member ${customer.email}:`, memberError.message);
      }
    }

    return new Response(
      JSON.stringify({ success: true, synced, created, updated, total: allCustomers.length,
        message: `Synced ${synced} members from WordPress (${created} created, ${updated} updated)` }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err: any) {
    console.error('WordPress sync error:', err);
    return new Response(
      JSON.stringify({ error: err.message, details: 'Check edge function logs for more info' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
