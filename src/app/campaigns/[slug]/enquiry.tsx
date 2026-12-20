"use client";

import {attribution,track} from "@/lib/marketing";
import {useRef, useState } from "react";
import { submitEnquiry } from "./actions";
import s from "./campaign.module.css";

export default function Enquiry({slug, button, labels}: {slug:string; button:string; labels:Record<string,string>}) {
  const id=useRef("");
  const [result, setResult] = useState<{ok:boolean; message:string}>();
  const [busy, setBusy] = useState(false);
  if (result?.ok) return <p role="status" className={s.receipt}>{labels.success||result.message}</p>;
  return <form className={s.form} onSubmit={async event => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    id.current ||= crypto.randomUUID();
    data.set("requestId",id.current);
    data.set("attribution",JSON.stringify(attribution()));
    setBusy(true);
    try {
      const response=await submitEnquiry(slug,data);
      setResult(response);
      if(response.ok){
        track("generate_lead",{campaign:slug,kind:"campaign"});
        track("campaign_conversion",{campaign:slug});
      }
    }
    catch { setResult({ok:false, message:"Connection interrupted. Please try again."}); }
    finally { setBusy(false); }
  }}>
    <label>{labels.name||"Full name"}<input required name="name" autoComplete="name" maxLength={120}/></label>
    <label>{labels.email||"Email address"}<input required type="email" name="email" autoComplete="email" maxLength={254}/></label>
    <label>{labels.phone||"Phone number (optional)"}<input type="tel" name="phone" autoComplete="tel" maxLength={40}/></label>
    <label>{labels.message||"What would you like to know? (optional)"}<textarea name="message" rows={3} maxLength={2000}/></label>
    <label hidden>Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
    <p>{labels.notice||"Vestage will use these details to respond to your estate enquiry."}</p>
    <button disabled={busy}>{busy ? "Sending…" : button}</button>
    {result && <p role="alert">{result.message} <a href="/contact">Contact Vestage</a></p>}
  </form>;
}
