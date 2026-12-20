"use client";

import { useState, type ReactNode } from "react";
import styles from "./detail.module.css";

export default function MediaSwitcher({items}:{items:{label:string;content:ReactNode}[]}) {
  const [index,setIndex]=useState(0);
  const selected=items[index] ? index : 0;
  return <section className={styles.section}>
    <div className={styles.switcher} role="group" aria-label="Estate media">
      {items.map(({label},i)=><button key={i} type="button" aria-pressed={selected===i}
        onClick={()=>setIndex(i)}>{label}</button>)}
    </div>
    {items.map((item,i)=><div key={i} hidden={i!==selected}>{item.content}</div>)}
  </section>;
}
