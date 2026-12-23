import type { Metadata, Viewport } from "next";
// Self-hosted variable fonts (installed from npm) so the build needs no network
// to Google Fonts and renders identically offline and on the deploy host.
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mati-Tech Jobs — Your global job search workspace",
  description:
    "Discover relevant software roles, prepare stronger applications, and manage your job search in one place.",
  applicationName: "Mati-Tech Jobs",
  manifest: "/manifest.webmanifest",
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
      <body>{children}</body>
    </html>
  );
}
