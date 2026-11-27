import Link from "next/link";
import Image from "next/image";
import "./trailer.css";

const scenes = [
  {
    title: "The Journey",
    description: "Choose your destination and explore ways to get there.",
    image: "/trailer-road.jpg",
  },
  {
    title: "The Places",
    description: "Discover places to see, neighborhoods to explore, and spots to eat.",
    image: "/trailer-places.jpg",
  },
  {
    title: "Your Days",
    description: "See it all come together in a day-by-day itinerary.",
    image: "/trailer-days.jpg",
  },
];

export default function Home() {
  return (
    <main className="trailer">
      {scenes.map((scene, index) => (
        <section className="trailer-scene" key={scene.title} aria-labelledby={"scene-title-" + index}>
          <div className="trailer-image">
            <Image src={scene.image} alt="" fill priority={index === 0} sizes="100vw" />
          </div>
          {index === 0 && (
            <nav className="wrap trailer-nav" aria-label="Main navigation">
              <Link href="/" className="trailer-brand">✦ Wayfarer</Link>
              <Link href="/plan" className="trailer-button">Plan Trip</Link>
            </nav>
          )}
          <div className="wrap trailer-copy">
            <div className="scene-reveal">
              {index === 0
                ? <h1 id="scene-title-0">{scene.title}</h1>
                : <h2 id={"scene-title-" + index}>{scene.title}</h2>}
              <p>{scene.description}</p>
              {index === 0 && <Link href="/plan" className="trailer-button">Plan Trip</Link>}
              {index === scenes.length - 1 && <Link href="/plan" className="trailer-button">Plan Trip</Link>}
            </div>
          </div>
          {index === 0 && <a className="trailer-scroll" href="#trailer-next">Scroll to explore</a>}
          {index === 0 && <span id="trailer-next" className="trailer-anchor" />}
        </section>
      ))}
    </main>
  );
}
