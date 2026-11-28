import Image from "next/image";
import Link from "next/link";
import { DestinationSearch } from "./plan/destination-search";
import { ExploreDestinations } from "./explore-destinations";
import "./explore.css";

export default function Home() {
  return (
    <main className="explore-home" id="home">
      <div className="explore-background" aria-hidden="true">
        <Image src="/explore/valley.webp" alt="" fill priority sizes="100vw" />
      </div>
      <header className="explore-shell explore-header">
        <Link href="/" className="explore-brand"><span aria-hidden="true">✧</span> Wayfarer</Link>
        <nav aria-label="Main navigation">
          <Link href="/" aria-current="page">Home</Link>
          <a href="#destinations">Destinations</a>
          <Link href="/plan">Plan Trip</Link>
          <Link href="/plan?saved=1">My Trips</Link>
        </nav>
      </header>

      <section className="explore-shell explore-hero" aria-labelledby="home-title">
        <h1 id="home-title">Your next trip<br /><em>starts here.</em></h1>
        <p>Find the best way to get there, discover places worth a stop, and build a day-by-day itinerary.</p>
        <div className="explore-actions">
          <Link className="explore-primary" href="/plan">Plan a trip</Link>
          <a className="explore-secondary" href="#destinations">Explore destinations</a>
        </div>
      </section>

      <div className="explore-shell">
        <form className="explore-form" action="/plan" method="get" aria-label="Start planning a trip">
          <DestinationSearch label="Destination" />
          <label>Start date<input type="date" name="start" /></label>
          <label>Budget (₹)<input type="number" name="budget" min="1" max="10000000" placeholder="e.g. 20000" /></label>
          <label>Duration<select name="days" defaultValue="3">
            {Array.from({ length: 10 }, (_, index) => index + 1).map(day => (
              <option key={day} value={day}>{day} {day === 1 ? "day" : "days"}</option>
            ))}
          </select></label>
          <button className="explore-primary">Continue to planner</button>
        </form>
        <ExploreDestinations />
      </div>
    </main>
  );
}
