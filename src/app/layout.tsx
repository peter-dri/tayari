import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.tayari.tech"),
  title: { default: "Tayari — Your process, handled.", template: "%s · Tayari" },
  description:
    "Attachments, internships, sponsors and passport follow-up, coordinated for you.",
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
