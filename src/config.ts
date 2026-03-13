// Supabase project configuration
// Option 1: Set these in your .env file and use expo-constants
// Option 2: Replace the placeholder values below directly
// Found in: Supabase Dashboard → Settings → API

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://vvzbaiqhbdolarshknuo.supabase.co';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2emJhaXFoYmRvbGFyc2hrbnVvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE3MzM3MTcsImV4cCI6MjA4NzMwOTcxN30.ab9pqGpiZ-5jd76TXvyFySN6aSqDCZ5SyEnH4VBSmsk';

// Google Calendar API (optional)
export const GOOGLE_CALENDAR_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CALENDAR_CLIENT_ID || '';

// Authorize.net payment config
export const AUTHNET_API_LOGIN_ID = process.env.EXPO_PUBLIC_AUTHNET_API_LOGIN_ID || '79sKCf33Ea';
export const AUTHNET_CLIENT_KEY = process.env.EXPO_PUBLIC_AUTHNET_CLIENT_KEY || '5pdAHJSaH3346pgjY9vc2dnt4qsFWCQzxsq33ZETP6qMb98GU2m96a95UkLh9rpx';
export const AUTHNET_SANDBOX = (process.env.EXPO_PUBLIC_AUTHNET_SANDBOX || 'false') === 'true';

// External integration keys (used by Edge Functions, not exposed in app)
// Set these as Supabase secrets via: supabase secrets set KEY=value
// WORDPRESS_URL, WORDPRESS_APP_PASSWORD
// CIRCLE_API_KEY
// EVENTBRITE_API_KEY
// HUMANITIX_API_KEY
// RESEND_API_KEY
