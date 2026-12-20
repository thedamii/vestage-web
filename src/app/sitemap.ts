import type {MetadataRoute} from "next";
import {absolute} from "@/lib/seo";
import {cmsRead} from "@/lib/cms";
import {getEstatesPortfolio} from "@/lib/homepage";

async function links(type:"posts"|"campaigns",prefix:string){
  const urls:MetadataRoute.Sitemap=[];
  if(!process.env.WORDPRESS_URL) return urls;
  for(let page=1; ;page++){
    const res=await cmsRead(`/wp-json/wp/v2/${type}?status=publish&per_page=100&page=${page}&_fields=slug,modified_gmt,content.protected&vestage=1`);
    for(const post of res.body){
      if(post.slug && post.slug!=="hello-world"&&!post.content?.protected)
        urls.push({url:absolute(prefix+post.slug),lastModified:post.modified_gmt?post.modified_gmt+"Z":undefined});
    }
    if(page>=res.pages) break;
  }
  return urls;
}
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const [portfolio,posts,campaigns]=await Promise.all([getEstatesPortfolio(),links("posts","/blog/"),links("campaigns","/campaigns/").catch(()=>[])]);
  return [...["/","/about","/contact","/team","/services","/blog","/estates",...portfolio.cards.map(c=>c.detailHref)].map(path=>({url:absolute(path)})),...posts,...campaigns];
}
