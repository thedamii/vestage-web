"use client";
import Arrow from "@/app/arrow";
import EstateImage from "@/app/estate-image";


import { useEffect, useRef } from "react";
import type { getHomepage } from "@/lib/homepage";
import styles from "./homepage-about.module.css";

type AboutContent = Awaited<ReturnType<typeof getHomepage>>["aboutFeature"];

export default function HomepageAbout({ content }: { content: AboutContent }) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        section.dataset.entered = "true";
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} id="about-us" className={styles.feature} aria-labelledby="about-feature-heading">
      {content.display === "feature" && <span id="about" className={styles.aboutAnchor} aria-hidden="true" />}
      <div className={styles.inner}>
        <figure className={styles.portrait}>
          <div className={styles.aperture}>
            {/* The photograph can come from the WordPress Media Library. */}
            <EstateImage image={content.image} sizes="(max-width:720px) 95vw, 45vw" />
          </div>
          {content.image.placeholder && <figcaption>Architectural concept</figcaption>}
        </figure>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>{content.eyebrow}</p>
          <h2 id="about-feature-heading">{content.title}{content.accent && <> <em>{content.accent}</em></>}</h2>
          <p className={styles.summary}>{content.summary}</p>
          {content.button && <a className={styles.link} href={content.button.href}>
            {content.button.label}<span aria-hidden="true"><Arrow diagonal/></span>
          </a>}
        </div>
      </div>
    </section>
  );
}
