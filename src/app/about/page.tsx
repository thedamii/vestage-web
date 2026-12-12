import { Suspense } from "react";
import loadingStyles from "../home-loader.module.css"
import { connection } from "next/server";
import { getAboutPage } from "@/lib/homepage";
import HomepageHeader from "../homepage-header";
import { HomepageFooter } from "../homepage-editorial";
import EstateImage from "../estate-image";
import home from "../homepage.module.css";
import s from "./about.module.css";

export const metadata = { title: "About Vestage | Vestage Limited" };

async function About() {
  await connection();
  const page = await getAboutPage();
  return <div className={home.page}><HomepageHeader header={page.header} onPortfolio />
    <main className={s.about}>
      <header className={s.hero}>
        <div className={s.copy}><p className={s.label}>{page.label}</p><h1>{page.headline}</h1>
          <p className={s.intro}>{page.intro}</p>

        </div>
        <figure><EstateImage image={page.image} sizes="(max-width: 720px) 90vw, 48vw" eager />
          {page.image.placeholder && <figcaption>Architectural concept</figcaption>}
        </figure>
      </header>
      <section className={s.story}><h2>{page.storyTitle}</h2><p>{page.story}</p>          {page.link && <a href={page.link.href}>{page.link.label} <span aria-hidden="true">↗</span></a>}
        <div className={s.photos}>{page.collection.map((image,i)=><figure key={i}><EstateImage image={image} sizes="(max-width: 720px) 30vw, 22vw" />{image.placeholder && <figcaption>Concept image</figcaption>}</figure>)}</div></section>
      <section className={s.purpose}>{[[page.mission_title,page.mission],[page.vision_title,page.vision]].map(([title,copy],i)=><article key={i}><h2>{title}</h2><p>{copy}</p></article>)}</section>
      <section className={s.principles}><h2>{page.principlesTitle}</h2><p>{page.reasons_intro}</p><div>{page.principles.map((item,i)=><article key={i}>
        <h3>{item.title}</h3><p>{item.body}</p></article>)}</div></section>
      <section className={s.contact}><h2>{page.contact_title}</h2><p>{page.contact_copy}</p>{page.contactLink && <a href={page.contactLink.href}>{page.contactLink.label} ↗</a>}</section>
    </main><HomepageFooter header={page.header} footer={page.footer} onPortfolio /></div>;
}

export default function AboutPage() {
 return(
  <Suspense
    fallback={null}>
    <About />
  </Suspense>
 )
}
