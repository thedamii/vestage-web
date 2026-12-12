import PalmListing from "./palm-listing";
import EversteadListing from "./everstead-listing";
import AmberListing from "./amber-listing";
import EstateLoading from "./loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense, type ReactNode } from "react";
import { getEstateDetail } from "@/lib/homepage";
import { sharedHref } from "@/lib/shared-href";
import HomepageHeader from "../homepage-header";
import { HomepageFooter } from "../homepage-editorial";
import AcquisitionProcess from "../estates/acquisition-process";
import EstateImage from "../estate-image";
import MediaGrid from "./media-grid";
import home from "../homepage.module.css";
import styles from "./detail.module.css";

const loadEstate = cache(getEstateDetail);
type Props = PageProps<"/estate-details">;
type Detail = NonNullable<Awaited<ReturnType<typeof getEstateDetail>>>;

async function requestedEstate(searchParams: Props["searchParams"]) {
  await connection();
  const { id } = await searchParams;
  const estate = typeof id === "string" && await loadEstate(id);
  if (!estate) notFound();
  return estate;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { card } = await requestedEstate(searchParams);
  return { title: card.title + " | Vestage Limited", description: card.summary };
}

const icons = {
  about: "M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5",
  feature: "m12 2 3 2 3 .5.5 3L21 11l-1.5 3-.5 4-4 .5-3 2-3-2-4-.5-.5-4L3 11l2.5-3.5.5-3L9 4z M8.5 11.5l2.5 2.5 4.5-5",
  image: "M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M15 8h1",
  location: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z",
  plan: "m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16",
  play: "M3 4h18v16H3z M10 8l6 4-6 4z",
} as const;

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
    strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>;
}

function DetailSection({ title, icon, children }: { title: string; icon: keyof typeof icons; children: ReactNode }) {
  return <section className={styles.section}><h2><Icon name={icon} />{title}</h2>{children}</section>;
}

function EnquiryCard({ estate }: { estate: Detail }) {
  const { card, price, priceNote, phone, action, payment } = estate;
  const sold = card.availability === "sold-out";
  return <aside className={styles.sidebar} aria-label="Estate price and enquiries">
    <div className={styles.price}><span>{sold ? "Availability" : "Selling from"}</span>
      <strong>{sold ? "Sold out" : price || "Price on request"}</strong>
      {priceNote && <small>{priceNote}</small>}
    </div>
    <dl className={styles.facts}>{[
      ["Location", card.location], ["Surface area", card.area], ["Title document", card.tenure],
      ["Home types", card.type], ["Status", card.status],
    ].map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {payment && <p className={styles.payment}>{payment}</p>}
    <div className={styles.actions}>
      {action && <a href={sharedHref(action.href, true)}>{action.label} <span aria-hidden="true">→</span></a>}
      {phone && <a href={"tel:" + phone.replace(/[^\d+]/g, "")}>Call agent</a>}
    </div>
  </aside>;
}

async function Listing({ searchParams }: Props) {
  const estate = await requestedEstate(searchParams);
  const { card, portfolio } = estate;
  return <div className={home.page}>
    <HomepageHeader header={portfolio.header} onPortfolio />
    {card.id === "amber-hills" ? <AmberListing estate={estate} /> : card.id === "everstead-estate-ii" ? <EversteadListing estate={estate} /> : card.id === "palm-court" ? <PalmListing estate={estate} /> : <main id="top" className={styles.main}>
      <section className={styles.hero} data-branded={estate.showHeroMark}>
        {estate.showHeroMark
          ? <div className={styles.heroMark}><EstateImage image={estate.heroImage} sizes="(max-width: 600px) 12rem, 18rem" eager /></div>
          : <EstateImage image={estate.heroImage} sizes="100vw" eager />}
        <div className={styles.heroInner}>
          <div className={styles.badges}>
            {card.status && <span className={styles.status} data-sold={card.availability === "sold-out"}>{card.status}</span>}
            {card.concept && <span className={styles.concept}>Illustrative listing</span>}
          </div>
          <h1>{card.title}</h1>
          {card.location && <p><Icon name="location" />{card.location}</p>}
        </div>
      </section>
      <div className={styles.layout}>
        <div className={styles.content}>
          <DetailSection title={estate.headings.about} icon="about">
            {estate.paragraphs.map((p,i) => <p key={i}>{p}</p>)}
            {estate.note && <div className={styles.note}><strong>Developer’s note</strong><p>{estate.note}</p></div>}
          </DetailSection>
          {estate.features.length > 0 && <DetailSection title={estate.headings.features} icon="feature">
            <ul className={styles.features}>{estate.features.map((feature,i) => <li key={i}><span aria-hidden="true">✓</span>{feature}</li>)}</ul>
          </DetailSection>}
          {estate.sizes.length > 0 && <DetailSection title={estate.headings.sizes} icon="plan">
            <dl className={styles.sizes}>{estate.sizes.map((row,i) => {
              const [size, description] = row.split("|", 2);
              return <div key={i}><dt>{size.trim()}</dt><dd>{description?.trim()}</dd></div>;
            })}</dl>
          </DetailSection>}
          {estate.plan && <DetailSection title={estate.headings.plan} icon="plan">
            <MediaGrid images={[estate.plan]} label="Estate layout plan" captions />
          </DetailSection>}
          {estate.tour && <DetailSection title={estate.headings.tour} icon="play">
            {/\.(mp4|webm)(\?|$)/i.test(estate.tour)
              ? <video className={styles.tour} controls preload="none" poster={estate.heroImage.url} src={estate.tour} aria-label={card.title + " video tour"} />
              : <a className={styles.textLink} href={estate.tour}>Watch the estate tour ↗</a>}
          </DetailSection>}
          {estate.gallery.length > 0 && <DetailSection title={estate.headings.gallery} icon="image">
            <MediaGrid images={estate.gallery} label="Estate gallery" />
          </DetailSection>}
          {estate.prototypes.length > 0 && <DetailSection title={estate.headings.prototypes} icon="plan">
            <MediaGrid images={estate.prototypes} label="Architectural prototype" captions />
          </DetailSection>}
          {estate.banners.length > 0 && <DetailSection title={estate.headings.banners} icon="image">
            <MediaGrid images={estate.banners} label="Promotional banner" download />
          </DetailSection>}
          {estate.coordinates && <DetailSection title={estate.headings.map} icon="location">
            <iframe className={styles.map} loading="lazy" title={card.title + " location"}
              src={`https://maps.google.com/maps?q=${encodeURIComponent(estate.coordinates)}&z=15&output=embed`} />
            <a className={styles.textLink} href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(estate.coordinates)}>Open directions ↗</a>
          </DetailSection>}
        </div>
        <EnquiryCard estate={estate} />
      </div>
      <AcquisitionProcess page={portfolio} />
    </main>}
    <HomepageFooter header={portfolio.header} footer={portfolio.footer} onPortfolio />
  </div>;
}

export default function EstatePage(props: Props) {
  return <Suspense fallback={<EstateLoading />}>
    <Listing {...props} />
  </Suspense>;
}
