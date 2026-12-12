import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getEstatesPortfolio } from "@/lib/homepage";
import HomepageHeader from "../homepage-header";
import { HomepageFooter } from "../homepage-editorial";
import home from "../homepage.module.css";
import AcquisitionProcess from "./acquisition-process";
import PortfolioListings from "./portfolio-listings";
import styles from "./portfolio.module.css";


export const metadata: Metadata = {
  title: "Our Estates | Vestage Limited",
  description: "Browse Vestage’s residential estates, compare locations and plan a site visit.",
};

async function Portfolio() {
  await connection();
  const page = await getEstatesPortfolio();
  const { cards, header, footer } = page;
  const confirmed = cards.filter(card => card.availability !== "unspecified");
  const figures = [
    cards.length,
    new Set(cards.map(card => card.type.trim().toLowerCase()).filter(Boolean)).size || "—",
    confirmed.length ? confirmed.filter(card => card.availability === "available").length : "—",
    confirmed.length ? confirmed.filter(card => card.availability === "sold-out").length : "—",
  ];

  return <div className={home.page}>
    <HomepageHeader header={header} onPortfolio />
    <main id="top">
      <section className={styles.hero} aria-labelledby="portfolio-title">
        {/* The hero can be replaced with WordPress media. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={page.image.url} alt={page.image.alt} fetchPriority="high" className={styles.heroImage} />
        <div className={styles.inner}>
          <p className={styles.eyebrow}>{page.eyebrow}</p>
          <h1 id="portfolio-title">{page.title}</h1>
          <p className={styles.lead}>{page.summary}</p>
          <dl className={styles.figures}>{figures.map((value, i) => <div key={i}>
            <dt>{page.statLabels[i]}</dt><dd>{value === "—" ? <span aria-label="Not provided">—</span> : value}</dd>
          </div>)}</dl>
        </div>
        {page.image.placeholder && <small className={styles.caption}>Architectural concept</small>}
      </section>
      <PortfolioListings cards={cards} filters={page.filters} />
      <AcquisitionProcess page={page} />
      <section className={styles.enquiry} id="enquiry" aria-labelledby="enquiry-title">
        <div className={styles.enquiryPanel}>
          <div><h2 id="enquiry-title">{page.enquiryTitle}</h2><p>{page.enquirySummary}</p></div>
          <div className={styles.actions}>
            {page.enquiryLink && <a className={styles.button} href={page.enquiryLink.href}>{page.enquiryLink.label} <span aria-hidden="true">→</span></a>}
            {footer.phone && <a href={`tel:${footer.phone.replace(/[^+0-9]/g, "")}`}>{footer.phone}</a>}
          </div>
        </div>
      </section>
    </main>
    <HomepageFooter header={header} footer={footer} onPortfolio />
  </div>;
}

export default function EstatesPage() {
  return <Suspense fallback={null}><Portfolio /></Suspense>;
}
