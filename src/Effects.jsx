import React, { useEffect, useRef } from "react";
import { useI18n } from "./i18n";

export function Effects({ path }) {
  const cursor = useRef();
  const { lang } = useI18n();

  useEffect(() => {
    const stage = document.getElementById("h-stage");
    const isHorizontal = Boolean(stage && stage.classList.contains("h-stage"));
    const root = document.querySelector("main") || document.body;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches || !root) return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("inked");
            io.unobserve(e.target);
          }
        });
      },
      isHorizontal
        ? { root: stage, rootMargin: "0px 6% 0px 6%" }
        : { rootMargin: "0px 0px 4% 0px" },
    );

    root
      .querySelectorAll("h2,.sprig,.script,.engraving,.goodnight,.ed-h2,.hb-display")
      .forEach((el) => io.observe(el));

    // Also drive graceful clip-path reveals for photos outside the initial viewport
    const photoObs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("seen");
            photoObs.unobserve(e.target);
          }
        }
      },
      isHorizontal
        ? { root: stage, rootMargin: "0px 160px 0px 160px" }
        : { rootMargin: "120px" },
    );

    root.querySelectorAll(".photo").forEach((el) => {
      if (el.classList.contains("seen")) return;
      const rect = el.getBoundingClientRect();
      const offscreen = isHorizontal
        ? rect.left > innerWidth
        : rect.top > innerHeight;
      if (offscreen) {
        el.classList.add("reveal");
        photoObs.observe(el);
      }
    });

    let last = null;
    const guide = cursor.current;
    const labels =
      lang === "ar"
        ? { pan: "تحريك", open: "فتح", look: "معاينة" }
        : { pan: "Pan", open: "Open", look: "Look" };

    const follow = (e) => {
      if (e.pointerType !== "mouse" || media.matches || !guide) return;
      const target = e.target.closest(
        ".action,.reserve,.gallery button,.roomshow .openpic,.details button,.viewport.zoomed,.trio a,.tile,.hb-card-media,.hb-sf-room-img",
      );
      if (target !== last) {
        if (last) {
          last.style.removeProperty("--dx");
          last.style.removeProperty("--dy");
        }
        guide.hidden = true;
        last = target;
      }
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (target.matches(".action,.reserve")) {
        target.style.setProperty(
          "--dx",
          (e.clientX - rect.left - rect.width / 2) * 0.045 + "px",
        );
        target.style.setProperty(
          "--dy",
          (e.clientY - rect.top - rect.height / 2) * 0.15 + "px",
        );
      } else {
        guide.hidden = false;
        guide.innerText = target.matches(".viewport")
          ? labels.pan
          : target.matches("a")
            ? labels.open
            : labels.look;
        guide.style.transform =
          "translate3d(" +
          (e.clientX - 33) +
          "px," +
          (e.clientY - 33) +
          "px,0)";
      }
    };

    const hide = () => {
      if (guide) guide.hidden = true;
    };
    const scroller = isHorizontal ? stage : window;

    document.addEventListener("pointermove", follow);
    document.addEventListener("pointerleave", hide);
    document.addEventListener("click", hide);
    scroller?.addEventListener("scroll", hide, { passive: true });

    return () => {
      io.disconnect();
      photoObs.disconnect();
      document.removeEventListener("pointermove", follow);
      document.removeEventListener("pointerleave", hide);
      document.removeEventListener("click", hide);
      scroller?.removeEventListener("scroll", hide);
      if (last) {
        last.style.removeProperty("--dx");
        last.style.removeProperty("--dy");
      }
      hide();
    };
  }, [path, lang]);

  return <span aria-hidden="true" ref={cursor} hidden className="cursor" />;
}
