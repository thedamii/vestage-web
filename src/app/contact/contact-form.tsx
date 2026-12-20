"use client";

import Arrow from "@/app/arrow";
import { sendContact } from "./actions";
import {attribution,track} from "@/lib/marketing";
import { useEffect,useRef, useState, type FormEvent } from "react";
import s from "./contact.module.css";

export default function ContactForm({ estates, email }: { estates: {id:string;title:string}[]; email: string }) {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const requestId = useRef("");
  const formRef=useRef<HTMLFormElement>(null);
  useEffect(()=>{
    const apply=()=>{
      if(!formRef.current)return;
      const query=new URLSearchParams(location.search);
      const card=estates.find(e=>e.id===query.get("estate"));
      const select=formRef.current.querySelector<HTMLSelectElement>("[name=estate]");
      if(select&&card) select.value=card.title;
      const type=formRef.current.querySelector<HTMLSelectElement>("[name=kind]");
      if(type && query.get("type")==="inspection") type.value="Site inspection";
    };
    apply();formRef.current?.setAttribute("data-ready","true");window.addEventListener("popstate",apply);
    return ()=>window.removeEventListener("popstate",apply);
  },[estates]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    setPending(true);
    setStatus("");
    try {
      requestId.current ||= crypto.randomUUID();
      const data=new FormData(form);
      data.set("attribution",JSON.stringify(attribution()));
      const error = await sendContact(data, requestId.current);
      if (error) return setStatus(error);
      requestId.current = "";
      const kind=String(data.get("kind"));
      const estate=estates.find(e=>e.title===data.get("estate"))?.id||"general";
      track("generate_lead",{kind,estate});
      if(kind==="Site inspection") track("book_inspection",{estate});
      form.reset();
      setStatus("Thank you. Vestage has received your enquiry.");
    } catch {
      setStatus("We couldn’t confirm delivery. Please try again.");
    } finally {
      setPending(false);
    }
  }
  return <form ref={formRef} className={s.form} onSubmit={submit} onChange={() => { requestId.current = ""; setStatus(""); }}>
    <input name="website" hidden tabIndex={-1} autoComplete="off" />
    <fieldset disabled={pending} style={{display:"contents"}}>
    <div className={s.names}><label>First name<input name="first" autoComplete="given-name" placeholder="First name" required /></label>
      <label>Last name<input name="last" autoComplete="family-name" placeholder="Last name" required /></label></div>
    <label>Email address<input type="email" name="email" autoComplete="email" placeholder="you@example.com" required /></label>
    <label>Phone number<input type="tel" name="phone" autoComplete="tel" placeholder="+234" required /></label>
    <label>Enquiry type<select name="kind" required><option>Property enquiry</option><option>Site inspection</option><option>Payment options</option><option>General enquiry</option></select></label>
    <label>Estate of interest<select name="estate" defaultValue="" required><option value="" disabled>Select an estate…</option>
      {estates.map(estate => <option key={estate.id}>{estate.title}</option>)}<option>General enquiry</option></select></label>
    <label>Message (include preferred inspection date and time if applicable)<textarea name="message" rows={3} maxLength={2000} placeholder="How can we help?" /></label>
    <button className={s.primary} disabled={pending}>{pending ? "Sending…" : <>Send enquiry <Arrow diagonal/></>}</button>
    </fieldset>
    <p role="status">{status}</p>
    {status && email && <a href={"mailto:" + email}>{email}</a>}
  </form>;
}
