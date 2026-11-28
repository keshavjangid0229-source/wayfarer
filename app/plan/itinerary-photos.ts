import knownLandmarks from "@/lib/known-landmarks.json";
import { comparable, knownPhotosForDay, type LandmarkPhoto } from "@/lib/landmark-photo";
import type { Plan } from "@/lib/trip";

const mountainViews = ["solang-valley.jpg", "jogini-falls.jpg", "old-manali.jpg", "hadimba-devi-temple.jpg"]
  .flatMap(file => knownLandmarks.filter(photo => photo.url.endsWith("/" + file)))
  .map(photo => ({ ...photo, name: photo.name + " · illustrative mountain view" }));

export function itineraryPhotos(plan: Plan, index: number, destinationPhoto?: LandmarkPhoto) {
  const city = comparable(plan.input.to.split(",")[0]);
  const hillTrip = /\b(chopta|nainital|manali|shimla|mussoorie|darjeeling|munnar|auli|narkanda|shoja|mcleodganj|dharamshala|uttarakhand|himachal pradesh|sikkim|ladakh)\b/.test(comparable(plan.input.to));
  const exact = plan.days.map((day, dayIndex) => {
    const matched = knownPhotosForDay([day.morning, day.afternoon, day.evening].join(" "), plan.input.to);
    const primary = plan.dayPhotos?.[dayIndex];
    return [...new Map([...(plan.dayGalleries?.[dayIndex] ?? []), ...(primary ? [primary] : []), ...matched]
      .map(photo => [photo.url, photo])).values()].slice(0, 3);
  });
  const reserved = new Set(exact.flat().map(photo => photo.url));
  const local = knownLandmarks.filter(photo => photo.city === city)
    .map(photo => ({ ...photo, name: photo.name + " · destination view" }));
  const fallback = [...local, ...(destinationPhoto ? [destinationPhoto] : []), ...(hillTrip ? mountainViews : [])];
  const unique = [...new Map(fallback.map(photo => [photo.url, photo])).values()].filter(photo => !reserved.has(photo.url));
  let missing = 0;
  for (let day = 0; day <= index; day++) {
    const gallery = exact[day].filter(photo => !exact.slice(0, day).some(previous => previous.some(item => item.url === photo.url)));
    if (day === index) {
      if (gallery.length) return gallery;
      const photo = unique[missing % unique.length] ?? fallback[missing % fallback.length];
      return photo ? [photo] : exact[day];
    }
    if (!gallery.length) missing++;
  }
  return [];
}
