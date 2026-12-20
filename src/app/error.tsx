"use client";
import Link from "next/link";
export default function Unavailable({retry}:{retry:()=>void}){
  return <main id="main-content" tabIndex={-1} className="missingPage"><small>VESTAGE LIMITED</small>
    <h1>We couldn’t load this page.</h1><p>Please try again in a moment.</p>
    <button onClick={retry}>Try again ↻</button><Link href="/">Back to home</Link>
  </main>;
}
