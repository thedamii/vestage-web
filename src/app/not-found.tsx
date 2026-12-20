import Arrow from "@/app/arrow";
import Link from "next/link";
export default function Missing(){
  return <main id="main-content" tabIndex={-1} className="missingPage"><small>VESTAGE LIMITED / 404</small><h1>We couldn’t find that page.</h1>
    <p>The link may have changed or the estate may no longer be listed.</p>
    <Link href="/estates">Browse estates <Arrow/></Link><Link href="/">Back to home</Link></main>;
}
