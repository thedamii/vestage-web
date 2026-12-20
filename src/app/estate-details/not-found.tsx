import Link from "next/link";
export default function EstateNotFound() {
  return <main id="main-content" tabIndex={-1} style={{ margin: "auto", padding: "5rem 2rem", textAlign: "center" }}>
    <h1>Estate not found</h1>
    <p><Link href="/estates" style={{ textDecoration: "underline" }}>Browse the estate portfolio</Link></p>
  </main>;
}
