import { createClient } from "@supabase/supabase-js";

export async function authenticate(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { error: Response.json({ error: "Sign-in is not configured." }, { status: 503 }) };
  const token = request.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return { error: Response.json({ error: "Sign in to continue." }, { status: 401 }) };
  const db = createClient(url, key, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) {
    const unavailable = error?.status === 0 || (error?.status ?? 0) >= 500;
    return { error: Response.json(
      { error: unavailable ? "Sign-in verification is temporarily unavailable." : "Sign in again to continue." },
      { status: unavailable ? 502 : 401 },
    ) };
  }
  return { db, userId: data.user.id };
}
