"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const filters = [
  ["Mountains", "♧"], ["Nature", "♧"], ["Photography", "◎"], ["Trekking", "♙"],
  ["Spiritual", "♜"], ["Weekend", "☕"], ["Family", "♧"], ["Luxury", "◇"],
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
            <span aria-hidden="true">{item === "Mountains" ? "△" : icon}</span>{item}
          </button>
        ))}
      </div>
      <section className="explore-destinations" id="destinations" aria-labelledby="destination-heading">
        <div className="explore-section-head">
          <div><h2 id="destination-heading">Popular Destinations</h2><p>Handpicked places for your next adventure</p></div>
          <button type="button" onClick={() => setFilter(null)}>Explore All <span aria-hidden="true">→</span></button>
        </div>
        <div className="explore-cards" aria-describedby="photo-note">
          {shown.map(place => (
            <article className="explore-card" key={place.name}>
              <Link href={"/plan?to=" + encodeURIComponent(place.name + ", " + place.region)}>
                <Image src={"/musafiri/" + place.photo + "-720.webp"} alt="" fill sizes="(max-width: 640px) 68vw, (max-width: 950px) 32vw, 20vw" />
                <span><strong>⌖ {place.name}</strong><small>{place.region}</small></span>
              </Link>
              <button type="button" className="explore-favorite" aria-label={"Favorite " + place.name} aria-pressed={favorites.includes(place.name)} onClick={() => toggleFavorite(place.name)}>{favorites.includes(place.name) ? "♥" : "♡"}</button>
            </article>
          ))}
        </div>
        <small className="explore-photo-note" id="photo-note">Landscape photos are illustrative.</small>
      </section>
    </div>
  );
}
