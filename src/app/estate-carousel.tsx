"use client";

import Arrow from "@/app/arrow";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import styles from "./homepage-sections.module.css";

export default function EstateCarousel({ heading, link, children }: {
  heading: ReactNode;
  link: ReactNode;
  children: ReactNode;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; left: number } | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const measure = () => {
      const start = rail.scrollLeft < 2;
      const end = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
      setEdges(old => old.start === start && old.end === end ? old : { start, end });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    rail.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      rail.removeEventListener("scroll", measure);
    };
  }, []);

  function move(direction: number) {
    const rail = railRef.current;
    if (!rail) return;
    // Use the measured card positions, including fractional gaps at each breakpoint.
    const origin = rail.getBoundingClientRect().left;
    const stops = Array.from(rail.children, card => rail.scrollLeft + card.getBoundingClientRect().left - origin);
    const target = direction > 0
      ? stops.find(left => left > rail.scrollLeft + 2) ?? rail.scrollWidth
      : stops.reverse().find(left => left < rail.scrollLeft - 2) ?? 0;
    rail.scrollTo({ left: target });
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0 ||
        (event.target instanceof Element && event.target.closest("a, button"))) return;
    const rail = event.currentTarget;
    drag.current = { id: event.pointerId, x: event.clientX, left: rail.scrollLeft };
    rail.setPointerCapture(event.pointerId);
  }

  function dragCard(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const rail = event.currentTarget;
    const distance = start.x - event.clientX;
    if (!rail.dataset.dragging && Math.abs(distance) < 4) return;
    rail.dataset.dragging = "true";
    rail.scrollLeft = start.left + distance;
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <>
      <div className={styles.headingRow}>
        {heading}
        <div className={styles.controls}>
          {link}
          <button type="button" aria-label="Previous estate" aria-controls="estate-cards" disabled={edges.start} onClick={() => move(-1)}>←</button>
          <button type="button" aria-label="Next estate" aria-controls="estate-cards" disabled={edges.end} onClick={() => move(1)}><Arrow/></button>
        </div>
      </div>
      <div ref={railRef} id="estate-cards" className={styles.estateRail} tabIndex={0} role="region" aria-labelledby="estates-heading"
        onDragStart={event => { if (drag.current) event.preventDefault(); }}
        onPointerDown={startDrag} onPointerMove={dragCard} onPointerUp={finishDrag}
        onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
        onKeyDown={event => {
          if (event.target !== event.currentTarget || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }}>
        {children}
      </div>
    </>
  );
}
