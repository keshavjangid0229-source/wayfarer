import { isIP } from "node:net";

export function requestClient(request: Request) {
  const address = request.headers.get("x-vercel-forwarded-for")?.trim();
  return process.env.VERCEL === "1" && address && isIP(address) ? address : "shared";
}

export function requestLimit(max: number, windowMs: number) {
  const entries = new Map<string, { remaining: number; expires: number; reported?: boolean }>();
  return (key: string) => {
    const now = Date.now();
    for (const [id, entry] of entries) if (entry.expires <= now) entries.delete(id);
    const entry = entries.get(key) ?? { remaining: max, expires: now + windowMs };
    if (entry.remaining <= 0) {
      if (!entry.reported) {
        console.warn("wayfarer.rate_limit.blocked", { max, windowMs });
        entry.reported = true;
      }
      return Math.ceil((entry.expires - now) / 1000);
    }
    entries.set(key, { remaining: entry.remaining - 1, expires: entry.expires });
    return 0;
  };
}
