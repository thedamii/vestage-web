import Brochure from "./brochure";
import Arrow from "@/app/arrow";
import FeatureIcon from "./feature-icon";
import MediaSwitcher from "./media-switcher";
import {seo,absolute,Breadcrumb,Schema} from "@/lib/seo";
import Reveal from "./reveal";
import Acquisition from "../acquisition";
import EstateLoading from "./loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense, type ReactNode } from "react";
import { getEstateDetail } from "@/lib/homepage";
import { sharedHref } from "@/lib/shared-href";
import HomepageHeader from "../homepage-header";
import { HomepageFooter } from "../homepage-editorial";

import EstateImage from "../estate-image";
import MediaGrid from "./media-grid";
import home from "../homepage.module.css";
import styles from "./detail.module.css";

const loadEstate = cache(getEstateDetail);
type Props = {params:Promise<{slug:string}>};
type Detail = NonNullable<Awaited<ReturnType<typeof getEstateDetail>>>;

async function requestedEstate(params: Props["params"]) {
  await connection();
  const { slug:id } = await params;
  const estate = typeof id === "string" && await loadEstate(id);
  if (!estate) notFound();
  return estate;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const {card,heroImage,seo:fields}=await requestedEstate(params);
  return seo(card.detailHref,card.title+" | Vestage Limited",card.summary,heroImage.url,fields);
}

const icons = {
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  tag: "M3 3h9l9 9-9 9-9-9zM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  measure: "M3 16 16 3q2-2 4 0l1 1q2 2 0 4L8 21l-6 1zM14 5l5 5M4 16l4 4M6 12l-4-4 6-6 4 4M12 18l4 4 6-6-4-4M6 6l2 2M16 16l2 2",
  ruler: "M3 3h18v5H8v13H3zM7 3v2m4-2v2m4-2v2M3 11h2m-2 4h2",
  check: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 12l3 3 5-6",
  phone: "M5 3h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 3-5 2Q5 18 3 7q-1-4 2-4z",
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

function PlotPrice({estate, value}:{estate:Detail; value?:string}) {
  const price=value?.trim() || estate.labels.request;
  if (price.toLowerCase()!==estate.labels.request.toLowerCase() && !/^price on request[.]?$/i.test(price)) return price;
  return <a className={styles.requestPrice} href={estate.contactHref}>{price}</a>;
}

function EstateSummary({estate}:{estate:Detail}) {
  const {card,labels,summaryPlan}=estate;
  const ask=<a href={estate.contactHref}>{labels.missing}</a>;
  return <dl className={styles.overview} aria-label="Estate summary">
    <div><dt>{labels.document}</dt><dd>{card.tenure || ask}</dd></div>
    <div><dt>{labels.starting}</dt><dd>{card.availability==="sold-out" ? labels.sold : estate.price || labels.request}</dd></div>
    <div><dt>{labels.plan}</dt><dd>{summaryPlan || labels.missing}</dd></div>
    <div><dt>{labels.brochure}</dt><dd>
      <Brochure slug={card.id} title={card.title} label={labels.brochure} trigger={labels.brochureTrigger} submitLabel={labels.brochureSubmit} ready={estate.brochure}/></dd></div>
  </dl>;
}

function EnquiryCard({ estate }: { estate: Detail }) {
  const { card, price, priceNote, phone, action, labels } = estate;
  const sold = card.availability === "sold-out";
  return <aside className={styles.sidebar} aria-label="Estate price and enquiries">
    <div className={styles.price}><span>{sold ? labels.availability : labels.price}</span>
      <strong>{sold ? labels.sold : price || labels.request}</strong>
      {priceNote && <small>{priceNote}</small>}
    </div>
    <dl className={styles.facts}>{([
      ["location",labels.location,card.location], ["ruler",labels.area,card.area],
      ["about",labels.tenure,card.tenure], ["tag",labels.status,card.status],
    ] as const).map(([icon,label,value]) => value && <div key={icon}>
      <dt><Icon name={icon}/>{label}</dt>
      <dd data-availability={icon==="tag" ? card.availability : undefined}>{value}</dd>
    </div>)}</dl>
    {estate.installments && <p className={styles.payment}><Icon name="check"/>{estate.installments}</p>}
    <div className={styles.actions}>
      {action && <a href={sharedHref(action.href, true)}>{action.label} <span aria-hidden="true"><Arrow/></span></a>}
      {phone && <a href={"tel:" + phone.replace(/[^\d+]/g, "") }><Icon name="phone"/>{labels.call}</a>}
    </div>
  </aside>;
}

async function Listing({ params }: Props) {
  const estate = await requestedEstate(params);
  const { card, portfolio, labels } = estate;
  const media = [
    ...(estate.gallery.length || estate.tour ? [{label:estate.headings.gallery, content:<>
      {estate.gallery.length>0 && <MediaGrid labels={labels} images={estate.gallery} label={estate.headings.gallery}/>}
      {estate.tour && (/\.(mp4|webm)(\?|$)/i.test(estate.tour)
        ? <video className={styles.tour} controls preload="none" poster={estate.heroImage.url} src={estate.tour} aria-label={estate.headings.tour}/>
        : <a className={styles.textLink} href={estate.tour}>{labels.watch} <Arrow diagonal/></a>)}
    </>}] : []),
    ...(estate.plan ? [{label:estate.headings.plan, content:<MediaGrid labels={labels} images={[estate.plan]} label={estate.headings.plan} captions sizes="(max-width:1023px) 95vw, 800px"/>}] : []),
    ...(estate.banners.length ? [{label:estate.headings.banners, content:<MediaGrid labels={labels} images={estate.banners} label={estate.headings.banners} download/>}] : []),
  ];
  return <div className={home.page}>
    <HomepageHeader solidTop header={portfolio.header} onPortfolio darkHero />
    <Breadcrumb section="estates" path={card.detailHref} title={card.title}/>
    <Schema data={{"@type":"RealEstateListing",name:card.title,description:card.summary,url:absolute(card.detailHref),image:absolute(estate.heroImage.url),about:{"@type":"Place",name:card.title,address:card.location}}}/>
    <main id="main-content" tabIndex={-1} className={styles.main}>
      <section className={styles.hero}>
        <EstateImage image={estate.heroImage} sizes="100vw" eager />
        <div className={styles.heroInner}>
          <div className={styles.badges}>
            {card.status && <span className={styles.status} data-stock={card.availability}>{card.status}</span>}
            {card.concept && <span className={styles.concept}>{labels.concept}</span>}
          </div>
          <h1>{card.title}</h1>
          {card.location && <p><Icon name="location" />{card.location}</p>}
        </div>
      </section>
      <EstateSummary estate={estate}/>
      <div className={styles.layout}>
        <Reveal>
          {(estate.paragraphs.length>0||estate.note) && <DetailSection title={estate.headings.about} icon="about">
            {estate.paragraphs.map((p,i) => <p key={i}>{p}</p>)}
            {estate.note && <div className={styles.note}><strong>{labels.note}</strong><p>{estate.note}</p></div>}
          </DetailSection>}
          {estate.features.length > 0 && <DetailSection title={estate.headings.features} icon="feature">
            <ul className={styles.features}>{estate.features.map((feature,i) => {
              const url=estate.featureIcons[i]?.url || estate.featureUrls[i];
              return <li key={i}><span aria-hidden="true">
                {url ? <EstateImage image={{url,alt:""}} sizes="24px"/> : <FeatureIcon name={feature}/>}
              </span>{feature}</li>;
            })}</ul>
          </DetailSection>}
          <section className={styles.plotOptions}>
            <h2><Icon name="measure"/>{estate.headings.sizes}</h2>
            {estate.sizes.length ? <dl className={styles.sizes}>{estate.sizes.map((row,i) => {
              const [size, description] = row.split("|", 2);
              return <div key={i}><dt>{size.trim().replace(/(\d)\s*(?:m²|m2|sqm)$/i,"$1sqm")}</dt><dd><PlotPrice estate={estate} value={description}/></dd></div>;
            })}</dl> : <p>{estate.sizesEmpty}</p>}
            {estate.deposit && <p>{estate.deposit}</p>}
            {estate.payment && <p>{estate.payment}</p>}
          </section>
          {estate.prototypes.length > 0 && <DetailSection title={estate.headings.prototypes} icon="plan">
            <MediaGrid labels={labels} images={estate.prototypes} label={estate.headings.prototypes} captions />
          </DetailSection>}
          {media.length>0 && <MediaSwitcher items={media}/>}
          {estate.mapEmbed && <DetailSection title={estate.headings.map} icon="location">
            <iframe className={styles.map} loading="lazy" title={card.title + " location"}
              src={estate.mapEmbed} />
            <a className={styles.textLink} href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(estate.coordinates || card.location || card.title)}>{labels.directions} <Arrow diagonal/></a>
          </DetailSection>}
        </Reveal>
        <EnquiryCard estate={estate} />
      </div>
      {estate.acquisition && <Acquisition acquisition={estate.acquisition} />}
    </main>
    <HomepageFooter header={portfolio.header} footer={portfolio.footer} onPortfolio />
  </div>;
}

export default function EstatePage(props: Props) {
  return <Suspense fallback={<EstateLoading />}>
    <Listing {...props} />
  </Suspense>;
}
