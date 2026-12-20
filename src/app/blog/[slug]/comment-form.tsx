"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { publishComment } from "./comment-action";
import s from "./article.module.css";

export default function CommentForm({postId}: {postId:number}) {
  const router = useRouter();
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  return <form className={s.form} onSubmit={async event => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    try {
      const saved = await publishComment(postId,new FormData(form));
      if (!saved) {
        setNotice("We couldn’t confirm your comment. Check your details or try again later.");
        return;
      }
      form.reset();
      setNotice("Thank you. Your comment may need approval before it appears.");
      router.refresh();
    } catch {
      setNotice("Connection interrupted. Please try again.");
    } finally {
      setBusy(false);
    }
  }}>
    <label>Name<input name="author" autoComplete="name" required maxLength={100}/></label>
    <label>Email (kept private)<input name="email" type="email" autoComplete="email" required maxLength={100}/></label>
    <label>Comment<textarea name="comment" required maxLength={3000} rows={4}/></label>
    <button disabled={busy}>{busy ? "Submitting…" : "Post comment"}</button>
    <p role="status">{notice}</p>
  </form>;
}
