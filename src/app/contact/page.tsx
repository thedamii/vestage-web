import Arrow from "@/app/arrow";
import {seo} from "@/lib/seo";
import SocialLinks from "../social-links";
import { cacheLife,cacheTag } from "next/cache";
import { getContactPage } from "@/lib/homepage";
import HomepageHeader from "../homepage-header";
import { HomepageFooter } from "../homepage-editorial";
import EstateImage from "../estate-image";
import ContactForm from "./contact-form";
import home from "../homepage.module.css";
import s from "./contact.module.css";

export function generateMetadata() {return seo("/contact","Contact Vestage Limited","Request current plot prices, book a site inspection or speak with our Abuja property team.");}

// Keep Next's URL-dependent page props out of the cache key.
export default function ContactPage() {
  return <ContactContent />;
}

async function ContactContent() {
  "use cache";
  cacheTag("vestage-content");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  const page = await getContactPage();
  const phone = page.phone && <a href={"tel:" + page.phone.replace(/[^+\d]/g, "")}>{page.phone}</a>;
  const secondPhone = page.footer.secondPhone && <a href={"tel:" + page.footer.secondPhone.replace(/[^+0-9]/g, "")}>{page.footer.secondPhone}</a>;
  const email = page.email && <a href={"mailto:" + page.email}>{page.email}</a>;
  const offices = [
    ["⌖", "Head office", page.address || "Ask our team for directions before your visit."],
    ["◇", "Branch visits", page.branch || "Arrange a meeting through our property team."],
    ["◷", "Office hours", page.hours || "Please confirm a time before travelling."],
    ["✉", "Reach us", <div key="contact">{email}{phone}{secondPhone}{!email && !phone && !secondPhone && "Contact details coming soon."}</div>],
  ] as const;
  return <div className={home.page}><HomepageHeader header={page.header} darkHero onPortfolio />
    <main id="main-content" tabIndex={-1} className={s.contact}><section className={s.hero}>
      <EstateImage image={page.image} sizes="100vw" eager />
      <div className={s.wrap}><div className={s.lead}><span className={s.badge}>Property enquiries</span>
        <h1>{page.title}</h1><p>{page.intro}</p><div className={s.buttons}><a className={s.primary} href="#enquiry">Enquire about an estate <Arrow/></a>
        <a className={s.secondary} href={phone ? phone.props.href : "#enquiry"}>{phone ? "Call our team" : "Request a call"}</a></div>
        <div className={s.stats}>{[[page.estates.length,"Estate profiles"],["FCT","Abuja"],["1:1","Property guidance"]].map(([n,label]) => <div key={label}><strong>{n}</strong><small>{label}</small></div>)}</div></div>
      <div className={s.cards} aria-hidden="true"><div><b>▤　 Estate portfolio</b><small>Explore the collection</small><i /></div><div><b>⌖　 Estate locations</b><small>Abuja, Federal Capital Territory</small></div><div><b>◷　 Estate inspections</b><small>Open to the public</small></div></div></div>
      <a className={s.scroll} href="#enquiry">Scroll ↓</a></section>
    <section id="enquiry" className={s.enquiry}><div className={s.panel}><div className={s.details}><span className={s.badge}>Client relations</span>
      <h2>{page.formTitle}</h2><p>{page.formIntro}</p><p>For inspections, our team will confirm your preferred time.</p>{(phone || secondPhone) && <div><small>{phone && secondPhone ? "Direct lines" : "Direct line"}</small>{phone}{secondPhone}</div>}{email && <div><small>Email enquiries</small>{email}</div>}</div>
      <ContactForm estates={page.estates} email={page.email} /></div></section>
    <section className={s.office}><h2>{page.officeTitle}</h2><p>{page.officeIntro}</p>
      <SocialLinks links={page.footer.socials} />
      <div className={s.grid}>{offices.map(([icon,title,body]) => <article key={title}><span aria-hidden="true">{icon}</span><h3>{title}</h3><div>{body}</div></article>)}</div>
      {page.address && <iframe className={s.map} title="Vestage head office map" loading="lazy" referrerPolicy="no-referrer" src={"https://maps.google.com/maps?output=embed&q=" + encodeURIComponent(page.address)} />}</section>
    </main><HomepageFooter header={page.header} footer={page.footer} onPortfolio /></div>;
}
