"use client";

import Arrow from "@/app/arrow";
import { useState, type FormEvent } from "react";
import {track} from "@/lib/marketing";
import { requestNewsletter } from "./newsletter-action";
import styles from "./homepage.module.css";

export default function Newsletter({ button, notice }: { button: string; notice: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    const failure = "We couldn’t reach the newsletter service. Please try again in a moment.";
    try {
      const result = await requestNewsletter(data);
      if (result === "accepted") {
        track("newsletter_request");
        form.reset();
        setMessage("Check your inbox to confirm your subscription. If you already subscribe, you’re all set.");
      } else {
        setMessage(result === "invalid" ? "Please check your name and email address." :
          result === "mail" ? "We couldn’t send the confirmation email. Please try again later." :
          result === "unavailable" ? "Newsletter sign-up is temporarily unavailable. Please try again later." : failure);
      }
    } catch {
      setMessage(failure);
    } finally {
      setPending(false);
    }
  }
  return <form className={styles.newsletter} method="post" onSubmit={submit} onChange={() => setMessage("")}>
    <fieldset disabled={pending} aria-label="Newsletter sign-up">
      <input name="website" hidden tabIndex={-1} autoComplete="off" />
      <input name="name" autoComplete="name" aria-label="Name" placeholder="Name" required maxLength={120} />
      <input type="email" name="email" autoComplete="email" aria-label="Email address" placeholder="Email address" required maxLength={254} />
      <button type="submit">{pending ? "Sending…" : <>{button} <Arrow/></>}</button>
    </fieldset>
    <small role="status">{message || notice}</small>
  </form>;
}
