import type { Metadata } from "next";
import { readHomepageImage,readSitePages } from "./homepage";

export const origin=new URL(process.env.SITE_URL || "https://vestagelimited.com").origin;
export function absolute(path:string){return new URL(path,origin).href;}
export async function seo(path:string,title:string,summary:string,image?:string,overrides?:Record<string,unknown>):Promise<Metadata>{
  const {company,pageSeo}=await readSitePages();
  const slug=path==="/"?"home":path==="/blog"?"journal":path.slice(1);
  const fields=overrides || pageSeo[slug] || {};
  const name=String(fields.vestage_seo_title||title);
  const description=String(fields.vestage_seo_description||summary||company.seo_description||"Explore Vestage Limited estates and arrange a site inspection in Abuja.");
  const cover=fields.vestage_seo_image;
  const custom=typeof cover==="string"?cover:typeof cover==="object"&&cover&&"url" in cover?String(cover.url):(await readHomepageImage(cover))?.url;
  const images=[absolute(custom||image||company.share_image||"/homepage/vestage-courtyard-at-dusk.webp")];
  return {title:name,description,alternates:{canonical:absolute(path)},
    verification:company.google_verification?{google:company.google_verification}:undefined,
    openGraph:{type:path.startsWith("/blog/")?"article":"website",siteName:company.name||"Vestage Limited",url:absolute(path),title:name,description,images},
    twitter:{card:"summary_large_image",title:name,description,images}};
}
export function Schema({data}:{data:object}){
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org",...data}).replace(/</g,"\\u003c")}}/>;
}
export function Breadcrumb({section,title,path}:{section:"blog"|"estates"|"campaigns";title:string;path:string}){
  const links=[["Home","/"],...(section==="campaigns"?[]:[[section==="blog"?"Journal":"Estates","/"+section]]),[title,path]];
  return <Schema data={{"@type":"BreadcrumbList",itemListElement:links.map(([name,url],i)=>({"@type":"ListItem",position:i+1,name,item:absolute(url)}))}}/>;
}
