"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const photos = ["01", "02", "03", "04", "05"];

export function MusafiriScenery() {
  const [{ active, previous }, setScene] = useState({ active: 0, previous: -1 });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;

    function updateRotation() {
      clearInterval(timer);
      if (!paused && !motion.matches && !document.hidden) {
        timer = setInterval(() => setScene(({ active }) => ({ active: (active + 1) % photos.length, previous: active })), 8500);
      }
    }

    updateRotation();
    motion.addEventListener("change", updateRotation);
    document.addEventListener("visibilitychange", updateRotation);
    return () => {
      clearInterval(timer);
      motion.removeEventListener("change", updateRotation);
      document.removeEventListener("visibilitychange", updateRotation);
    };
  }, [paused]);

  return (
    <>
      <div className="explore-background" aria-hidden="true">
        {photos.map((photo, index) => (
          <Image key={photo} src={"/musafiri/" + photo + "-2200.webp"} alt="" fill
            sizes="100vw" priority={index === 0} loading={index === 0 ? undefined : "eager"}
            className={active === index ? "is-current" : previous === index ? "is-previous" : ""} />
        ))}
      </div>
      <div className="scenery-controls" role="group" aria-label="Background slideshow">
        {photos.map((photo, index) => (
          <button key={photo} type="button" aria-label={"Show landscape " + (index + 1)}
            aria-pressed={index === active} onClick={() => { setScene(scene => scene.active === index ? scene : { active: index, previous: scene.active }); setPaused(true); }} />
        ))}
        <button className="scenery-play" type="button" onClick={() => setPaused(value => !value)}
          aria-label={paused ? "Play slideshow" : "Pause slideshow"}>{paused ? "▶" : "Ⅱ"}</button>
      </div>
    </>
  );
}
