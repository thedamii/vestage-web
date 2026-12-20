import Arrow from "@/app/arrow";
import Link from "next/link";
import type { getEstateDetail } from "@/lib/homepage";
import EstateImage from "../estate-image";
import MediaGrid from "./media-grid";
import content from "@/lib/amber-hills.json";
import styles from "./amber.module.css";
import { sharedHref } from "@/lib/shared-href";

type Estate = NonNullable<Awaited<ReturnType<typeof getEstateDetail>>>;
export default function AmberListing({ estate }: { estate: Estate }) {
  const { card, action } = estate;
  const coordinates = estate.coordinates || "9.041638,7.552711";
  const plan = estate.plan ?? {url:"/estates/amber-media/plan.webp",alt:"Amber Hills estate layout plan"};
  const plots = estate.sizes;
  return <main id="main-content" tabIndex={-1} className={styles.amber}>
    <header className={styles.cover}>
      <EstateImage image={estate.showHeroMark ? {url:"/estates/Amber%20Hills%20Asokoro%20Extension/IMG_0690.JPEG",alt:"Amber Hills detached residence"} : estate.heroImage} sizes="100vw" eager />
      <div className={styles.coverText}><Link href="/estates">← All estates</Link><p>{card.location || "Asokoro Extension, Abuja"}</p>
      <h1>{card.title}</h1><span data-stock={card.availability}>{card.status}</span></div>
    </header>
    <div className={styles.ribbon}>{[["Starting price",estate.price || "Price on request"],["Estate area",card.area || "14 hectares"],["Title",card.tenure || "FCDA R of O"],["Payment period",estate.payment || "Ask our team"]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
    <nav className={styles.nav} aria-label="Amber Hills sections">{[["Overview","overview"],["Plots","plots"],["Prototypes","prototypes"],["Gallery","gallery"],["Banners","banners"],["Location","location"]].map(([label,id])=><a key={id} href={"#"+id}>{label}</a>)}</nav>
    <section id="overview" className={styles.story}><h2>Life at {card.title}</h2>{estate.paragraphs.map((paragraph,i) => <p key={i}>{paragraph}</p>)}
    <ul>{estate.features.map(f=><li key={f}>{f}</li>)}</ul></section>
    <section id="plots" className={styles.plots}><h2>Plots &amp; payment</h2><div>{plots.map(row=>{const [area,price]=row.split("|");return <article key={row}><strong>{area.trim()}</strong><p>{price?.trim()||"Price on request"}</p></article>})}</div><p>{estate.deposit || "Contact us for current payment options."}</p>{estate.note && <p>{estate.note}</p>}
    {action && <a className={styles.button} href={sharedHref(action.href,true)}>{action.label} <Arrow diagonal/></a>}</section>
    <section id="prototypes"><h2>Approved prototypes</h2><MediaGrid images={estate.prototypes} label="Approved prototype" captions /></section>
    <section id="gallery"><h2>Photo gallery</h2><MediaGrid images={estate.gallery} label="Amber Hills gallery" /></section>
    <section><h2>Estate layout</h2><MediaGrid images={[plan]} label="Estate layout" /><a className={styles.link} href={estate.tour || "https://youtube.com/shorts/RAckJ5gbLkA"}>Watch the estate tour <Arrow diagonal/></a></section>
    <section id="banners"><h2>Social media banners</h2><div className={styles.banners}>{(estate.banners.length ? estate.banners : content.banners).map((b,i)=><article key={b.url}><div><EstateImage image={b} sizes="(max-width: 600px) 90vw, 35vw" /></div><a href={b.url} download>Download banner {i+1} ↓</a></article>)}</div></section>
    <section id="location"><h2>Map coordinates</h2><p>{card.location}</p><iframe title="Amber Hills location" loading="lazy" src={estate.coordinates ? "https://maps.google.com/maps?q="+encodeURIComponent(coordinates)+"&output=embed" : content.map} /><a className={styles.link} href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(coordinates)}>Open map · {coordinates} <Arrow diagonal/></a></section>
  </main>;
}
