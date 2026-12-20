import Arrow from "@/app/arrow";
import {seo} from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getBlogPage } from "@/lib/homepage";
import HomepageHeader from "../homepage-header";
import { HomepageFooter, JournalCard } from "../homepage-editorial";
import portfolio from "../estates/portfolio.module.css";
import home from "../homepage.module.css";
import s from "./blog.module.css";

export function generateMetadata() {return seo("/blog","Journal & Insights | Vestage Limited","Read the latest property insights, area guides and practical advice for inspecting estates.");}
type Params = Promise<Record<string,string | string[] | undefined>>;

async function Archive({searchParams}:{searchParams:Params}) {
  await connection();
  const query=await searchParams;
  const base = new URLSearchParams();
  for (const key of ["category","tag","month","q"]) {
    const value = query[key];
    if (typeof value === "string" && value) base.set(key,value);
  }
  function href(key:string, value:string) {
    const next = new URLSearchParams(base);
    if (value) next.set(key,value); else next.delete(key);
    return "/blog" + (next.size ? "?" + next.toString() : "");
  }
  const current=Math.min(100000,Math.max(1,Math.floor(Number(query.page))||1));
  const data=await getBlogPage(base,current);
  const visible=data.archive?.articles??[];
  const terms=(key:"category"|"post_tag")=>data.archive?.index[key].map(t=>[t.slug,t.name])??[];
  const categories=terms("category"), tags=terms("post_tag");
  const months=data.archive?.index.months??[];
  const pages=data.archive?.pages??1;
  const spotlight = !base.size && current === 1 ? visible[0] : undefined;
  function filter(key:string,value:string,label:string) {
    const selected = base.get(key)===value;
    return <Link key={value} aria-current={selected ? "true":undefined} href={href(key,selected ? "" : value)}>{label}</Link>;
  }
  return <div className={home.page}><HomepageHeader solidTop header={data.header} darkHero onPortfolio/>
    <main id="main-content" tabIndex={-1} className={s.main}>
      <header className={s.hero}><div><small>Vestage Journal &amp; Insights</small><h1>{data.title}</h1><p>{data.summary}</p><Link href="/estates">Explore Estates <Arrow diagonal/></Link></div></header>
      <nav className={s.bar} aria-label="Article categories"><div><Link href="/blog" aria-current={!base.size && current===1 ? "true":undefined}>All insights</Link>{categories.map(([v,l])=>filter("category",v,l))}</div></nav>
      <div className={s.layout}><section>
        <form className={s.search} action="/blog" role="search">
          {["category","tag","month"].map(key => base.has(key) && <input key={key} type="hidden" name={key} value={base.get(key)!} />)}
          <input aria-label="Search articles, topics or authors" type="search" name="q" defaultValue={base.get("q") ?? ""} placeholder="Search articles, topics or authors" />
          <button>Search</button>
        </form>
        {spotlight && <div className={s.spotlight}><h2>Latest insight</h2><JournalCard post={spotlight} index={0} readLabel="Read article"/></div>}
        <h2>{base.size ? "Filtered insights" : "All published insights"}</h2>
        {base.size > 0 && <Link href="/blog">Clear filters ×</Link>}
        <div className={s.grid}>{visible.slice(spotlight ? 1 : 0).map((post,i)=><JournalCard key={post.id} post={post} index={i} readLabel="Read article"/>)}</div>
        {!visible.length && <p>{data.archive === null ? "The journal is temporarily unavailable. Please check back shortly." : base.size ? "No articles match these filters." : "Our first estate insights will appear here soon."}</p>}
        {pages>1 && <nav className={s.paging} aria-label="Article pages">{current>1 && <Link href={href("page",String(current-1))}>← Previous</Link>}<span>{current} / {pages}</span>{current<pages && <Link href={href("page",String(current+1))}>Next <Arrow/></Link>}</nav>}
      </section><aside>
        {categories.length > 0 && <section><h2>Categories directory</h2>{categories.map(([v,l])=>filter("category",v,l))}</section>}
        {tags.length > 0 && <section><h2>Topics</h2>{tags.map(([v,l])=>filter("tag",v,l))}</section>}
        {months.length > 0 && <section><h2>Archives</h2>{months.map(m=>filter("month",m,new Date(m+"-01T12:00:00Z").toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"})))}</section>}
        <section className={s.estate}><h2>Explore Abuja estates</h2><p>Compare locations, plot sizes and available layouts.</p><Link href="/estates">Browse estates <Arrow/></Link></section>
      </aside></div>
      <section className={portfolio.enquiry}>
        <div className={portfolio.enquiryPanel}>
          <div><h2>Have a question about an estate?</h2><p>Ask our team about plots, prices or a public site inspection.</p></div>
          <div className={portfolio.actions}>
            <Link className={portfolio.button} href="/contact#enquiry">Talk to Vestage <Arrow/></Link>
            {data.footer.phone && <a href={"tel:" + data.footer.phone.replace(/[^+0-9]/g,"")}>Call an agent</a>}
          </div>
        </div>
      </section>
    </main><HomepageFooter header={data.header} footer={data.footer} onPortfolio/></div>;
}
export default function Blog({searchParams}:{searchParams:Params}) {
  return <Suspense fallback={null}><Archive searchParams={searchParams}/></Suspense>;
}
