import { randomUUID } from "node:crypto";
import Link from "next/link";
import BrandLogo from "@/app/brand-logo";
import EstateImage from "@/app/estate-image";
import { getSiteBrand } from "@/lib/homepage";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCampaignHero } from "@/lib/campaigns";
import Enquiry from "./enquiry";
import s from "./campaign.module.css";

type Props = {params: Promise<{slug:string}>};

async function Campaign({params}: Props) {
  const {slug} = await params;
  const [page, brand] = await Promise.all([getCampaignHero(slug), getSiteBrand()]);
  if (!page) notFound();
  return <main className={s.page}>
    <header className={s.hero}>
      <EstateImage image={{url:page.image || "/homepage/vestage-courtyard-at-dusk.webp", alt:page.alt}} sizes="100vw" eager/>
      <div className={s.inner}>
        <Link href="/" aria-label={brand.wordmark + " home"}><BrandLogo src={brand.heroLogo} className={s.logo}/></Link>
        <div className={s.pitch}><small>{page.estateName}</small><h1>{page.headline}</h1>
          {page.summary && <p>{page.summary}</p>}<a href="#enquiry">{page.formHeading} ↓</a></div>
      </div>
      {!page.image && <span className={s.caption}>Architectural concept</span>}
    </header>
    <section id="enquiry" className={s.section}><div><small>{page.estateName}</small><h2>{page.formHeading}</h2><p>{page.formCopy}</p>
      {page.highlights.length > 0 && <ul>{page.highlights.map((line,i)=><li key={i}>{line}</li>)}</ul>}
      <Link href={page.estateHref}>Explore estate details ↗</Link></div>
      <Enquiry requestId={randomUUID()} key={slug} slug={slug} button={page.button}/>
    </section>
  </main>;
}
export default function CampaignPage({params}:Props) {
  return <Suspense fallback={<p>Loading campaign…</p>}><Campaign params={params}/></Suspense>;
}
