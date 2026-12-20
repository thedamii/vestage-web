import Arrow from "@/app/arrow";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import HomepageHeader from "@/app/homepage-header";
import home from "@/app/homepage.module.css";
import EstateImage from "@/app/estate-image";
import {getSiteHeader} from "@/lib/homepage";
import {seo,Breadcrumb} from "@/lib/seo";
import {getCampaignHero} from "@/lib/campaigns";
import Enquiry from "./enquiry";
import s from "./campaign.module.css";

type Props=PageProps<"/campaigns/[slug]">;
export async function generateMetadata({params}:Props){
  const {slug}=await params;
  const page=await getCampaignHero(slug);
  if(!page) notFound();
  return seo("/campaigns/"+slug,page.headline,page.summary,page.image?.url,page.fields);
}

async function Campaign({params}:Props){
  const {slug}=await params;
  const [page,header]=await Promise.all([getCampaignHero(slug),getSiteHeader()]);
  if(!page) notFound();
  return <div className={home.page}>
    <HomepageHeader solidTop header={header} darkHero onPortfolio/>
    <Breadcrumb section="campaigns" title={page.headline} path={"/campaigns/"+slug}/>
    <main id="main-content" tabIndex={-1} className={s.page}>
      <header className={s.hero}>
        <EstateImage image={page.image||{url:"/homepage/vestage-courtyard-at-dusk.webp",alt:"Architectural concept"}} sizes="100vw" eager/>
        <div className={s.inner}><div className={s.pitch}>
          <small>{page.estateName}</small><h1>{page.headline}</h1><p>{page.summary}</p>
          <a href={page.heroUrl}>{page.heroButton} <Arrow diagonal/></a>
        </div></div>
        {!page.image&&<span className={s.caption}>Architectural concept</span>}
      </header>
      {page.intro&&<div className={s.feature}><p>{page.intro}</p></div>}
      {page.highlights.length>0&&<ul className={s.highlights}>{page.highlights.map((v,i)=><li key={i}><span>0{i+1}</span>{v}</li>)}</ul>}
      {page.sections.map((item,i)=><section key={i} data-reverse={i%2===1} className={s.feature}>
        {item.image&&<figure><EstateImage image={item.image} sizes="(max-width:720px) 90vw, 45vw"/></figure>}
        <div><small>{item.eyebrow}</small>{item.title&&<h2>{item.title}</h2>}<p>{item.text}</p>
          {item.label&&<a href={item.url}>{item.label} <Arrow/></a>}</div>
      </section>)}
      <section id="enquiry" className={s.section}>
        <div><small>{page.estateName}</small><h2>{page.formHeading}</h2><p>{page.formCopy}</p>
        <a href={page.estateHref}>{page.estateLabel} <Arrow diagonal/></a></div>
        <Enquiry key={slug} slug={slug} button={page.button} labels={page.labels}/>
      </section>
    </main>
  </div>;
}
export default function CampaignPage(props:Props){
  return <Suspense fallback={<p role="status">Loading campaign…</p>}><Campaign {...props}/></Suspense>;
}
