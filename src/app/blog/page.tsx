import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getBlogPage } from "@/lib/homepage";
import HomepageHeader from "../homepage-header";
import { HomepageFooter, JournalCard } from "../homepage-editorial";
import home from "../homepage.module.css";
import s from "./blog.module.css";

export const metadata = { title: "Journal & Insights | Vestage Limited" };
type Params = Promise<Record<string,string | string[] | undefined>>;

async function Archive({searchParams}:{searchParams:Params}) {
  await connection();
  const [data, query] = await Promise.all([getBlogPage(), searchParams]);
  const posts = data.archive ?? [];
  const base = new URLSearchParams();
  for (const key of ["category","tag","month"]) {
    const value = query[key];
    if (typeof value === "string" && value) base.set(key,value);
  }
  function href(key:string, value:string) {
    const next = new URLSearchParams(base);
    if (value) next.set(key,value); else next.delete(key);
    return "/blog" + (next.size ? "?" + next.toString() : "");
  }
  const terms = (key:"categories"|"tags") => Array.from(new Map(posts.flatMap(p => p[key].map(t => [t.slug,t.name] as const)))).sort((a,b)=>a[1].localeCompare(b[1]));
  const categories = terms("categories"), tags = terms("tags");
  const months = [...new Set(posts.map(p=>p.date.slice(0,7)).filter(Boolean))];
  const matches = posts.filter(p=>(!base.has("category") || p.categories.some(t=>t.slug===base.get("category"))) &&
    (!base.has("tag") || p.tags.some(t=>t.slug===base.get("tag"))) && (!base.has("month") || p.date.startsWith(base.get("month")!)));
  const pages = Math.max(1,Math.ceil(matches.length/9));
  const current = Math.min(pages,Math.max(1,Math.floor(Number(query.page)) || 1));
  function filter(key:string,value:string,label:string) {
    const selected = base.get(key)===value;
    return <Link key={value} aria-current={selected ? "true":undefined} href={href(key,selected ? "" : value)}>{label}</Link>;
  }
  return <div className={home.page}><HomepageHeader header={data.header} onPortfolio/>
    <main className={s.main}>
      <header className={s.hero}><div><small>Vestage Journal &amp; Insights</small><h1>{data.title}</h1><p>{data.summary}</p><Link href="/estates">Explore Estates ↗</Link></div></header>
      <nav className={s.bar} aria-label="Article categories"><div><Link href="/blog" aria-current={!base.size ? "true":undefined}>All insights</Link>{categories.map(([v,l])=>filter("category",v,l))}</div></nav>
      <div className={s.layout}><section><h2>{base.size ? "Filtered insights" : "All published insights"}</h2>
        {base.size > 0 && <Link href="/blog">Clear filters ×</Link>}
        <div className={s.grid}>{matches.slice((current-1)*9,current*9).map((post,i)=><JournalCard key={post.id} post={post} index={i} readLabel="Read article"/>)}</div>
        {!matches.length && <p>{data.archive === null ? "The journal is temporarily unavailable. Please check back shortly." : base.size ? "No articles match these filters." : "Our first estate insights will appear here soon."}</p>}
        {pages>1 && <nav className={s.paging} aria-label="Article pages">{current>1 && <Link href={href("page",String(current-1))}>← Previous</Link>}<span>{current} / {pages}</span>{current<pages && <Link href={href("page",String(current+1))}>Next →</Link>}</nav>}
      </section><aside>
        <section><h2>Categories directory</h2>{categories.map(([v,l])=>filter("category",v,l))}</section>
        <section><h2>Topics</h2>{tags.map(([v,l])=>filter("tag",v,l))}</section>
        <section><h2>Archives</h2>{months.map(m=>filter("month",m,new Date(m+"-01T12:00:00Z").toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"})))}</section>
        <section className={s.estate}><h2>Explore Abuja estates</h2><p>Compare locations, plot sizes and available layouts.</p><Link href="/estates">Browse estates →</Link></section>
      </aside></div>
      <section className={s.consult}><h2>Have a question about an estate?</h2><p>Ask our team about plots, prices or a public site inspection.</p><Link href="/contact#enquiry">Talk to Vestage →</Link></section>
    </main><HomepageFooter header={data.header} footer={data.footer} onPortfolio/></div>;
}
export default function Blog({searchParams}:{searchParams:Params}) {
  return <Suspense fallback={<div className={home.loading} aria-label="Loading journal"/>}><Archive searchParams={searchParams}/></Suspense>;
}
