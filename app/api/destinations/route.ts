import { z } from "zod";

const destinationQuery = z.string().trim().min(3).max(80);
let remaining = 60;
let resetsAt = 0;

export async function GET(request: Request) {
  const query = destinationQuery.safeParse(new URL(request.url).searchParams.get("q"));
  if (!query.success) return Response.json({ suggestions: [] });
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return Response.json({ suggestions: [] });

  const now = Date.now();
  if (now >= resetsAt) {
    resetsAt = now + 60_000;
    remaining = 60;
  }
  if (remaining <= 0) return Response.json(
    { suggestions: [] }, { status: 429, headers: { "Retry-After": String(Math.ceil((resetsAt - now) / 1000)) } },
  );
  remaining--;

  try {
    const response = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "suggestions.placePrediction.text.text",
      },
      body: JSON.stringify({ input: query.data, includedPrimaryTypes: ["(cities)"], regionCode: "in" }),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return Response.json({ suggestions: [] }, { status: 502 });
    const data = await response.json() as { suggestions?: { placePrediction?: { text?: { text?: string } } }[] };
    const suggestions = (data.suggestions ?? []).flatMap(item => {
      const name = item.placePrediction?.text?.text;
      return name && name.length <= 80 ? [name] : [];
    }).slice(0, 5);
    return Response.json({ suggestions });
  } catch {
    return Response.json({ suggestions: [] }, { status: 502 });
  }
}
