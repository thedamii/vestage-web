import Arrow from "@/app/arrow";
import EstateImage from "@/app/estate-image";
import { CountUp } from "./homepage-motion";
import SocialLinks from "./social-links";
import type { getHomepage } from "@/lib/homepage";
import { sharedHref } from "@/lib/shared-href";
import BrandLogo from "./brand-logo";
import styles from "./homepage-editorial.module.css";

type Home = Awaited<ReturnType<typeof getHomepage>>;
type Review = Home["testimonials"]["items"][number];

export function Figures({ figures }: { figures: Home["figures"] }) {
  return (
    <section className={styles.band} aria-label="Vestage in figures">
      <dl className={styles.figures}>{figures.map((figure, i) => (
        <div key={i}><dt>{figure.label}</dt><dd><strong><CountUp value={figure.value} /></strong><p>{figure.summary}</p></dd></div>
      ))}</dl>
    </section>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const initials = review.name.split(/\s+/).slice(0, 2).map(word => word[0]).join("");
  return (
    <figure className={styles.review}>
      {review.rating > 0 && <p role="img" className={styles.stars} aria-label={`${review.rating} out of 5 stars`}>
        <span aria-hidden="true">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
      </p>}
      <blockquote>“{review.quote}”</blockquote>
      <figcaption><span aria-hidden="true" className={styles.avatar}>{initials}</span>
        <span><b>{review.name}</b>{review.role && <small>{review.role}</small>}</span>
      </figcaption>
    </figure>
  );
}

export function Testimonials({ reviews }: { reviews: Home["testimonials"] }) {
  const row = reviews.items;
  return (
    <section className={styles.testimonials} id="testimonials" aria-labelledby="reviews-heading">
      <div className={styles.reviewsIntro}>
        <p className={styles.kicker}>{reviews.sample ? "Illustrative testimonials" : reviews.eyebrow}</p>
        <h2 id="reviews-heading">{reviews.headline}{reviews.accent && <> <em>{reviews.accent}</em></>}</h2>
        <p>{reviews.summary}</p>
      </div>
      <div className={styles.lane} data-moving={row.length > 1}>
        <div className={styles.track}>
          {(row.length > 1 ? [false, true] : [false]).map(copy => (
            <div className={styles.reviewSet} key={String(copy)} aria-hidden={copy || undefined}>
              {row.map((review, j) => <ReviewCard key={j} review={review} />)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

type JournalPost = Home["posts"][number];

const previewNotes = [
  {
    category: "Viewing guides", title: "What to look for on a first estate visit",
    excerpt: "Bring a floor plan, walk the route from the gate and pause in the spaces where you expect to spend most of your day.",
    body: "Start with a short list of things you want to understand in person. Follow a normal arrival from the street to the front door. Check where daylight reaches the living room, how the bedrooms relate to shared spaces and where a visitor would park. End by writing down the questions you want the estate team to answer.",
  },
  {
    category: "Estate design", title: "How a courtyard changes the feel of a home",
    excerpt: "A small outdoor room can bring light, shade and a quieter outlook into the centre of a house.",
    body: "Look at which rooms face the courtyard and how easily you can step outside. A sheltered threshold can make the space usable on a bright afternoon. On a viewing, stand at a window and at the open doorway. The two viewpoints reveal different things about airflow, privacy and the connection to the garden.",
  },
  {
    category: "Neighbourhood notes", title: "Walk the neighbourhood before you shortlist",
    excerpt: "A short walk beyond the estate entrance can tell you as much about daily life as the house tour itself.",
    body: "Allow time to walk a route you would actually use. Notice where shade falls, how crossings work and where the street feels busiest. Return at another time of day if you can. Keep those observations beside your viewing notes so you can compare homes on the same terms.",
  },
];

const journalCovers = ["advisory", "courtyard", "terraces"];

export function JournalCard({ post, index, readLabel, previewBody }: {
  post: Omit<JournalPost, "id" | "href"> & { href?: string }; index: number; readLabel: string; previewBody?: string;
}) {
  const image = post.image ?? { url: `/homepage/${journalCovers[index % journalCovers.length]}-placeholder.webp`, alt: "" };
  return (
    <article className={styles.postCard}>
      <div className={styles.postCover}>
        {/* WordPress supplies the editor's chosen featured media. */}
        <EstateImage image={image} sizes="(max-width:720px) 95vw, 33vw" />
        {post.category && <span className={styles.category}>{post.category}</span>}
        {!post.image && <small>Illustrative image</small>}
      </div>
      <div className={styles.postBody}>
        <p className={styles.postMeta}>
          {previewBody && <span>Preview article</span>}
          {post.date && <time dateTime={post.date}>{new Date(post.date).toLocaleDateString("en-GB", {
            day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
          })}</time>}
          {post.minutes && <span>{post.minutes} min read</span>}
        </p>
        <h3>{post.title}</h3>
        {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
        <div className={styles.postFooter}>
          <span className={styles.byline}>{post.author}</span>
          {previewBody ? (
            <details className={styles.previewDetail}>
              <summary>Read preview <span aria-hidden="true"><Arrow/></span></summary>
              <p>{previewBody}</p>
            </details>
          ) : <a href={post.href} aria-label={`${readLabel}: ${post.title}`}>{readLabel} <span aria-hidden="true"><Arrow/></span></a>}
        </div>
      </div>
    </article>
  );
}

export function Journal({ posts, journal }: Pick<Home, "posts" | "journal">) {
  const previews = process.env.NODE_ENV === "development" ? previewNotes.slice(0, 3 - posts.length) : [];
  return (
    <section id="journal" className={styles.journal} aria-labelledby="journal-heading">
      <div className={styles.journalHeader}>
        <div>
          <p className={styles.journalEyebrow}>{journal.eyebrow}</p>
          <h2 id="journal-heading">{journal.title}</h2>
          <p className={styles.journalSummary}>{journal.summary}</p>
        </div>
        {journal.archiveUrl && <a className={styles.archiveLink} href={journal.archiveUrl}>
          {journal.archiveLabel} <span aria-hidden="true"><Arrow/></span>
        </a>}
      </div>
      {posts.length || previews.length ? <div className={styles.postGrid}>
        {posts.map((post, index) => <JournalCard key={post.id} post={post} index={index} readLabel={journal.readLabel} />)}
        {previews.map((note, i) => <JournalCard key={note.title} index={posts.length + i} readLabel={journal.readLabel}
          post={{ ...note, date: "", author: "Vestage journal preview", minutes: 1, image: null }} previewBody={note.body} />)}
      </div> : <p className={styles.journalEmpty}>Our next article will appear here when it’s available.</p>}
    </section>
  );
}

export function HomepageFooter({ header, footer, onPortfolio = false }: Pick<Home, "header" | "footer"> & { onPortfolio?: boolean }) {
  const columns = [
    { title: footer.estatesLabel, links: header.estateLinks.slice(0, 4) },
    { title: footer.companyLabel, links: [header.navigation, header.team, header.services, header.visit] },
    { title: footer.quickLabel, links: footer.quickLinks },
  ];
  return <footer className={styles.footer}>
    <div className={styles.footerWrap}>
      <div className={styles.footerGrid}>
        <div><a href={onPortfolio ? "/" : "#top"} className={styles.brand} aria-label={`${header.wordmark} home`}><BrandLogo src={header.logo} /></a><p>{footer.summary}</p>
          <address>
            {footer.address}
            {footer.email && <a href={`mailto:${footer.email}`}>{footer.email}</a>}
            {footer.phone && <a href={`tel:${footer.phone.replace(/[^+0-9]/g, "")}`}>{footer.phone}</a>}
            {footer.secondPhone && <a href={`tel:${footer.secondPhone.replace(/[^+0-9]/g, "")}`}>{footer.secondPhone}</a>}
          </address>
        </div>
        {columns.map((column, i) => <nav key={i} aria-labelledby={`footer-heading-${i}`}>
          <h3 id={`footer-heading-${i}`}>{column.title}</h3>
          {column.links.map((link, j) => link && <a key={j} href={sharedHref(link.href, onPortfolio)}>{link.label}</a>)}
        </nav>)}
        <div className={styles.footerSocial}>
          <h3>{footer.socialLabel}</h3>
          <SocialLinks links={footer.socials} />
        </div>
      </div>
      <div className={styles.legal}><small>© <CopyrightYear/> {footer.company}</small>
      </div>
    </div>
  </footer>;
}

async function CopyrightYear(){
  "use cache";
  return new Date().getUTCFullYear();
}
