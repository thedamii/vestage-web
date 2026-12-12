"use client";

import { useState } from "react";
import type { EstateMedia } from "@/lib/estate-catalog";
import MediaGrid from "./media-grid";
import s from "./everstead.module.css";

export default function EversteadLibrary({ collections }: { collections: { label: string; images: EstateMedia[]; download?: boolean }[] }) {
  const [selected, setSelected] = useState(0);
  const collection = collections[selected];
  return <>
    <div className={s.switcher} role="group" aria-label="Media collection">
      {collections.map(({ label, images }, i) => <button key={label} type="button" aria-pressed={selected === i}
        onClick={() => setSelected(i)}>{label} <small>{images.length}</small></button>)}
    </div>
    <div key={selected} className={s.thumbs} data-doc={selected >= 2}>
      <MediaGrid images={collection.images} label={collection.label} captions={selected === 0} download={collection.download} />
    </div>
  </>;
}
