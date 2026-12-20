"use client";

import {useRef,useState,type FormEvent} from "react";
import {attribution,track} from "@/lib/marketing";
import styles from "./detail.module.css";

export default function Brochure({slug,title,label,trigger,submitLabel,ready}:{ready:boolean;slug:string;title:string;label:string;trigger:string;submitLabel:string}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [pending,setPending]=useState(false);
  const [result,setResult]=useState("");
  const [error,setError]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(pending) return;
    const form=event.currentTarget;
    const fields=new FormData(form);
    setPending(true);
    setError("");
    try {
      const response=await fetch("/api/estate-brochure/"+slug,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...Object.fromEntries(fields),attribution:attribution()}),
      });
      if(response.status===429) return setError("Please wait a minute before requesting another copy.");
      const receipt = await response.json();
      if(!response.ok || (!receipt.sent && !receipt.followUp)) throw new Error();
      form.reset();
      setResult(receipt.sent ? "Your brochure is on its way. Check your inbox and spam folder." : "Your request has been saved for follow-up. No PDF has been sent yet.");
      track("brochure_request",{estate:slug});
    } catch {
      setError("We couldn’t confirm your request. Please try again later.");
    } finally { setPending(false); }
  }
  return <>
    <button type="button" className={styles.getBrochure} aria-haspopup="dialog"
      onClick={()=>{if(!pending){setResult("");setError("");}dialog.current?.showModal();}}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>
      {trigger}
    </button>
    <dialog className={styles.brochure} ref={dialog} aria-labelledby="brochure-title">
      <button className={styles.dismiss} type="button" aria-label="Close" onClick={()=>dialog.current?.close()}>×</button>
      <small>{label}</small>
      <h2 id="brochure-title">{title}</h2>
      {result ? <p role="status">{result}</p> :
        <form onSubmit={submit}>
          {!ready && <p>Leave your details for our team to follow up when the brochure is available.</p>}
          <label>Name<input required name="name" autoComplete="name" maxLength={120} pattern=".*\S.*"/></label>
          <label>Email address<input required type="email" name="email" autoComplete="email" maxLength={254}/></label>
          <input hidden name="website" autoComplete="off" tabIndex={-1}/>
          <button type="submit" disabled={pending}>{pending?"Sending…":ready?submitLabel:"Request brochure"}</button>
          {error && <p role="alert">{error}</p>}
        </form>}
    </dialog>
  </>;
}
