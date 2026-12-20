import {cacheLife,cacheTag} from "next/cache";

// Only successful public GETs enter the shared cache. Private writes never use it.
export async function cmsRead(path:string) {
  "use cache";
  cacheTag("vestage-content");
  cacheLife({stale:30,revalidate:60,expire:86400});
  const base=process.env.WORDPRESS_URL;
  if(!base) throw new Error("WordPress is not configured");
  const url=new URL(path,base);
  if(url.origin!==new URL(base).origin) throw new Error("Invalid CMS origin");
  for(let attempt=0; ; attempt++){
    try{
      const response=await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(12000)});
      if(response.status===404 && path==="/wp-json/vestage/v1/journal-index") return {body:null,pages:1};
      if(!response.ok){
        if(attempt===0 && [502,503,504].includes(response.status)) continue;
        throw new Error(`WordPress HTTP ${response.status} for ${url.pathname}`);
      }
      return {body:await response.json(),pages:Number(response.headers.get("X-WP-TotalPages")||1)};
    }catch(error){
      if(attempt || !(error instanceof TypeError || (error instanceof Error && error.name==="TimeoutError"))) throw error;
    }
  }
}
