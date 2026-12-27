import type { Metadata, Viewport } from "next";
// Self-hosted variable fonts (installed from npm) so the build needs no network
// to Google Fonts and renders identically offline and on the deploy host.
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./globals.css";

import { AnalyticsTracker } from "@/components/analytics-tracker";
import { siteUrl } from "@/lib/site";

const title = "Mati-Tech Jobs — Your global job search workspace";
const description =
  "Discover relevant roles across many fields, build a portfolio from your CV, prepare stronger applications, and manage your whole job search in one private workspace.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: "%s · Mati-Tech Jobs",
  },
  description,
  applicationName: "Mati-Tech Jobs",
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Mati-Tech Jobs",
    title,
    description,
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AnalyticsTracker />
        {children}
      </body>
    </html>
  );
}
