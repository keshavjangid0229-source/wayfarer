import knownLandmarks from "@/lib/known-landmarks.json";
import { comparable, knownPhotosForDay, type LandmarkPhoto } from "@/lib/landmark-photo";
import type { Plan } from "@/lib/trip";

export function itineraryPhotos(plan: Plan, index: number, destinationPhoto?: LandmarkPhoto) {
  const day = plan.days[index];
  const matched = knownPhotosForDay([day.morning, day.afternoon, day.evening].join(" "), plan.input.to);
  const photos = [...(plan.dayGalleries?.[index] ?? []), ...(plan.dayPhotos?.[index] ? [plan.dayPhotos[index]] : []), ...matched];
  if (photos.length) return [...new Map(photos.map(photo => [photo.url, photo])).values()].slice(0, 3);

  const city = comparable(plan.input.to.split(",")[0]);
  const destinationPhotos = knownLandmarks.filter(photo => photo.city === city);
  const fallback = destinationPhotos[index % destinationPhotos.length];
  return fallback ? [{ ...fallback, name: fallback.name + " · destination view" }] : destinationPhoto ? [destinationPhoto] : [];
}
