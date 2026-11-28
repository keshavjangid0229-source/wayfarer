import Image from "next/image";
import type { LandmarkPhoto } from "@/lib/landmark-photo";
import type { Plan } from "@/lib/trip";

export function DayScene({ day, index, cost, photos }: {
  day: Plan["days"][number];
  index: number;
  cost?: string;
  photos: LandmarkPhoto[];
}) {
  return (
    <article className="itinerary-day" id={"day-" + (index + 1)}>
      {photos.length > 0 && (
        <div className="itinerary-day-photos" data-count={photos.length}>
          {photos.map(photo => (
            <figure key={photo.url}>
              <Image src={photo.url} alt={photo.name} fill sizes="(max-width: 700px) 90vw, 45vw" unoptimized />
              <figcaption><a href={photo.creditUrl} target="_blank" rel="noreferrer">{photo.name}{photo.attribution && " · " + photo.attribution}</a></figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="itinerary-day-copy">
        <h4>Day {String(index + 1).padStart(2, "0")}</h4>
        <dl>
          <div><dt>Morning</dt><dd>{day.morning}</dd></div>
          <div><dt>Afternoon</dt><dd>{day.afternoon}</dd></div>
          <div><dt>Evening</dt><dd>{day.evening}</dd></div>
        </dl>
        {!photos.length && <p className="itinerary-photo-note">Matching landmark photo unavailable.</p>}
        {cost && <p className="itinerary-photo-note">Estimated local cost · {cost}</p>}
      </div>
    </article>
  );
}
