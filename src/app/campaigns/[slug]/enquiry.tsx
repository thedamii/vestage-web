"use client";

import { useState } from "react";
import { submitEnquiry } from "./actions";
import s from "./campaign.module.css";

export default function Enquiry({slug, button, requestId}: {slug:string; button:string; requestId:string}) {
  const [result, setResult] = useState<{ok:boolean; message:string}>();
  const [busy, setBusy] = useState(false);
  if (result?.ok) return <p role="status" className={s.receipt}>{result.message}</p>;
  return <form className={s.form} onSubmit={async event => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    data.set("requestId", requestId);
    setBusy(true);
    try { setResult(await submitEnquiry(slug, data)); }
    catch { setResult({ok:false, message:"Connection interrupted. Please try again."}); }
    finally { setBusy(false); }
  }}>
    <label>Full name<input required name="name" autoComplete="name" maxLength={120}/></label>
    <label>Email address<input required type="email" name="email" autoComplete="email" maxLength={254}/></label>
    <label>Phone number (optional)<input type="tel" name="phone" autoComplete="tel" maxLength={40}/></label>
    <label>What would you like to know? (optional)<textarea name="message" rows={3} maxLength={2000}/></label>
    <label hidden>Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
    <p>Vestage will use these details to respond to your estate enquiry.</p>
    <button disabled={busy}>{busy ? "Sending…" : button}</button>
    {result && <p role="alert">{result.message} <a href="/contact">Contact Vestage</a></p>}
  </form>;
}
