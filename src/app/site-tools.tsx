"use client";
import {useEffect,useState,useSyncExternalStore} from "react";
import {usePathname} from "next/navigation";
import {attribution,track} from "@/lib/marketing";

type Config=Record<string,string>;
type Tracker=Window & {dataLayer?:unknown[]; fbq?:((...args:unknown[])=>void)&{queue?:unknown[][];callMethod?:(...args:unknown[])=>void;loaded?:boolean;version?:string}};
const onScroll=(update:()=>void)=>{
  window.addEventListener("scroll",update,{passive:true});
  return ()=>window.removeEventListener("scroll",update);
};
function loadScript(id:string,src:string){
  if(document.getElementById(id)) return false;
  const script=document.createElement("script");
  script.async=true; script.id=id; script.src=src;
  document.head.append(script);
  return true;
}
function connect(config:Config){
  const w=window as Tracker;
  const layer=w.dataLayer??=[];
  // gtag requires an arguments object, whereas GTM reads named event records.
  function google(...args:unknown[]){
    // The Google loader distinguishes gtag commands from array events by their arguments prototype.
    void args;
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments);
  }
  const gtm=/^GTM-[A-Z0-9]+$/.test(config.gtm);
  const ga=/^G-[A-Z0-9]+$/.test(config.ga4)?config.ga4:"";
  const ads=/^AW-\d+$/.test(config.ads)?config.ads:"";
  if(gtm){
    if(!document.getElementById("vestage-gtm")){
      layer.push({"gtm.start":Date.now(),event:"gtm.js"});
      loadScript("vestage-gtm","https://www.googletagmanager.com/gtm.js?id="+config.gtm);
    }
  }else if((ga||ads) && loadScript("vestage-google","https://www.googletagmanager.com/gtag/js?id="+(ga||ads))){
    google("js",new Date());
    for(const id of [ga,ads]) if(id) google("config",id,{send_page_view:false});
  }
  if(/^\d{5,25}$/.test(config.pixel)&&!w.fbq){
    const queue:unknown[][]=[];
    const pixel:NonNullable<Tracker["fbq"]>=(...args)=>pixel.callMethod?pixel.callMethod(...args):queue.push(args);
    pixel.queue=queue;pixel.loaded=true;pixel.version="2.0";w.fbq=pixel;
    loadScript("vestage-meta","https://connect.facebook.net/en_US/fbevents.js");
    pixel("init",config.pixel);
  }
  return (input:Event)=>{
    const {event,...params}=(input as CustomEvent).detail;
    if(gtm) layer.push({event,...params});
    else {
      if(ga) google("event",event,params);
      if(ads && event==="generate_lead" && /^[\w-]+$/.test(config.ads_label))
        google("event","conversion",{send_to:ads+"/"+config.ads_label});
    }
    if(config.pixel && w.fbq){
      if(event==="page_view") w.fbq("track","PageView");
      else if(event==="generate_lead") w.fbq("track","Lead",params);
      else w.fbq("trackCustom",event,params);
    }
  };
}
export default function SiteTools({config}:{config:Config}){
  const path=usePathname();
  const top=useSyncExternalStore(onScroll,()=>scrollY>450,()=>false);
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    const consent=()=>setEnabled(localStorage.getItem("vestage-measurement")==="yes");
    try{consent();}catch{/* storage disabled */}
    window.addEventListener("vestage-consent",consent);
    return ()=>window.removeEventListener("vestage-consent",consent);
  },[]);
  useEffect(()=>{
    attribution();
    if(!enabled) return;
    const receive=connect(config);
    window.addEventListener("vestage-event",receive);
    track("page_view",{page_path:path});
    if(path.startsWith("/estates/")) track("view_estate",{estate:path.slice(9)});
    function click(e:MouseEvent){
      const link=e.target instanceof Element?e.target.closest("a"):null;
      if(!link) return;
      if(link.protocol==="tel:") track("phone_click");
      if(link.hasAttribute("data-whatsapp")) track("whatsapp_click");
      if(link.pathname.startsWith("/estates/")) track("select_estate",{estate:link.pathname.slice(9)});
    }
    document.addEventListener("click",click);
    return ()=>{window.removeEventListener("vestage-event",receive);document.removeEventListener("click",click);};
  },[config,enabled,path]);
  const configured=(config.whatsapp||"").replace(/^https:\/\/wa.me\//,"").split("?")[0].replace(/[ +()-]/g,"");
  const number=/^[1-9]\d{6,14}$/.test(configured) ? configured : "2349035278508";
  const label="Message Vestage on WhatsApp";
  return <div className="siteTools">
    <a data-whatsapp="" title={label} href={"https://wa.me/"+number} target="_blank" rel="noopener noreferrer" aria-label={label}>
      <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 17a10 10 0 1 1 4 4l-6 1.5z"/><path fill="currentColor" stroke="none" d="M8 6.5q-2 1-1.5 3.5 2 6 8 7.5 3 .4 3.4-2.6l-3.6-1.8-1.3 1.5q-2.6-1.1-3.7-3.6l1.4-1.4-1.5-3.1z"/></svg></a>
    {top&&<button type="button" aria-label="Back to top" onClick={()=>{
      document.querySelector<HTMLElement>("[data-site-home]")?.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    }}>↑</button>}
  </div>;
}
export function Measurement(){
  const [open,setOpen]=useState(false);
  function choose(value:string){
    try{localStorage.setItem("vestage-measurement",value);}catch{return;}
    setOpen(false);
    if(value==="no") location.reload();
    else window.dispatchEvent(new Event("vestage-consent"));
  }
  return <div className="measurement"><button aria-expanded={open} onClick={()=>setOpen(!open)}>Analytics preferences</button>
    {open&&<div>Allow optional traffic and advertising measurement? <button onClick={()=>choose("yes")}>Allow</button> <button onClick={()=>choose("no")}>Decline</button></div>}</div>;
}
