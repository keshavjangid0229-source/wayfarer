"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

export function ScrollMotion() {
  const pathname = usePathname();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({ anchors: true, lerp: 0.095 });
      const tick = (seconds: number) => lenis.raf(seconds * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      document.documentElement.classList.add("scroll-motion");
      const hero = gsap.context(() => {
        for (const section of document.querySelectorAll("[data-landing-reveal]")) {
          if (section.getBoundingClientRect().top < window.innerHeight * .9) continue;
          gsap.fromTo(section, { opacity: .45, y: 24 }, {
            opacity: 1,
            y: 0,
            duration: .8,
            ease: "power3.out",
            clearProps: "opacity,transform",
            scrollTrigger: { trigger: section, start: "top 94%", once: true },
          });
        }
        for (const section of document.querySelectorAll(".trailer-scene")) {
          const image = section.querySelector(".trailer-image");
          if (!image) continue;
          gsap.fromTo(image, { yPercent: -8 }, {
            yPercent: 8,
            ease: "none",
            scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: true },
          });
        }
      });
      const scenes = new Map<Element, ReturnType<typeof gsap.context>>();
      function syncScenes() {
        for (const [scene, motion] of scenes) {
          if (!scene.isConnected) {
            motion.revert();
            scenes.delete(scene);
          }
        }
        let added = false;
        for (const scene of document.querySelectorAll(".scene-reveal, .day-mosaic, .itinerary-day")) {
          if (scenes.has(scene)) continue;
          added = true;
          const mosaic = scene.classList.contains("day-mosaic");
          const motion = gsap.context(() => {
            if (scene.matches(".itinerary-day")) {
              const content = [...scene.children];
              gsap.fromTo(content, { opacity: .3, y: 18 }, {
                opacity: 1, y: 0, ease: "none",
                scrollTrigger: { trigger: scene, start: "top bottom", end: "top 72%", scrub: true },
              });
              gsap.to(scene, {
                opacity: .2, ease: "none", immediateRender: false,
                scrollTrigger: { trigger: scene, start: "bottom 28%", end: "bottom top", scrub: true },
              });
              return;
            }
            gsap.fromTo(scene,
              mosaic ? { scale: 1.17, yPercent: -4 } : { autoAlpha: 0.2, y: 38 },
              {
                ...(mosaic ? { scale: 1, yPercent: 0 } : { autoAlpha: 1, y: 0 }),
                ease: "none",
                scrollTrigger: {
                  trigger: mosaic ? scene.closest(".day-scene") : scene,
                  start: "top 96%", end: "top 50%", scrub: true,
                },
              },
            );
          });
          scenes.set(scene, motion);
        }
        if (added) ScrollTrigger.refresh();
      }
      syncScenes();
      const observer = new MutationObserver(syncScenes);
      observer.observe(document.body, { childList: true, subtree: true });

      return () => {
        observer.disconnect();
        for (const motion of scenes.values()) motion.revert();
        hero.revert();
        document.documentElement.classList.remove("scroll-motion");
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });
    return () => media.revert();
  }, [pathname]);

  return null;
}
