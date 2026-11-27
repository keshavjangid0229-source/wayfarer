import Image from "next/image";
import type { Plan } from "@/lib/trip";

const manaliScenes = [
  { title: "Into Manali", images: ["/manali-temple.jpg", "/forest.jpg", "/cafe.jpg"] },
  { title: "Up to Solang", images: ["/manali-solang.jpg", "/mountains.jpg", "/forest.jpg"] },
  { title: "Slow down in Old Manali", images: ["/old-manali.jpg", "/cafe.jpg", "/mountains.jpg"] },
];

export function DayScene({ day, index, sample, cost, photo, additionalPhotos }: {
  day: Plan["days"][number];
  index: number;
  sample: boolean;
  cost?: string;
  additionalPhotos?: NonNullable<Plan["dayGalleries"]>[number];
  photo?: NonNullable<Plan["dayPhotos"]>[number];
}) {
  const scene = sample ? manaliScenes[index] : undefined;
  const images = scene?.images ?? [];
  const gallery = additionalPhotos?.length ? additionalPhotos : photo ? [photo] : [];
  return (
    <article className="day-scene" id={"day-" + (index + 1)}>
      {gallery.length > 0 ? (
        <div className="day-mosaic day-landmark" data-photos={gallery.length}>
          {gallery.map(item => <figure key={item.url}><Image src={item.url} alt={item.name} fill sizes="100vw" unoptimized /></figure>)}
        </div>
      ) : images.length > 0 && <div className="mosaic day-mosaic" aria-hidden="true">
        {images.map((src, imageIndex) => <figure key={src}><Image src={src} alt="" fill sizes={imageIndex === 0 ? "70vw" : "35vw"} /></figure>)}
      </div>}
      <div className="day-shade" />
      <div className="day-copy scene-reveal">
        <p className="eyebrow">DAY {String(index + 1).padStart(2, "0")}</p>
        <h4>{scene?.title ?? "Day " + (index + 1)}</h4>
        <dl>
          <div><dt>Morning</dt><dd>{day.morning}</dd></div>
          <div><dt>Afternoon</dt><dd>{day.afternoon}</dd></div>
          <div><dt>Evening</dt><dd>{day.evening}</dd></div>
        </dl>
        {gallery.map(item => <a key={item.url} className="day-photo-credit" href={item.creditUrl} target="_blank" rel="noreferrer">{item.name} photo</a>)}
        {cost && <p className="day-cost">Estimated local cost · {cost}</p>}
      </div>
    </article>
  );
}
