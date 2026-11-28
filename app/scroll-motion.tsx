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
        const heading = document.querySelector("#home-title");
        if (heading) {
          gsap.timeline({ scrollTrigger: { trigger: heading, start: "top 45%", end: "bottom top", scrub: 1 } })
            .fromTo(heading.querySelectorAll(".scroll-word"), { y: 9, opacity: .78, filter: "blur(2px)" }, {
              y: 0, opacity: 1, filter: "blur(0px)", stagger: .06, duration: .55,
            })
            .to(heading.querySelectorAll(".scroll-word"), { y: -12, opacity: .2, filter: "blur(3px)", stagger: .045, duration: .45 });
        }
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
              const index = Number(scene.id.replace("day-", "")) - 1;
              const caption = scene.parentElement?.querySelectorAll(".itinerary-scroll-caption > span")[index];
              if (caption) {
                gsap.timeline({
                  scrollTrigger: { trigger: scene, start: "top 45%", end: "bottom 45%", scrub: 1 },
                }).fromTo(caption, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .18 })
                  .to(caption, { opacity: 1, duration: .64 })
                  .to(caption, { opacity: 0, y: -8, duration: .18 });
              }
              const labels = scene.querySelectorAll(".itinerary-day-copy h4, .itinerary-day-copy dt");
              gsap.fromTo(labels, { y: 12, opacity: .55, filter: "blur(4px)" }, {
                y: 0, opacity: 1, filter: "blur(0px)", stagger: .07,
                scrollTrigger: { trigger: scene, start: "top 90%", end: "top 42%", scrub: 1 },
              });
              const content = [...scene.children];
              gsap.fromTo(content, { opacity: .3, y: 18 }, {
                opacity: 1, y: 0, ease: "none",
                scrollTrigger: { trigger: scene, start: "top bottom", end: "top 72%", scrub: 1 },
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
