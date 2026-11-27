import { z } from "zod";

export const landmarkPhoto = z.object({
  name: z.string().min(1).max(300),
  url: z.url({ protocol: /^https$/, hostname: /^(?:upload|thumb)\.wikimedia\.org$/ }).max(1200),
  creditUrl: z.url({ protocol: /^https$/, hostname: /^commons\.wikimedia\.org$/ }).max(1200),
});

export type LandmarkPhoto = z.infer<typeof landmarkPhoto>;

type WikiPage = { title: string; pageimage?: string; thumbnail?: { source: string } };

async function wikiPages(params: Record<string, string>, signal: AbortSignal) {
  const endpoint = new URL("https://en.wikipedia.org/w/api.php");
  endpoint.search = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", prop: "pageimages",
    piprop: "thumbnail|name", pithumbsize: "1280", pilicense: "free",
    ...params,
  }).toString();
  const response = await fetch(endpoint, {
    headers: { "User-Agent": "WayfarerTravelPlanner/1.0 (landmark photo lookup)" },
    signal,
  });
  if (!response.ok) return;
  const data = await response.json();
  return data.query as { pages?: WikiPage[]; redirects?: { from: string; to: string }[] } | undefined;
}

function toPhoto(page: WikiPage | undefined, name: string) {
  if (!page?.pageimage || !page.thumbnail?.source.includes("/wikipedia/commons/")) return;
  const photo = landmarkPhoto.safeParse({
    name,
    url: page.thumbnail.source.split("?")[0],
    creditUrl: "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(page.pageimage),
  });
  return photo.success ? photo.data : undefined;
}

function comparable(name: string) {
  return name.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ").trim();
}

export async function photoForLandmark(name: string, destination: string): Promise<LandmarkPhoto | undefined> {
  const plainName = name.replace(/^The /i, "").replace(/\s*\([^()]*\)\s*$/, "").trim();
  const city = destination.split(",")[0].trim();
  const titles = [...new Set([plainName + ", " + city, name, plainName])].filter(title => !title.includes("|"));
  const signal = AbortSignal.timeout(5000);
  try {
    const exact = await wikiPages({ titles: titles.join("|"), redirects: "1" }, signal);
    for (const title of titles) {
      const resolved = exact?.redirects?.find(redirect => comparable(redirect.from) === comparable(title))?.to ?? title;
      const photo = toPhoto(exact?.pages?.find(page => comparable(page.title) === comparable(resolved)), name);
      if (photo) return photo;
    }

    const searchName = comparable(plainName);
    if (searchName.length < 6) return;
    const searched = await wikiPages({
      generator: "search", gsrnamespace: "0", gsrlimit: "5",
      gsrsearch: plainName + " " + city,
    }, signal);
    for (const page of searched?.pages ?? []) {
      const pageTitle = comparable(page.title);
      if (!(" " + pageTitle + " ").includes(" " + searchName + " ")) continue;
      const photo = toPhoto(page, name);
      if (photo) return photo;
    }
  } catch {
    // The itinerary is still useful without an available, matching photo.
  }
}
