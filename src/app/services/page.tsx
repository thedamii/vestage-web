import { Suspense } from "react";
import { connection } from "next/server";
import { getServicesPage } from "@/lib/homepage";
import { sharedHref } from "@/lib/shared-href";
import HomepageHeader from "../homepage-header";
import { HomepageFooter } from "../homepage-editorial";
import EstateImage from "../estate-image";
import home from "../homepage.module.css";
import s from "./services.module.css";

export const metadata = {
  title: "Property services | Vestage Limited",
  description: "Explore Vestage’s residential property services and get in touch about land, estate layouts and available plots in Abuja.",
};

async function Services() {
  await connection();
  const page = await getServicesPage();
  return <div className={home.page}>
    <HomepageHeader header={page.header} onPortfolio />
    <main className={s.main}>
      <header className={s.hero}>
        <div className={s.heroCopy}>
          <h1>{page.title}</h1>
          <p>{page.intro}</p>
          {page.header.collection && <a className={s.action} href={sharedHref(page.header.collection.href,true)}>
            {page.header.collection.label} <span aria-hidden="true">↗</span>
          </a>}
        </div>
        <figure><EstateImage image={page.image} sizes="(max-width: 720px) 100vw, 50vw" eager />
          {page.image.placeholder && <figcaption>Architectural concept</figcaption>}
        </figure>
      </header>
      <section className={s.services}><h2>{page.heading}</h2>
        <div className={s.grid}>{page.cards.map((card, index) => <article key={index}>
          <figure><EstateImage loading="eager" image={card.image} sizes="(max-width: 720px) 100vw, 33vw" />
            {card.image.placeholder && <figcaption>Illustrative image</figcaption>}
          </figure>
          <div className={s.cardCopy}><h3>{card.title}</h3><p>{card.summary}</p>
            {card.link && <a href={sharedHref(card.link.href,true)}>{card.link.label} <span aria-hidden="true">↗</span></a>}
          </div>
        </article>)}</div>
      </section>
      <section className={s.enquiry}><div><h2>{page.cta}</h2><p>{page.summary}</p></div>
        {page.link && <a className={s.action} href={page.link.href}>{page.link.label} <span aria-hidden="true">→</span></a>}
      </section>
    </main>
    <HomepageFooter header={page.header} footer={page.footer} onPortfolio />
  </div>;
}

export default function ServicesPage() {
  return <Suspense fallback={null}><Services /></Suspense>;
}
