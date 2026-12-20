import Arrow from "@/app/arrow";
import EstateImage from "@/app/estate-image";
import {seo} from "@/lib/seo";
import { cacheLife,cacheTag } from "next/cache";
import { getEstatesPortfolio } from "@/lib/homepage";
import HomepageHeader from "../homepage-header";
import { HomepageFooter } from "../homepage-editorial";
import home from "../homepage.module.css";
import AcquisitionProcess from "./acquisition-process";
import PortfolioListings from "./portfolio-listings";
import styles from "./portfolio.module.css";


export function generateMetadata() {return seo("/estates","Our estates | Vestage Limited","Compare estate locations and plot availability and plan an inspection in Abuja.");}

export default function EstatesPage() { return <Content/>; }
async function Content() {
  "use cache";
  cacheTag("vestage-content");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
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
    <HomepageHeader solidTop header={header} darkHero onPortfolio />
    <main id="main-content" tabIndex={-1}>
      <section className={styles.hero} aria-labelledby="portfolio-title">
        {/* The hero can be replaced with WordPress media. */}
        <EstateImage image={page.image} sizes="(max-width:720px) 95vw, 100vw" eager className={styles.heroImage} />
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
            {page.enquiryLink && <a className={styles.button} href={page.enquiryLink.href}>{page.enquiryLink.label} <span aria-hidden="true"><Arrow/></span></a>}
            {footer.phone && <a href={`tel:${footer.phone.replace(/[^+0-9]/g, "")}`}>Call an agent</a>}
          </div>
        </div>
      </section>
    </main>
    <HomepageFooter header={header} footer={footer} onPortfolio />
  </div>;
}
