"use client";

import Arrow from "@/app/arrow";
import { useEffect, useRef, useState } from "react";
import type { getHomepage } from "@/lib/homepage";
import EstateImage from "./estate-image";
import s from "./homepage.module.css";

type Slides = Awaited<ReturnType<typeof getHomepage>>["highlights"];

export function ServiceCarousel({ slides }: { slides: Slides }) {
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const start = useRef<number | null>(null);
  const move = (step: number) => setActive(i => (i + step + slides.length) % slides.length);

  useEffect(() => {
    if (hover || focused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setActive((active + 1) % slides.length), 5500);
    return () => clearTimeout(timer);
  }, [active, focused, hover, slides.length]);

  return <section id="collection" className={s.highlights} aria-label="Featured services" aria-roledescription="carousel"
    onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
    onFocus={() => setFocused(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
    onTouchStart={e => { start.current = e.touches[0].clientX; }}
    onTouchEnd={e => {
      const delta = (start.current ?? 0) - e.changedTouches[0].clientX;
      if (start.current !== null && Math.abs(delta) > 55) move(Math.sign(delta));
      start.current = null;
    }}>
    <div className={s.stage}>
      {slides.map((slide, i) => (
        <article key={i} inert={active !== i} data-active={active === i}>
          <EstateImage image={slide.image} sizes="(max-width:1280px) 100vw, 1232px" />
          <div>
            <h2>{slide.title}</h2>
            <p>{slide.summary}</p>
            <a href={slide.href}>{slide.label} <Arrow/></a>
            {slide.image.placeholder && <small>Illustrative image</small>}
          </div>
        </article>
      ))}
      <div className={s.slideNav}>
        <span>0{active + 1} / 0{slides.length}</span>
        <button type="button" onClick={() => move(-1)} aria-label="Previous service">←</button>
        <button type="button" onClick={() => move(1)} aria-label="Next service"><Arrow/></button>
      </div>
    </div>
  </section>;
}

export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const parts = value.match(/^([^\d]*)(\d[\d,]*)(\.\d+)?([^\d]*)$/);
    if (!el || !parts || !window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = Number(parts[2].replaceAll(",", "") + (parts[3] || ""));
    const precision = Math.min(6, (parts[3] || ".").length - 1);
    const format = new Intl.NumberFormat("en", { useGrouping: parts[2].includes(","), minimumFractionDigits: precision, maximumFractionDigits: precision });
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      function tick(now: number) {
        const progress = Math.min(1, Math.max(0, (now - start) / 1300));
        const count = Math.trunc(target * (1 - (1 - progress) ** 2) * 10 ** precision) / 10 ** precision;
        if (el) el.textContent = progress === 1 ? value : parts![1] + format.format(count) + parts![4];
        if (progress < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.25 });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); el.textContent = value; };
  }, [value]);
  return <span ref={ref}>{value}</span>;
}
