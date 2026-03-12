// supabase/functions/admin-setup/index.ts
// One-time setup: promotes the first authenticated user to admin role
// Call with a valid user JWT to set your role to 'admin'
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

    // User client (uses caller's JWT)
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });

    // Get the authenticated user
    const { data: { user }, error: authErr } = await userClient.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Not authenticated', details: authErr?.message }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if user already has a row in public.users
    const { data: existing } = await admin.from('users').select('*').eq('id', user.id).maybeSingle();

    if (existing) {
      // Update to admin
      const { error: updateErr } = await admin.from('users').update({ role: 'admin' }).eq('id', user.id);
      if (updateErr) {
        return new Response(JSON.stringify({ error: 'Failed to update role', details: updateErr.message }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({
        success: true,
        message: `Updated user ${user.email} to admin role`,
        previous_role: existing.role,
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    } else {
      // Create user row with admin role
      const { error: insertErr } = await admin.from('users').insert({
        id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.email,
        role: 'admin',
      });
      if (insertErr) {
        return new Response(JSON.stringify({ error: 'Failed to create user', details: insertErr.message }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({
        success: true,
        message: `Created admin user for ${user.email}`,
        created: true,
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
