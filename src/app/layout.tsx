import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/content/site";
import { isNonProductionDeploy } from "@/lib/seo";
import "./globals.css";

// Amazon Ember Display: only for dense interface text (`font-ui`), so it is not preloaded
const emberDisplay = localFont({
  variable: "--font-ember-display",
  display: "swap",
  preload: false,
  src: [
    { path: "./fonts/ember-display-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/ember-display-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/ember-display-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/ember-display-800.woff2", weight: "800", style: "normal" },
  ],
  fallback: ["system-ui", "Arial", "sans-serif"],
});

// AWS Builder type (from the official Builder design tool): headlines and labels
const builderMono = localFont({
  variable: "--font-builder-mono",
  display: "swap",
  src: [{ path: "./fonts/builder/EmberModernMono-Regular.woff2", weight: "400", style: "normal" }],
  fallback: ["ui-monospace", "Menlo", "monospace"],
});

// AWS Builder type: body text
const builderSans = localFont({
  variable: "--font-builder-sans",
  display: "swap",
  src: [{ path: "./fonts/builder/EmberModernDisplay-Regular.woff2", weight: "400", style: "normal" }],
  fallback: ["system-ui", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} at BVCOE`,
    template: `%s | ${site.shortName}`,
  },
  description: site.description,
  applicationName: site.shortName,
  authors: [{ name: site.maker.name, url: site.maker.href }],
  creator: site.maker.name,
  keywords: [
    "AWS Student Builder Group",
    "AWS Student Builder Group BVCOE",
    "AWS SBG BVCOE",
    "AWS Cloud Clubs",
    "BVCOE",
    "Bharati Vidyapeeth's College of Engineering",
    "Bharati Vidyapeeth",
    "AWS",
    "Amazon Web Services",
    "cloud computing",
    "AWS workshops",
    "AWS certification prep",
    "AWS Cloud Practitioner",
    "serverless",
    "generative AI",
    "student tech community",
    "college tech club",
    "New Delhi",
    "Delhi",
  ],
  category: "education",
  alternates: { canonical: "/" },
  // Allow full-size image previews and unlimited snippets (Google Discover, image search, rich results).
  // Preview deployments are kept out by robots.txt and Vercel's own noindex header.
  robots: {
    index: !isNonProductionDeploy,
    follow: true,
    googleBot: {
      index: !isNonProductionDeploy,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  // Set these env vars with the tokens from Google Search Console / Bing Webmaster Tools (HTML tag method)
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  formatDetection: { telephone: false, email: false, address: false },
  // og:image / twitter:image (with width, height, type and alt) come from app/opengraph-image.tsx and
  // app/twitter-image.tsx; metadataBase makes them absolute, which WhatsApp and Discord require.
  openGraph: {
    title: `${site.name} at BVCOE`,
    description: site.description,
    url: "/",
    siteName: site.shortName,
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} at BVCOE`,
    description: site.description,
  },
};

export const viewport: Viewport = {
  // Discord colours the embed side bar with theme-color
  themeColor: "#FF6200",
  colorScheme: "dark",
};

// Runs before paint: skip the intro on repeat visits in the same session
const seenScript = `try{if(sessionStorage.getItem("sbg-seen"))document.documentElement.dataset.seen="1"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${emberDisplay.variable} ${builderMono.variable} ${builderSans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: seenScript }} />
      </head>
      {/* Extensions (e.g. Video Speed Controller adds `vsc-initialized`) edit <body> before hydration */}
      <body suppressHydrationWarning>
        <a
          href="#main"
          className="fixed top-3 left-3 -translate-y-24 bg-accent px-4 py-2 font-bold text-accent-ink focus:translate-y-0"
          style={{ zIndex: "var(--z-preloader)" }}
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
