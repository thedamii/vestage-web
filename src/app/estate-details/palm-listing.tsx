import Arrow from "@/app/arrow";
import Link from "next/link";
import type { getEstateDetail } from "@/lib/homepage";
import { sharedHref } from "@/lib/shared-href";
import EstateImage from "../estate-image";
import MediaGrid from "./media-grid";
import s from "./palm.module.css";

type Detail = NonNullable<Awaited<ReturnType<typeof getEstateDetail>>>;
export default function PalmListing({ estate }: { estate: Detail }) {
  const {card, action} = estate;
  const facts = [["Homes",card.type],["Availability",card.status],["Location",card.location],["Site area",card.area],["Title",card.tenure],["Starting price",estate.price],["Payment terms",estate.payment],["Deposit",estate.deposit]];
  const collections = [
    {title:estate.headings.gallery, images:estate.gallery},
    {title:estate.headings.prototypes, images:estate.prototypes},
    {title:estate.headings.plan, images:estate.plan ? [estate.plan] : []},
    {title:estate.headings.banners, images:estate.banners, download:true},
  ];
  return <main id="main-content" tabIndex={-1} className={s.palm}>
    <header className={s.mast}>
      <Link href="/estates">← Estates</Link>
      <h1>{card.title}</h1>
      <p>{[card.type, card.concept && "Illustrative listing"].filter(Boolean).join("  /  ")}</p>
    </header>
    <figure className={s.hero}><EstateImage image={estate.heroImage} sizes="(max-width: 1000px) 94vw, 980px" eager /></figure>
    <div className={s.column}>
      {(estate.paragraphs.length>0||estate.features.length>0||card.concept)&&<section><h2>{card.concept ? "A garden at the centre" : estate.headings.about}</h2>
        {estate.paragraphs.map((p,i)=><p key={i}>{p}</p>)}
        {card.concept && <p>The walk home follows the edge of the garden. A sheltered passage opens onto a small court, where the kitchen and living room share a view of the planting. By evening, the threshold becomes a place to sit.</p>}
        {estate.features.length > 0 && <ul>{estate.features.map(f=><li key={f}>{f}</li>)}</ul>}
      </section>}
      {collections.filter(c=>c.images.length).map(c=><section key={c.title} className={s.plates}>
        <h2>{c.title}</h2><MediaGrid images={c.images} label={c.title} captions download={c.download} sizes="(max-width: 800px) 88vw, 720px" />
      </section>)}
      <section><h2>Estate particulars</h2><dl>{facts.filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd data-stock={label === "Availability" || label === "Status" ? card.availability : undefined}>{value}</dd></div>)}</dl>
        {estate.note && <p>{estate.note}</p>}{estate.sizes.length > 0 && <ul>{estate.sizes.map(row=><li key={row}>{row.replace("|"," · ")}</li>)}</ul>}
        {estate.tour && <p><a href={estate.tour}>Watch the estate tour <Arrow diagonal/></a></p>}
        {estate.coordinates && <p><a href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(estate.coordinates)}>Open map <Arrow diagonal/></a></p>}
        {action && <a className={s.cta} href={sharedHref(action.href,true)}>{action.label} <Arrow diagonal/></a>}
      </section>
    </div>
  </main>;
}
