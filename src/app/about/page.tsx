import Arrow from "@/app/arrow";
import {seo} from "@/lib/seo";
import { Team } from "../homepage-sections";
import { cacheLife,cacheTag } from "next/cache";
import { getAboutPage } from "@/lib/homepage";
import HomepageHeader from "../homepage-header";
import { HomepageFooter } from "../homepage-editorial";
import EstateImage from "../estate-image";
import home from "../homepage.module.css";
import s from "./about.module.css";

export function generateMetadata() {return seo("/about","About Vestage Limited","Discover our approach to estate development and property ownership in Abuja.");}

function AboutIcon({index}: {index:number}) {
  const paths = [
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 2v5m0 10v5M2 12h5m10 0h5M10 12h4m-2-2v4",
    "M2 12Q12-4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
    "M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM8 12l3 3 5-6",
    "M6 2h12q4 0 4 4v12q0 4-4 4H6q-4 0-4-4V6q0-4 4-4ZM6 15l4-4 3 3 5-5m-4 0h4v4",
    "M3 9 12 2l9 7v10q0 3-3 3H6q-3 0-3-3ZM9 15q3 3 6 0",
  ];
  return <span className={s.icon}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"><path d={paths[index]}/></svg></span>;
}

export default function AboutPage() { return <Content/>; }
async function Content() {
  "use cache";
  cacheTag("vestage-content");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  const page = await getAboutPage();
  return <div className={home.page}><HomepageHeader header={page.header} darkHero onPortfolio />
    <main id="main-content" tabIndex={-1} className={s.about}>
      <header className={s.hero}>
        <div className={s.copy}><p className={s.label}>{page.label}</p><h1 data-size={page.headingSize}>{page.headline}</h1>
          <p className={s.intro} data-size={page.descriptionSize}>{page.intro}</p>

        </div>
        <figure><EstateImage image={page.image} sizes="(max-width: 720px) 90vw, 48vw" eager />
          {page.image.placeholder && <figcaption>Architectural concept</figcaption>}
        </figure>
      </header>
      <section className={s.story}><h2>{page.storyTitle}</h2><p>{page.story}</p>          {page.link && <a href={page.link.href}>{page.link.label} <span aria-hidden="true"><Arrow diagonal/></span></a>}
        <div className={s.photos}>{page.collection.map((image,i)=><figure key={i}><EstateImage image={image} sizes="(max-width: 720px) 30vw, 22vw" />{image.placeholder && <figcaption>Concept image</figcaption>}</figure>)}</div></section>
      <section className={s.purpose}>{[[page.mission_title,page.mission],[page.vision_title,page.vision]].map(([title,copy],i)=><article key={i}><AboutIcon index={i}/><h2>{title}</h2><p>{copy}</p></article>)}</section>
      <section className={s.principles}><h2>{page.principlesTitle}</h2><p>{page.reasons_intro}</p><div>{page.principles.map((item,i)=><article key={i}><AboutIcon index={i+2}/>
        <h3>{item.title}</h3><p>{item.body}</p></article>)}</div></section>
      <Team team={page.team} />
      <section className={s.contact}><h2>{page.contact_title}</h2><p>{page.contact_copy}</p>{page.contactLink && <a href={page.contactLink.href}>{page.contactLink.label} <Arrow diagonal/></a>}</section>
    </main><HomepageFooter header={page.header} footer={page.footer} onPortfolio /></div>;
}
