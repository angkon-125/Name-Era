import type { Metadata } from "next";
import { LocaleProvider } from "@/lib/i18n/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Name Era · নেম এরা", template: "%s · Name Era" },
  description: "A careful name dictionary for Bangladesh. Every name has a story.",
  applicationName: "Name Era",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Name Era", title: "Name Era · নেম এরা", description: "Every name has a story." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <body>
        <LocaleProvider>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </LocaleProvider>
      </body>
    </html>
  );
}
