"use client";

import Arrow from "@/app/arrow";
import { useRef, useState } from "react";
import type { EstateMedia } from "@/lib/estate-catalog";
import EstateImage from "../estate-image";
import styles from "./detail.module.css";

export default function MediaGrid({ images, label, labels, captions = false, download = false, sizes = "(max-width: 640px) 86vw, (max-width: 900px) 45vw, 25vw" }: {
  labels?: {download:string;full:string}; images: EstateMedia[]; label: string; captions?: boolean; download?: boolean; sizes?: string;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = images[index ?? 0];
  function step(by: number) {
    setIndex(previous => ((previous ?? 0) + by + images.length) % images.length);
  }
  return <>
    <div className={styles.mediaGrid}>
      {images.map((image, i) => <button key={i} type="button" onClick={() => { setIndex(i); dialog.current?.showModal(); }}
        aria-label={`Enlarge ${image.alt || label + " " + (i + 1)}`}>
        <span className={styles.mediaFrame}><EstateImage loading="eager" image={image} sizes={sizes} />
          <span className={styles.expand} aria-hidden="true">⤢</span>
        </span>
        {captions && <span className={styles.caption}>{image.alt || label + " " + (i + 1)}</span>}
      </button>)}
    </div>
    <dialog ref={dialog} className={styles.viewer} aria-label={label} onClose={() => setIndex(null)}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      onKeyDown={event => {
        if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
        if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
      }}>
      <div className={styles.viewerPanel}>
        <div className={styles.viewerBar}><span aria-live="polite">{(index ?? 0) + 1} / {images.length}</span>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close image viewer">×</button></div>
        {/* The viewer opens the original resolution supplied by the client. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {index !== null && <img src={current.url} alt={current.alt} />}
        <div className={styles.viewerBar}>
          <span>{current.alt || label}</span>
          <a href={current.url} target="_blank" rel="noreferrer" download={download || undefined}>{download ? labels?.download || "Download" : labels?.full || "Full size"} <Arrow diagonal/></a>
          {images.length > 1 && <><button type="button" onClick={() => step(-1)} aria-label="Previous image">←</button>
            <button type="button" onClick={() => step(1)} aria-label="Next image"><Arrow/></button></>}
        </div>
      </div>
    </dialog>
  </>;
}
