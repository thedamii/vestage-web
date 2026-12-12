import type { getEstateDetail } from "@/lib/homepage";
import source from "@/lib/everstead-ii.json";
import { sharedHref } from "@/lib/shared-href";
import EstateImage from "../estate-image";
import EversteadLibrary from "./everstead-library";
import s from "./everstead.module.css";

type Detail = NonNullable<Awaited<ReturnType<typeof getEstateDetail>>>;

export default function EversteadListing({ estate }: { estate: Detail }) {
  const { card, action } = estate;
  return <main id="top" className={s.page}><div className={s.wrap}>
    <a className={s.back} href="/estates">← Estate portfolio</a>
    <header className={s.intro}><div><span className={s.status}>{card.status}</span>
      <h1>{card.title}</h1><p>{card.location || source.location}</p></div>
      {action && <a className={s.cta} href={sharedHref(action.href,true)}>{action.label} ↗</a>}
    </header>
    <div className={s.panorama}><EstateImage image={estate.heroImage} sizes="(max-width: 960px) 92vw, 940px" eager /></div>
    <dl className={s.facts}>{[["Starting price",estate.price || source.sizes[0].split("|")[1].trim()],["Estate area",card.area || source.area],["Title document",card.tenure || source.tenure],["Payment term",estate.payment || "6 months"]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <section><h2>Estate overview</h2>{estate.paragraphs.map((p,i)=><p key={i}>{p}</p>)}
      <details className={s.disclosure}><summary>Estate features <span>＋</span></summary><ul>{estate.features.map(f=><li key={f}>{f}</li>)}</ul></details>
    </section>
    <section><h2>Plots &amp; payment</h2><div className={s.prices}>{estate.sizes.map(row=>{const [size,price]=row.split("|");return <div key={row}><strong>{size.trim()}</strong><span>{price?.trim()}</span></div>})}</div>
      <p>{estate.note || "Pay 50% initially and settle the balance within six months."}</p></section>
    <section><h2>Estate media</h2><EversteadLibrary collections={[
      {label:"Approved prototypes",images:estate.prototypes},{label:"Gallery",images:estate.gallery},
      {label:"Estate layout",images:[estate.plan || source.plan]},{label:"Social banners",images:estate.banners.length ? estate.banners : source.banners,download:true}
    ]}/><a className={s.link} href={estate.tour || source.tour}>Watch the video tour ↗</a></section>
    <section><h2>Location</h2><p>{card.location || source.location}</p>
      <details className={s.disclosure}><summary>View map <span>＋</span></summary>
        <iframe title="Everstead Estate II location" loading="lazy" src={estate.coordinates ? "https://maps.google.com/maps?q="+encodeURIComponent(estate.coordinates)+"&output=embed" : source.map}/></details>
    </section>
  </div></main>;
}
