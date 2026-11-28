"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

const filters = ["All escapes", "Mountains", "Nature", "Weekend"] as const;
const destinations = [
  { name: "Shoja", region: "Himachal Pradesh", photo: "valley", categories: ["Mountains", "Nature", "Weekend"] },
  { name: "Rishikesh", region: "Uttarakhand", photo: "sunrise", categories: ["Nature", "Weekend"] },
  { name: "Munnar", region: "Kerala", photo: "tea-hills", categories: ["Nature", "Weekend"] },
  { name: "Narkanda", region: "Himachal Pradesh", photo: "winter-forest", categories: ["Mountains", "Nature"] },
  { name: "Poon Hill", region: "Nepal", photo: "poon-hill", categories: ["Mountains", "Nature"] },
];

export function ExploreDestinations() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All escapes");
  const shown = filter === "All escapes" ? destinations : destinations.filter(place => place.categories.includes(filter));
  return (
    <section className="explore-destinations" id="destinations" aria-labelledby="destination-heading">
      <div className="explore-section-head">
        <h2 id="destination-heading">Find your next escape</h2>
        <div className="explore-filters" aria-label="Filter destinations">
          {filters.map(item => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}
        </div>
      </div>
      <div className="explore-cards">
        {shown.map(place => (
          <Link className="explore-card" key={place.name} href={"/plan?to=" + encodeURIComponent(place.name + ", " + place.region)}>
            <Image src={"/explore/" + place.photo + ".webp"} alt="" fill sizes="(max-width: 640px) 68vw, (max-width: 950px) 32vw, 20vw" />
            <span><strong>{place.name}</strong><small>{place.region}</small></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
