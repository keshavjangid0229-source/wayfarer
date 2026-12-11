"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const filters = [
  ["Mountains", "m2 19 7-11 4 6 3-10 6 15H2Z M7 11l2 2 2-2"],
  ["Nature", "M12 22v-6m0-14L6 9h3l-5 8h16l-5-8h3l-6-7Z"],
  ["Photography", "M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"],
  ["Trekking", "M14 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-5 6 3-4 3 2 2 4h3m-8-6-2 8 4 3 1 4m-5-7-2 4-4 3m16-11v11M7 7 5 13"],
  ["Spiritual", "m2 8 10-5 10 5H2Zm1 12h18M5 17h14M7 8v9m5-9v9m5-9v9"],
  ["Weekend", "M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Zm13 1h3a2 2 0 0 1 0 4h-3M2 22h20M8 6V3m4 3V2"],
  ["Family", "M15 6a3 3 0 1 0-6 0 3 3 0 0 0 6 0ZM6 20v-2a6 6 0 0 1 12 0v2H6Zm-2-8a2 2 0 1 1 2-3m14 3a2 2 0 1 0-2-3M2 19v-2a4 4 0 0 1 4-4m16 6v-2a4 4 0 0 0-4-4"],
  ["Luxury", "m2 8 4-5h12l4 5-10 13L2 8Zm0 0h20M9 3 7 8l5 13 5-13-2-5"],
] as const;
const destinations = [
  { name: "Shoja", region: "Himachal Pradesh", photo: "01", categories: ["Mountains", "Nature", "Photography", "Weekend"] },
  { name: "Rishikesh", region: "Uttarakhand", photo: "02", categories: ["Mountains", "Nature", "Spiritual", "Weekend", "Family"] },
  { name: "Munnar", region: "Kerala", photo: "03", categories: ["Mountains", "Nature", "Photography", "Family", "Luxury"] },
  { name: "Narkanda", region: "Himachal Pradesh", photo: "04", categories: ["Mountains", "Nature", "Trekking", "Weekend"] },
  { name: "Poon Hill", region: "Nepal", photo: "05", categories: ["Mountains", "Nature", "Photography", "Trekking"] },
];

export function ExploreDestinations() {
  const [filter, setFilter] = useState<string | null>("Mountains");
  const [favorites, setFavorites] = useState<string[]>([]);
  const shown = filter ? destinations.filter(place => place.categories.includes(filter)) : destinations;

  useEffect(() => {
    function loadFavorites() {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem("wayfarer-favorite-destinations") ?? "[]");
        if (Array.isArray(saved)) setFavorites(saved.filter(name => destinations.some(place => place.name === name)));
      } catch {}
    }

    const frame = requestAnimationFrame(loadFavorites);
    window.addEventListener("storage", loadFavorites);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("storage", loadFavorites);
    };
  }, []);

  function toggleFavorite(name: string) {
    const next = favorites.includes(name) ? favorites.filter(item => item !== name) : [...favorites, name];
    setFavorites(next);
    try { localStorage.setItem("wayfarer-favorite-destinations", JSON.stringify(next)); } catch {}
  }

  return (
    <div id="explore">
      <div className="explore-filters" aria-label="Filter destinations">
        {filters.map(([item, icon]) => (
          <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(filter === item ? null : item)}>
            <span aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                <path d={icon} />
              </svg>
            </span>
            {item}
          </button>
        ))}
      </div>
      <section className="explore-destinations" id="destinations" data-landing-reveal aria-labelledby="destination-heading">
        <div className="explore-section-head">
          <div><h2 id="destination-heading">Popular destinations</h2><p>Choose a place to start your itinerary.</p></div>
          <button type="button" onClick={() => setFilter(null)}>Show all <span aria-hidden="true">→</span></button>
        </div>
        <div className="explore-cards" aria-describedby="photo-note">
          {shown.map(place => (
            <article className="explore-card" key={place.name}>
              <Link href={"/?to=" + encodeURIComponent(place.name + ", " + place.region) + "#trip-planner"}>
                <Image src={"/musafiri/" + place.photo + "-720.webp"} alt="" fill sizes="(max-width: 640px) 68vw, (max-width: 950px) 32vw, 20vw" />
                <span><strong>{place.name}</strong><small>{place.region}</small></span>
              </Link>
              <button type="button" className="explore-favorite" aria-label={"Favorite " + place.name} aria-pressed={favorites.includes(place.name)} onClick={() => toggleFavorite(place.name)}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={favorites.includes(place.name) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6"><path d="M20.7 4.8a5.3 5.3 0 0 0-7.5 0L12 6l-1.2-1.2a5.3 5.3 0 0 0-7.5 7.5L12 21l8.7-8.7a5.3 5.3 0 0 0 0-7.5Z" /></svg></button>
            </article>
          ))}
        </div>
        <small className="explore-photo-note" id="photo-note">Landscape photos are illustrative.</small>
      </section>
    </div>
  );
}
