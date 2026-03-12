// supabase/functions/sync-wordpress/index.ts
// Syncs WooCommerce customers → members table
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const WP_URL = Deno.env.get('WORDPRESS_URL') || 'https://app.district216.com';
    const CK = Deno.env.get('WC_CONSUMER_KEY') || '';
    const CS = Deno.env.get('WC_CONSUMER_SECRET') || '';
    const WP_USER = Deno.env.get('WORDPRESS_USERNAME') || '';
    const WP_APP_PASS = Deno.env.get('WORDPRESS_APP_PASSWORD') || '';

    // Build auth headers — prefer Application Password, fallback to WC consumer keys
    const useBasicAuth = WP_USER && WP_APP_PASS;
    const basicAuth = useBasicAuth
      ? `Basic ${btoa(`${WP_USER}:${WP_APP_PASS}`)}`
      : '';

    // Fetch WooCommerce customers
    let page = 1;
    let allCustomers: any[] = [];
    while (true) {
      let url: string;
      const fetchHeaders: Record<string, string> = {};

      if (useBasicAuth) {
        url = `${WP_URL}/wp-json/wc/v3/customers?per_page=100&page=${page}`;
        fetchHeaders['Authorization'] = basicAuth;
      } else {
        url = `${WP_URL}/wp-json/wc/v3/customers?per_page=100&page=${page}&consumer_key=${CK}&consumer_secret=${CS}`;
      }

      const resp = await fetch(url, { headers: fetchHeaders });
      if (!resp.ok) break;
      const customers = await resp.json();
      if (!Array.isArray(customers) || customers.length === 0) break;
      allCustomers = allCustomers.concat(customers);
      page++;
    }

    const GUEST_ALLOWANCE: Record<string, number> = {
      business: 12,
      marquee: 8,
      tdh: 6,
      online: 0,
    };

    let synced = 0;
    let created = 0;
    let updated = 0;

    for (const customer of allCustomers) {
      const email = customer.email?.toLowerCase();
      if (!email) continue;

      const tier =
        customer.meta_data?.find((m: any) => m.key === 'membership_tier')?.value ||
        customer.meta_data?.find((m: any) => m.key === '_membership_level')?.value ||
        'online';

      const fullName = `${customer.first_name || ''} ${customer.last_name || ''}`.trim() || email;

      // Upsert member
      const { data: existing } = await supabase
        .from('members')
        .select('id, guests_remaining')
        .eq('user_email', email)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('members')
          .update({
            full_name: fullName,
            name: fullName,
            membership_tier: tier,
            wordpress_id: String(customer.id),
          })
          .eq('id', existing.id);
        updated++;
      } else {
        const guestAllowance = GUEST_ALLOWANCE[tier] || 0;
        await supabase.from('members').insert({
          user_email: email,
          created_by: email,
          full_name: fullName,
          name: fullName,
          membership_tier: tier,
          wordpress_id: String(customer.id),
          guests_remaining: guestAllowance,
          annual_guest_allowance: guestAllowance,
          joined_date: customer.date_created || new Date().toISOString(),
        });
        created++;
      }

      // Upsert auth user profile if exists
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email)
        .maybeSingle();
      if (profile) {
        await supabase
          .from('profiles')
          .update({ full_name: fullName })
          .eq('id', profile.id);
      }

      synced++;
    }

    return new Response(
      JSON.stringify({ success: true, synced, created, updated, total: allCustomers.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
