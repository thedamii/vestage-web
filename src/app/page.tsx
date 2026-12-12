import loadingStyles from "./home-loader.module.css";
import type { Metadata } from "next";
import HomepageHero from "./homepage-hero";
import HomepageAbout from "./homepage-about";
import HomepageHeader from "./homepage-header";
import { Figures, HomepageFooter, Journal, Testimonials } from "./homepage-editorial";
import { Estates, Services, Team } from "./homepage-sections";
import { connection } from "next/server";
import { Suspense } from "react";
import { getHomepage } from "@/lib/homepage";
import styles from "./homepage.module.css";


export const metadata: Metadata = {
  title: "Vestage Limited | Real Estate",
  description: "Explore Vestage estates in Abuja. Compare plots, enquire about prices and find out how to inspect the land.",
};

function ActionLink({
  link,
  className,
}: {
  link: { label: string; href: string } | null;
  className: string;
}) {
  if (!link) return null;

  return (
    <a className={className} href={link.href}>
      {link.label} <span aria-hidden="true">↗</span>
    </a>
  );
}

async function Homepage() {
  await connection();
  const { header, hero, introduction, aboutFeature, collection, approach, inspection, services, estates, team, faq, visit, footer, figures, testimonials, posts, journal } = await getHomepage();

  return (
    <div className={styles.page}>
      <HomepageHeader header={header} />

      <main id="top">
        <HomepageHero hero={hero} />

        {aboutFeature.display !== "feature" && <section id="about" className={styles.intro} aria-labelledby="intro-heading">
          <div>
            <p className={styles.eyebrow}>{introduction.eyebrow}</p>
            <h2 id="intro-heading">{introduction.headline}</h2>
            <p className={styles.summary}>{introduction.summary}</p>
            <ActionLink link={introduction.button} className={styles.introButton} />
          </div>
          <figure className={styles.introFigure}>
            {/* WordPress supplies the published media URL. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={introduction.image.url} alt={introduction.image.alt} loading="lazy" />
            {introduction.image.placeholder && <figcaption>Placeholder imagery</figcaption>}
          </figure>
        </section>}
        {aboutFeature.display !== "original" && <HomepageAbout content={aboutFeature} />}
        <section id="collection" className={styles.collection} aria-labelledby="collection-heading">
          <div className={styles.collectionHeading}>
            <h2 id="collection-heading">{collection.headline}</h2>
            <p className={styles.summary}>{collection.summary}</p>
          </div>
          <div className={styles.propertyGrid}>
            {collection.properties.map(property => (
              <article key={property.key} className={styles.property}>
                <figure>
                  {/* Native images use the contractor’s WordPress media URLs. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={property.image.url} alt={property.image.alt} loading="lazy" />
                  {property.image.placeholder && <figcaption>Placeholder imagery</figcaption>}
                </figure>
                <h3>{property.title}</h3>
                <p className={styles.summary}>{property.summary}</p>
                <ActionLink link={property.button} className={styles.propertyLink} />
              </article>
            ))}
          </div>
        </section>
        <section id="approach" className={styles.approach} aria-labelledby="approach-heading">
          <div className={styles.approachInner}>
            <div>
              <h2 id="approach-heading">{approach.headline}</h2>
              <p className={styles.summary}>{approach.summary}</p>
            </div>
            <ul className={styles.topics}>
              {approach.topics.map((topic) => (
                <li key={topic.key} className={styles.topic}>
                  <h3>{topic.title}</h3>
                  <p>{topic.summary}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <Services services={services} />
        <Estates estates={estates} />
        <section id="inspections" className={styles.inspection} aria-labelledby="inspection-heading">
          <div className={styles.inspectionInner}>
            <div>
              <p className={styles.eyebrow}>{inspection.eyebrow}</p>
              <h2 id="inspection-heading">{inspection.headline}</h2>
              <p className={styles.summary}>{inspection.summary}</p>
              <ActionLink link={inspection.button} className={styles.inspectionButton} />
            </div>
            <figure className={styles.inspectionFigure}>
              {/* The contractor can replace this photograph with a WordPress media attachment. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={inspection.image.url} alt={inspection.image.alt} loading="lazy" />
              {inspection.image.placeholder && <figcaption>Placeholder imagery</figcaption>}
            </figure>
          </div>
        </section>
        <Figures figures={figures} />
        <Team team={team} />
        <Testimonials reviews={testimonials} />
        <Journal posts={posts} journal={journal} />
        <section id="buyer-questions" className={styles.faq} aria-labelledby="faq-heading">
          <div>
            <h2 id="faq-heading">{faq.headline}</h2>
            <p className={styles.summary}>{faq.summary}</p>
          </div>
          <div className={styles.questions}>
            {faq.items.map((item, index) => (
              <details key={index} name="viewing-questions" open={index === 0}>
                <summary>{item.question}<span aria-hidden="true" className={styles.faqIcon} /></summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section id="visit" className={styles.visit} aria-labelledby="visit-heading">
          <div className={styles.visitInner}>
            <div>
              <h2 id="visit-heading">{visit.headline}</h2>
              <p className={styles.summary}>{visit.summary}</p>
            </div>
            <ActionLink link={visit.button} className={styles.inspectionButton} />
          </div>
        </section>
      </main>
      <HomepageFooter header={header} footer={footer} />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className={loadingStyles.screen} role="status" aria-label="Loading Vestage homepage"><span className={loadingStyles.logo} aria-hidden="true" /><span className={loadingStyles.track} aria-hidden="true" /></div>}>
      <Homepage />
    </Suspense>
  );
}
