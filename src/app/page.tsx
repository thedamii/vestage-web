import Arrow from "@/app/arrow";
import Acquisition from "./acquisition";
import EstateImage from "@/app/estate-image";
import {seo} from "@/lib/seo";
import Newsletter from "./newsletter";
import loadingStyles from "./home-loader.module.css";
import HomepageHero from "./homepage-hero";
import { ServiceCarousel } from "./homepage-motion";
import HomepageAbout from "./homepage-about";
import HomepageHeader from "./homepage-header";
import { Figures, HomepageFooter, Journal, Testimonials } from "./homepage-editorial";
import { Estates, Services, Team } from "./homepage-sections";
import {cacheTag,cacheLife} from "next/cache";
import { Suspense } from "react";
import { getHomepage } from "@/lib/homepage";
import styles from "./homepage.module.css";


export function generateMetadata() {return seo("/","Vestage Limited | Real Estate","Explore estates in Abuja, compare plots and arrange a site inspection with Vestage Limited.");}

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
      {link.label} <span aria-hidden="true"><Arrow diagonal/></span>
    </a>
  );
}

async function Homepage() {
  "use cache";
  cacheTag("vestage-content");
  cacheLife({stale:30,revalidate:60,expire:86400});
  const { header, hero, introduction, aboutFeature, approach, highlights, acquisition, services, estates, team, faq, newsletter, footer, figures, testimonials, posts, journal } = await getHomepage();

  return (
    <div className={`${styles.page} ${styles.home}`}>
      <HomepageHeader header={header} />

      <main id="main-content" tabIndex={-1}>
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
            <EstateImage image={introduction.image} sizes="(max-width:720px) 95vw, 45vw" />
            {introduction.image.placeholder && <figcaption>Placeholder imagery</figcaption>}
          </figure>
        </section>}
        {aboutFeature.display !== "original" && <HomepageAbout content={aboutFeature} />}
        <ServiceCarousel slides={highlights} />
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
        <Acquisition acquisition={acquisition} />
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
        <section id="visit" className={styles.visit} aria-labelledby="newsletter-heading">
          <div className={styles.visitInner}>
            <div>
              <h2 id="newsletter-heading">{newsletter.title}</h2>
              <p className={styles.summary}>{newsletter.summary}</p>
            </div>
            <Newsletter button={newsletter.button} notice={newsletter.notice} />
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
