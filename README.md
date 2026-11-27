# Wayfarer AI Travel Planner

Run `npm install` and `npm run dev`, then open the local URL printed by Next.js. The Delhi to Manali sample works with no credentials. Without Supabase, saved trips are stored in the current browser.

For live Places and Gemini, copy `.env.example` to `.env.local` and set the Google Places key, Gemini key, and a Gemini model ID that accepts JSON responses. Keep both API keys on the server. Transport cards show planning guidance. There is no schedules or fares provider connected.

For account-backed trips, add the Supabase URL and publishable key, apply `supabase/schema.sql` in Supabase, and allow the app origin in the Auth redirect URLs. Sign-in uses email links. Review the upstream API usage policies and configure access controls and quotas before a public deployment.
