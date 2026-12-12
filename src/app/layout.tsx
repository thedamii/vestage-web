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
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
