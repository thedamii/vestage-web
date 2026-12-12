import Image from "next/image";
import type { EstateMedia } from "@/lib/estate-catalog";

export default function EstateImage({ image, sizes, eager = false, loading = eager ? "eager" : "lazy" }: {
  image: EstateMedia; sizes: string; eager?: boolean; loading?: "lazy" | "eager";
}) {
  if (image.url.startsWith("/")) {
    return <Image src={image.url} alt={image.alt} sizes={sizes} fill loading={loading}
      fetchPriority={eager ? "high" : undefined} style={{ objectFit: "cover" }} />;
  }
  // WordPress media can use a CDN host chosen by the editor.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image.url} alt={image.alt} loading={loading} fetchPriority={eager ? "high" : undefined}
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />;
}
