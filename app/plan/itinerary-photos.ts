import { knownPhotosForDay } from "@/lib/landmark-photo";
import type { Plan } from "@/lib/trip";

export function itineraryPhotos(plan: Plan, index: number) {
  const day = plan.days[index];
  const matched = knownPhotosForDay([day.morning, day.afternoon, day.evening].join(" "), plan.input.to);
  const photos = [...(plan.dayGalleries?.[index] ?? []), ...(plan.dayPhotos?.[index] ? [plan.dayPhotos[index]] : []), ...matched];
  return [...new Map(photos.map(photo => [photo.url, photo])).values()].slice(0, 3);
}
