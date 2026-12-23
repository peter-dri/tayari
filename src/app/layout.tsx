import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

const SITE_DESCRIPTION =
  "Tayari is an independent coordination service in Kenya for industrial attachments, internships, student project & campus event sponsorships, and passport follow-up.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.tayari.tech"),
  title: { default: "Tayari — Your process, handled.", template: "%s · Tayari" },
  description: SITE_DESCRIPTION,
  keywords: [
    "Tayari",
    "tayari.tech",
    "Kenya industrial attachment",
    "Kenya internship placement",
    "student project sponsorship Kenya",
    "campus event sponsorship Kenya",
    "Kenya passport follow-up",
  ],
  alternates: {
    canonical: "/",
    types: {
      "text/plain": "https://www.tayari.tech/llms.txt",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    type: "website",
    url: "https://www.tayari.tech",
    siteName: "Tayari",
    title: "Tayari — Your process, handled.",
    description: SITE_DESCRIPTION,
    locale: "en_KE",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tayari — Your process, handled.",
    description: SITE_DESCRIPTION,
  },
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION
      ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } }
      : {}),
  },
};

export const viewport: Viewport = {
  themeColor: "#0b3a9c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
