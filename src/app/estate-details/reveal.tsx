"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import styles from "./detail.module.css";

export default function Reveal({children}:{children:ReactNode}) {
  const ref=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const el=ref.current;
    if(!el) return;
    function check(){
      el?.toggleAttribute("data-waiting", window.scrollY < 20);
    }
    check();
    window.addEventListener("scroll",check,{passive:true});
    return ()=>window.removeEventListener("scroll",check);
  },[]);
  return <div ref={ref} className={styles.content}>{children}</div>;
}
