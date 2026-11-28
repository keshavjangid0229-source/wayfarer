import { z } from "zod";
import { requestClient, requestLimit } from "@/lib/request-limit";

const destinationQuery = z.string().trim().min(3).max(80);
const globalLimit = requestLimit(60, 60_000);
const clientLimit = requestLimit(30, 60_000);

export async function GET(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ suggestions: [] }, { status: 403 });
  }
  const query = destinationQuery.safeParse(new URL(request.url).searchParams.get("q"));
  if (!query.success) return Response.json({ suggestions: [] });
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return Response.json({ suggestions: [] });

  const retryAfter = globalLimit("destinations") || clientLimit(requestClient(request));
  if (retryAfter) return Response.json(
    { suggestions: [] }, { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );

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
    if (!response.ok) {
      console.warn("wayfarer.destinations.provider_failed", { status: response.status });
      return Response.json({ suggestions: [] }, { status: 502 });
    }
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
