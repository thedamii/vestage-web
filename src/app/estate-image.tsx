"use client";
import Image from "next/image";
import type { EstateMedia } from "@/lib/estate-catalog";

export default function EstateImage({ image, sizes,className, eager = false, loading = eager ? "eager" : "lazy" }: {
  image: EstateMedia; className?:string; sizes: string; eager?: boolean; loading?: "lazy" | "eager";
}) {
  if (image.url.startsWith("/") && !image.url.startsWith("/estates/amber-media/") && !image.url.startsWith("/estates/everstead-media/")) {
    return <Image className={className} src={image.url} alt={image.alt} sizes={sizes} fill loading={loading}
      fetchPriority={eager ? "high" : undefined} style={{ objectFit: "cover" }} />;
  }
  // WordPress media can use a CDN host chosen by the editor.
  // eslint-disable-next-line @next/next/no-img-element
  return <img sizes={image.srcSet ? sizes : undefined} srcSet={image.srcSet}
    onError={({currentTarget:img})=>{
      // Retry the original if a WordPress-generated rendition was removed.
      if(img.hasAttribute("srcset")) {
        img.removeAttribute("srcset");
        img.src=image.url;
      }
    }} className={className} src={image.url} alt={image.alt} loading={loading} fetchPriority={eager ? "high" : undefined}
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />;
}
