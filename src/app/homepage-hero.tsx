"use client";

import Arrow from "@/app/arrow";
import { useEffect, useState } from "react";
import type { getHomepage } from "@/lib/homepage";
import EstateImage from "./estate-image";
import s from "./homepage-hero.module.css";

type Hero = Awaited<ReturnType<typeof getHomepage>>["hero"];

export default function HomepageHero({hero}: {hero: Hero}) {
  const [active, setActive] = useState(0);
  const [focused,setFocused]=useState(false);
  const count = hero.slides.length;
  useEffect(() => {
    if(focused||matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setActive(i => (i + 1) % count), hero.interval);
    return () => clearTimeout(timer);
  }, [active, count, hero.interval,focused]);
  function step(offset:number) {
    setActive(i => (i + offset + count) % count);
  }
  const slide = hero.slides[active];
  return <section onFocus={e=>setFocused(e.target.matches(":focus-visible"))} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}} className={s.hero} aria-roledescription="carousel" aria-label="Featured estates">
    {hero.slides.map((item,i) => <div className={s.slidePicture} data-active={active === i} aria-hidden="true" key={i}>
      <EstateImage image={item.image} eager={i === 0} loading="eager" sizes="100vw" />
    </div>)}
    <div className={s.heroInner}>
      <div className={s.slideCopy} key={active}>
        <p className={s.welcome} data-first={active === 0}><span aria-hidden="true" className={s.dash}>—</span><span>{hero.welcome}</span> {hero.brand}</p>
        <h1>{slide.headline}</h1><p className={s.summary}>{slide.summary}</p>
      <div className={s.slideActions}>{[hero.primary,hero.secondary].map((link,i) => link && <a key={i} className={s.heroButton} href={link.href}>{link.label}{i === 0 && <span aria-hidden="true"> <Arrow/></span>}</a>)}</div>
      </div>
    </div>
    <div className={s.slideControls}><div className={s.buttons}>
      <button aria-label="Previous slide" onClick={() => step(-1)}>‹</button>
      <button aria-label="Next slide" onClick={() => step(1)}>›</button>
      </div>
      <div className={s.position} aria-label={`Slide ${active + 1} of ${count}`}>
        {String(active + 1).padStart(2,"0")}<span className={s.track}><i style={{width:`${100 * (active + 1) / count}%`}} /></span><span>{String(count).padStart(2,"0")}</span>
      </div>
    </div>
  </section>;
}
