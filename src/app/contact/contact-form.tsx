"use client";

import { useState, type FormEvent } from "react";
import s from "./contact.module.css";

export default function ContactForm({ estates, email }: { estates: string[]; email: string }) {
  const [opened, setOpened] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email) return;
    const data = new FormData(event.currentTarget);
    const subject = "Estate enquiry — " + data.get("estate");
    const body = [`From: ${data.get("first")} ${data.get("last")}`, `Email: ${data.get("email")}`,
      `Phone: ${data.get("phone")}`, `Estate: ${data.get("estate")}`, "", data.get("message")].join("\n");
    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  }
  return <form className={s.form} onSubmit={submit}>
    <div className={s.names}><label>First name<input name="first" autoComplete="given-name" placeholder="First name" required /></label>
      <label>Last name<input name="last" autoComplete="family-name" placeholder="Last name" required /></label></div>
    <label>Email address<input type="email" name="email" autoComplete="email" placeholder="you@example.com" required /></label>
    <label>Phone number<input type="tel" name="phone" autoComplete="tel" placeholder="+234" required /></label>
    <label>Estate of interest<select name="estate" defaultValue="" required><option value="" disabled>Select an estate…</option>
      {estates.map((estate,i) => <option key={i}>{estate}</option>)}<option>General enquiry</option></select></label>
    <label>Message (optional)<textarea name="message" rows={3} placeholder="How can we help?" /></label>
    <button className={s.primary} disabled={!email}>Prepare email enquiry ↗</button>
    <p role="status">{!email ? "Email enquiries will open when Vestage adds its contact address." : opened ? "Finish sending your enquiry in your email app." : "Your email app opens with the enquiry ready to send."}</p>
  </form>;
}
