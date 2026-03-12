// supabase/functions/send-email/index.ts
// Template-based email sender for RSVP confirmations, welcome emails, reminders
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function buildTemplate(type: string, data: any): { subject: string; html: string } {
  const wrapper = (title: string, body: string) => `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#20124D;padding:32px;border-radius:12px;color:#fff;">
      <div style="text-align:center;margin-bottom:24px;">
        <h1 style="color:#3210FC;margin:0;">District 216</h1>
      </div>
      <h2 style="color:#727CFF;">${title}</h2>
      ${body}
      <hr style="border-color:#3210FC;margin:24px 0;" />
      <p style="color:#727CFF;font-size:12px;text-align:center;">District 216 • app.district216.com</p>
    </div>`;

  switch (type) {
    case 'rsvp_confirmation':
      return {
        subject: `RSVP Confirmed: ${data.event_name || 'Event'}`,
        html: wrapper('RSVP Confirmed! 🎫', `
          <p style="color:#e0e0e0;">Hey ${data.user_name || 'there'},</p>
          <p style="color:#e0e0e0;">Your RSVP for <strong>${data.event_name}</strong> has been confirmed!</p>
          ${data.pin ? `<div style="background:#3210FC;padding:16px;border-radius:8px;text-align:center;margin:16px 0;">
            <p style="margin:0;color:#fff;font-size:14px;">Your Check-in PIN</p>
            <p style="margin:8px 0 0;color:#fff;font-size:32px;font-weight:bold;letter-spacing:8px;">${data.pin}</p>
          </div>` : ''}
          <p style="color:#e0e0e0;">📅 ${data.event_date || ''}</p>
          <p style="color:#e0e0e0;">📍 ${data.event_location || ''}</p>
        `),
      };

    case 'welcome_member':
      return {
        subject: 'Welcome to District 216! 🌟',
        html: wrapper('Welcome to the family! 🌟', `
          <p style="color:#e0e0e0;">Hey ${data.user_name || 'there'},</p>
          <p style="color:#e0e0e0;">Welcome to District 216! You're now a <strong style="color:#727CFF;">${data.tier || 'Online'}</strong> member.</p>
          <p style="color:#e0e0e0;">Here's how to get started:</p>
          <ul style="color:#e0e0e0;">
            <li>Check out upcoming events</li>
            <li>Join the community chat</li>
            <li>Explore our video library</li>
          </ul>
        `),
      };

    case 'event_reminder':
      return {
        subject: `Reminder: ${data.event_name || 'Event'} is tomorrow!`,
        html: wrapper('Event Tomorrow! ⏰', `
          <p style="color:#e0e0e0;">Hey ${data.user_name || 'there'},</p>
          <p style="color:#e0e0e0;"><strong>${data.event_name}</strong> is happening tomorrow!</p>
          <p style="color:#e0e0e0;">📅 ${data.event_date || ''}</p>
          <p style="color:#e0e0e0;">📍 ${data.event_location || ''}</p>
          ${data.pin ? `<p style="color:#e0e0e0;">Your PIN: <strong style="color:#3210FC;">${data.pin}</strong></p>` : ''}
        `),
      };

    case 'check_in_confirmation':
      return {
        subject: `Thanks for attending ${data.event_name || ''}!`,
        html: wrapper('Thanks for coming! 🎉', `
          <p style="color:#e0e0e0;">Hey ${data.user_name || 'there'},</p>
          <p style="color:#e0e0e0;">Thanks for attending <strong>${data.event_name}</strong>!</p>
          <p style="color:#e0e0e0;">We hope you had a great time. See you at the next one!</p>
        `),
      };

    default:
      return {
        subject: data.subject || 'District 216',
        html: wrapper(data.subject || 'District 216', `
          <div style="color:#e0e0e0;line-height:1.6;">${data.body || data.html || data.message || ''}</div>
        `),
      };
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const payload = await req.json();
    const { to, type, ...data } = payload;
    const RESEND_KEY = Deno.env.get('RESEND_API_KEY') || '';
    const FROM_EMAIL = Deno.env.get('FROM_EMAIL') || 'team@district216.com';

    if (!to) {
      return new Response(JSON.stringify({ error: 'Missing "to" email' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { subject, html } = buildTemplate(type || 'default', data);

    if (!RESEND_KEY) {
      return new Response(
        JSON.stringify({ success: false, reason: 'No email service configured. Set RESEND_API_KEY.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: FROM_EMAIL, to, subject, html }),
    });

    const result = await resp.json();
    return new Response(
      JSON.stringify({ success: resp.ok, ...result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
