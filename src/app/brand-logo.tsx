export default function BrandLogo({ src, className }: { src: string; className?: string }) {
  // The enclosing home link supplies the accessible name for both colour variants.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className={className} width={1105} height={892} />;
}
