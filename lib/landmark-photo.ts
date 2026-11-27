import { z } from "zod";

export const landmarkPhoto = z.object({
  name: z.string().min(1).max(300),
  url: z.url({ protocol: /^https$/, hostname: /^(?:upload|thumb)\.wikimedia\.org$/ }).max(1200),
  creditUrl: z.url({ protocol: /^https$/, hostname: /^commons\.wikimedia\.org$/ }).max(1200),
});

export type LandmarkPhoto = z.infer<typeof landmarkPhoto>;

export async function photoForLandmark(name: string, destination: string): Promise<LandmarkPhoto | undefined> {
  const endpoint = new URL("https://en.wikipedia.org/w/api.php");
  const plainName = name.replace(/^The /i, "");
  const city = destination.split(",")[0].trim();
  const titles = [plainName + ", " + city, name, plainName].filter(title => !title.includes("|"));
  endpoint.search = new URLSearchParams({
    action: "query", format: "json", formatversion: "2",
    titles: [...new Set(titles)].join("|"), redirects: "1", prop: "pageimages",
    piprop: "thumbnail|name", pithumbsize: "1280", pilicense: "free",
  }).toString();

  try {
    const response = await fetch(endpoint, {
      headers: { "User-Agent": "WayfarerTravelPlanner/1.0 (landmark photo lookup)" },
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return;
    const data = await response.json();
    const pages: { title: string; pageimage?: string; thumbnail?: { source: string } }[] = data.query?.pages ?? [];
    const redirects: { from: string; to: string }[] = data.query?.redirects ?? [];
    const page = titles.map(title => {
      const resolved = redirects.find(redirect => redirect.from.toLowerCase() === title.toLowerCase())?.to ?? title;
      return pages.find(candidate => candidate.title.toLowerCase() === resolved.toLowerCase());
    }).find(candidate => candidate?.pageimage && candidate.thumbnail?.source.includes("/wikipedia/commons/"));
    if (!page?.pageimage || !page.thumbnail?.source?.includes("/wikipedia/commons/")) return;
    const photo = landmarkPhoto.safeParse({
      name,
      url: page.thumbnail.source.split("?")[0],
      creditUrl: "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(page.pageimage),
    });
    if (photo.success) return photo.data;
  } catch {
    // Itinerary generation remains available if the image provider is unavailable.
  }
}
