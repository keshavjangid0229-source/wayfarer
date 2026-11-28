import { z } from "zod";
import knownLandmarks from "./known-landmarks.json";

export const landmarkPhoto = z.object({
  name: z.string().min(1).max(300),
  url: z.union([
    z.string().regex(/^\/landmarks\/[a-z0-9-]+\.jpg$/),
    z.url({ protocol: /^https$/, hostname: /^(?:upload|thumb)\.wikimedia\.org$/ }).max(1200),
  ]),
  attribution: z.string().max(300).optional(),
  creditUrl: z.url({ protocol: /^https$/, hostname: /^commons\.wikimedia\.org$/ }).max(1200),
});

export type LandmarkPhoto = z.infer<typeof landmarkPhoto>;

type WikiPage = { title: string; pageimage?: string; thumbnail?: { source: string } };

async function wikiPages(params: Record<string, string>, signal: AbortSignal, browser = false) {
  const endpoint = new URL("https://en.wikipedia.org/w/api.php");
  endpoint.search = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", prop: "pageimages",
    piprop: "thumbnail|name", pithumbsize: "1280", pilicense: "free",
    ...(browser ? { origin: "*" } : {}),
    ...params,
  }).toString();
  const response = await fetch(endpoint, {
    headers: browser ? undefined : { "User-Agent": "WayfarerTravelPlanner/1.0 (landmark photo lookup)" },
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

export function comparable(name: string) {
  return name.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ").trim();
}

export function knownPhotosForDay(activities: string, destination: string) {
  const city = comparable(destination.split(",")[0]);
  const text = " " + comparable(activities) + " ";
  return knownLandmarks.filter(photo => photo.city === city && (
    text.includes(" " + comparable(photo.name.replace(/^The /i, "").split(",")[0]) + " ") ||
    (photo.name === "Amber Palace" && / (?:amber fort|amer fort) /.test(text))
  ));
}

export async function photoForLandmark(name: string, destination: string): Promise<LandmarkPhoto | undefined> {
  const local = knownPhotosForDay(name, destination)[0];
  if (local) return { ...local, name };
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

export async function photoForDestination(destination: string, signal: AbortSignal) {
  const [city, region] = destination.split(",").map(part => part.trim());
  const titles = [...new Set([region ? city + ", " + region : city, city])].filter(title => title && !title.includes("|"));
  const result = await wikiPages({ titles: titles.join("|") }, signal, true);
  for (const title of titles) {
    const page = result?.pages?.find(page => comparable(page.title) === comparable(title));
    const photo = toPhoto(page, title);
    if (photo) return { ...photo, name: title + " · destination view" };
  }
}
