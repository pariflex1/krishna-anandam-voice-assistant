import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import { brandAssets, PROJECT_NAME } from "@/data/project";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

const pageTitle = `${PROJECT_NAME} — Voice Assistant`;
const pageDescription = `Talk to the ${PROJECT_NAME} AI concierge in Hindi, Hinglish or English. Ask about villas, plots, pricing, location and amenities.`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: pageTitle,
  description: pageDescription,
  applicationName: `${PROJECT_NAME} Voice Concierge`,
  icons: {
    icon: brandAssets.icon,
    apple: brandAssets.icon,
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    type: "website",
    images: [
      {
        url: brandAssets.ogImage,
        width: 1472,
        height: 1392,
        alt: `${PROJECT_NAME} project brochure preview`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: [brandAssets.ogImage],
  },
};

export const viewport: Viewport = {
  themeColor: "#f4f4f5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
