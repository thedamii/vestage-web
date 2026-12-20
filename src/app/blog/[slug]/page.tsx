import Arrow from "@/app/arrow";
import {seo,absolute,Breadcrumb,Schema} from "@/lib/seo";
import ArticleTools from "./article-tools";
import Newsletter from "../../newsletter";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import sanitizeHtml from "sanitize-html";
import { getJournalArticle } from "@/lib/homepage";
import HomepageHeader from "../../homepage-header";
import { HomepageFooter } from "../../homepage-editorial";
import EstateImage from "../../estate-image";
import home from "../../homepage.module.css";
import CommentForm from "./comment-form";
import s from "./article.module.css";

type Props = { params: Promise<{slug:string}> };
const loadArticle = cache(getJournalArticle);

export async function generateMetadata({params}: Props) {
  const article = await loadArticle((await params).slug);
  if (!article) notFound();
  const {post}=article; return seo(post.href,post.title+" | Vestage Limited",post.excerpt,post.image?.url,post.seo);
}

async function Article({params}: Props) {
  await connection();
  const article = await loadArticle((await params).slug);
  if (!article) notFound();
  const {post, header, footer} = article;
  const html = sanitizeHtml(post.html, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "figure", "figcaption", "details", "summary"],
    allowedAttributes: {
      a: ["href", "title"], img: ["src","alt","width","height","loading"],
      "*": ["id"], td: ["colspan","rowspan"], th: ["scope","colspan","rowspan"],
    },
  });

  return <div className={home.page}>
    <HomepageHeader header={header} onPortfolio />
    <main id="main-content" tabIndex={-1} className={s.main}>
      <article>
        <Breadcrumb section="blog" title={post.title} path={post.href}/>
        <Schema data={{"@type":"BlogPosting",headline:post.title,description:post.excerpt,url:absolute(post.href),image:post.image?.url,datePublished:post.date,author:{"@type":"Organization",name:post.author||"Vestage Limited"}}}/>
        <ArticleTools title={post.title}/>
        <header className={s.heading}>
          <Link href="/blog">← Journal &amp; Insights</Link>
          <h1>{post.title}</h1>
          <div className={s.meta}>
            {post.author && <span>{post.author}</span>}
            {post.date && <time dateTime={post.date}>{new Date(post.date).toLocaleDateString("en-GB",{dateStyle:"long",timeZone:"UTC"})}</time>}
            {post.minutes && <span>{post.minutes} min read</span>}
          </div>
        </header>
        {post.image && <figure className={s.cover}><EstateImage image={post.image} sizes="(max-width: 1080px) 92vw, 1000px" eager /></figure>}
        <div id="reading-content" className={s.body} dangerouslySetInnerHTML={{__html:html}} />
        <nav className={s.topics} aria-label="Related topics">
          {post.categories.map(term => <Link key={term.slug} href={{pathname:"/blog",query:{category:term.slug}}}>{term.name}</Link>)}
          {post.tags.map(term => <Link key={"tag-"+term.slug} href={{pathname:"/blog",query:{tag:term.slug}}}>#{term.name}</Link>)}
        </nav>
        <section className="articleSubscribe"><h2>Estate updates by email</h2><Newsletter {...article.newsletter}/></section>
        <section className={s.comments}>
          <h2>Comments</h2>
          {article.comments === null && <p>Comments are temporarily unavailable.</p>}
          {article.comments?.map(comment => <div key={comment.id}>
            <strong>{comment.name}</strong> <time dateTime={comment.date}>{comment.date}</time>
            <p>{comment.body}</p>
          </div>)}
          {post.commentsOpen ? <CommentForm postId={post.id} /> : <p>Comments are closed.</p>}
        </section>
      </article>
      <aside className={s.sidebar}>
        <h2>More from the journal</h2>
        {article.recent.map(item => <Link key={item.id} href={item.href}>
          {item.image && <figure><EstateImage image={item.image} sizes="280px" /></figure>}
          {item.title}
        </Link>)}
        <Link href="/blog">Browse all articles <Arrow/></Link>
      </aside>
    </main>
    <HomepageFooter header={header} footer={footer} onPortfolio />
  </div>;
}

export default function PostPage({params}: Props) {
  return <Suspense fallback={null}><Article params={params}/></Suspense>;
}
