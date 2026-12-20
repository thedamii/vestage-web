import { Suspense } from "react";
import { readSitePages } from "@/lib/homepage";
import {Schema,origin} from "@/lib/seo";
import SiteTools,{Measurement} from "./site-tools";
async function Tools(){
  const {company}=await readSitePages();
  return <><Schema data={{"@type":"RealEstateAgent",name:company.name||"Vestage Limited",url:origin,logo:origin+"/brand/vestage-green.png",telephone:company.phone,email:company.email,address:company.address,sameAs:[company.facebook,company.instagram,company.linkedin].filter(Boolean)}}/>
    <SiteTools config={company}/>
    {(company.ga4||company.gtm||company.ads||company.pixel)&&<Measurement/>}</>;
}

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const siteFont = Inter({
  variable: "--font-site",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vestage Limited | Real Estate",
  description: "Discover Vestage estates in Abuja and enquire about plots, prices and public site inspections.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${siteFont.variable} h-full antialiased`}
    >
      <head><link rel="preconnect" href="https://cms.vestagelimited.com" /></head>
      <body id="top" className="min-h-full flex flex-col"><a href="#main-content" className="skipLink">Skip to content</a>{children}<Suspense fallback={null}><Tools/></Suspense></body>
    </html>
  );
}
