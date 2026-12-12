import type { getHomepage } from "@/lib/homepage";
import { sharedHref } from "@/lib/shared-href";
import EstateCarousel from "./estate-carousel";
import EstateImage from "./estate-image";
import styles from "./homepage-sections.module.css";

type Home = Awaited<ReturnType<typeof getHomepage>>;

function SectionLink({ link }: { link: Home["estates"]["link"] }) {
  return link && <a href={link.href} className={styles.link}>{link.label}<span aria-hidden="true">↗</span></a>;
}

function Photo({ image, portrait = false }: {
  image: Home["services"]["cards"][number]["image"];
  portrait?: boolean;
}) {
  return (
    <figure className={portrait ? styles.portrait : styles.photo}>
      {/* WordPress media attachments and local concept images share this frame. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.url} alt={image.alt} loading="lazy" />
      {image.placeholder && <figcaption>{portrait ? "Illustrative portrait" : "Placeholder imagery"}</figcaption>}
    </figure>
  );
}

export function Services({ services }: { services: Home["services"] }) {
  return (
    <section id="services" className={styles.services} aria-labelledby="services-heading">
      <div className={styles.inner}>
        <p className={styles.eyebrow}>{services.eyebrow}</p>
        <h2 id="services-heading">{services.headline}</h2>
        <p className={styles.lead}>{services.summary}</p>
        <div className={styles.serviceGrid}>
          {services.cards.map((card, i) => (
            <article className={styles.serviceCard} key={i}>
              <Photo image={card.image} />
              <div className={styles.cardBody}>
                <h3>{card.title}</h3>
                <p>{card.summary}</p>
                <SectionLink link={card.link} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function EstateCard({ card, onPortfolio = false }: { card: Home["estates"]["cards"][number]; onPortfolio?: boolean }) {
  return (
    <article id={`estate-${card.number}`} data-estate={card.number} className={styles.estateCard}>
      <a href={card.detailHref} className={styles.estateCover} aria-label={`View ${card.title}`}>
        {card.image ? <EstateImage image={card.image} sizes="(max-width: 700px) 88vw, (max-width: 920px) 46vw, 25vw" /> : <span aria-hidden="true">{card.title}</span>}
        {card.status && <small>{card.status}</small>}
        {card.concept && <em>Illustrative listing</em>}
      </a>
      <div className={styles.cardBody}>
        <h3><a href={card.detailHref}>{card.title}</a></h3>
        <p>{card.summary}</p>
        <dl className={styles.facts}>
          {[
            ["Homes", card.type], ["Area", card.area], ["Title", card.tenure], ["Location", card.location],
          ].map(([label, value]) => value && (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <SectionLink link={card.link && { ...card.link, href: sharedHref(card.link.href, onPortfolio) }} />
      </div>
    </article>
  );
}

export function Estates({ estates }: { estates: Home["estates"] }) {
  return (
    <section id="estates" className={styles.estates} aria-labelledby="estates-heading">
      <div className={styles.inner}>
        <EstateCarousel heading={<div>
          <h2 id="estates-heading">{estates.headline}</h2>
          <p className={styles.lead}>{estates.summary}</p>
        </div>} link={<SectionLink link={estates.link} />}>
          {estates.cards.map(card => (
            <EstateCard key={card.number} card={card} />
          ))}
        </EstateCarousel>
      </div>
    </section>
  );
}

export function Team({ team }: { team: Home["team"] }) {
  return (
    <section id="team" className={styles.team} aria-labelledby="team-heading">
      <div className={styles.inner}>
        <div className={styles.headingRow}>
          <div>
            <h2 id="team-heading">{team.headline}</h2>
            <p className={styles.lead}>{team.summary}</p>
          </div>
          <SectionLink link={team.link} />
        </div>
        <div className={styles.teamGrid}>
          {team.members.map((member, i) => (
            <article className={styles.profile} key={i}>
              <Photo image={member.portrait} portrait />
              <h3>{member.name}</h3>
              <p>{member.role}</p>
              {(member.email || member.phone) && <div className={styles.contact}>
                {member.email && <a href={`mailto:${member.email}`} aria-label={`Email ${member.name}`}>Email</a>}
                {member.phone && <a href={`tel:${member.phone.replace(/[^+0-9]/g, "")}`} aria-label={`Call ${member.name}`}>Call</a>}
              </div>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
