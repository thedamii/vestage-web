"use client";
import { useEffect, useRef, useState } from "react";

export default function ArticleTools({title}:{title:string}){
  const bar=useRef<HTMLProgressElement>(null);
  const [message,setMessage]=useState("");
  const [url,setUrl]=useState("");
  useEffect(()=>{
    const body=document.getElementById("reading-content");
    const measure=()=>{
      if(!bar.current || !body) return;
      const rect=body.getBoundingClientRect();
      bar.current.value=Math.min(1,Math.max(0,(innerHeight-rect.top)/Math.max(rect.height,1)));
    };
    const observer=new ResizeObserver(measure);
    if(body) observer.observe(body);
    measure();
    const timer=requestAnimationFrame(()=>setUrl(encodeURIComponent(location.origin+location.pathname)));
    window.addEventListener("scroll",measure,{passive:true});
    window.addEventListener("resize",measure);
    return ()=>{cancelAnimationFrame(timer);observer.disconnect();window.removeEventListener("scroll",measure);window.removeEventListener("resize",measure);};
  },[]);
  return <><progress ref={bar} className="readProgress" aria-label="Reading progress" max={1}/>
    {url && <nav className="articleShare" aria-label="Share this article">
      <span>Share</span>
      {Object.entries({WhatsApp:"https://wa.me/?text="+encodeURIComponent(title+" ")+url,Facebook:"https://www.facebook.com/sharer/sharer.php?u="+url,LinkedIn:"https://www.linkedin.com/sharing/share-offsite/?url="+url}).map(([label,href])=><a href={href} key={label} target="_blank" rel="noopener noreferrer">{label}</a>)}
      <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(decodeURIComponent(url));setMessage("Copied");}catch{setMessage("Copy the address from your browser.");}}}>Copy link</button>
      <span role="status">{message}</span>
    </nav>}</>;
}
