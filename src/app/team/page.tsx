import Arrow from "@/app/arrow";
import {seo} from "@/lib/seo";
import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { getTeamPage } from "@/lib/homepage";
import EstateImage from "../estate-image";
import HomepageHeader from "../homepage-header";
import { HomepageFooter } from "../homepage-editorial";
import home from "../homepage.module.css";
import s from "./team.module.css";

export function generateMetadata() {return seo("/team","Our team | Vestage Limited","Meet the people behind Vestage’s estates and property services.");}

async function Directory() {
  "use cache";
  cacheTag("vestage-content");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  const page = await getTeamPage();
  return <div className={home.page}>
    <HomepageHeader header={page.header} onPortfolio />
    <main id="main-content" tabIndex={-1} className={s.main}>
      <header className={s.intro}><span className={s.badge}>{page.eyebrow}</span><h1>{page.title}</h1><p>{page.intro}</p></header>
      <ul className={s.grid}>{page.members.map((member, i) => <li key={i}>
        <figure><EstateImage image={member.portrait} eager={i === 0} sizes="(max-width:639px) 90vw, (max-width:1023px) 45vw, 284px" />
          {member.portrait.placeholder && <figcaption>Illustrative portrait</figcaption>}
        </figure>
        <h2>{member.name}</h2><p>{member.role}</p>
        <div className={s.links}>
          {(member.email || page.footer.email) && <a href={"mailto:" + (member.email || page.footer.email)} aria-label={member.email ? "Email " + member.name : "Email the Vestage team"}>✉</a>}
          {member.phone && <a href={"tel:" + member.phone.replace(/[^+\d]/g,"")} aria-label={"Call " + member.name}>✆</a>}
        </div>
      </li>)}</ul>
      {page.enquiryLink && <aside className={s.enquiry}><span className={s.badge}>{page.enquiryEyebrow}</span><h2>{page.enquiryTitle}</h2><p>{page.enquiryIntro}</p><div className={s.actions}><a href={page.enquiryLink.href}>{page.enquiryLink.label} <span aria-hidden="true"><Arrow diagonal/></span></a>{page.footer.phone && <a href={"tel:" + page.footer.phone.replace(/[^+\d]/g,"")}>{page.callLabel}</a>}</div></aside>}
    </main>
    <HomepageFooter header={page.header} footer={page.footer} onPortfolio />
  </div>;
}

export default function TeamPage() {
  return <Suspense fallback={null}><Directory /></Suspense>;
}
