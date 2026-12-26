import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { I18nRootProvider } from "@/components/i18n-root-provider";
import { i18n, isLocale, localizePath } from "@/lib/i18n";
import {
  getSiteMeta,
  siteBrandName,
  sitePublisherName,
  siteUrl,
} from "@/lib/site-config";
import { Body } from "./layout.client";
import "../global.css";

export function generateStaticParams() {
  return i18n.languages.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) {
    return {};
  }

  const meta = getSiteMeta(lang);
  const homeUrl = localizePath("/", lang);

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: meta.title,
      template: `%s | ${meta.title}`,
    },
    description: meta.description,
    keywords: meta.keywords,
    applicationName: siteBrandName,
    authors: [{ name: sitePublisherName }],
    creator: sitePublisherName,
    publisher: sitePublisherName,
    alternates: {
      canonical: homeUrl,
      languages: {
        "zh-CN": "/",
        en: "/en",
      },
    },
    category: "technology",
    openGraph: {
      type: "website",
      locale: meta.ogLocale,
      url: homeUrl,
      title: meta.title,
      description: meta.description,
      siteName: meta.title,
    },
    twitter: {
      card: "summary",
      title: meta.title,
      description: meta.description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    icons: {
      icon: [{ url: "/assets/brand/brand-icon.png", type: "image/png" }],
      shortcut: ["/assets/brand/brand-icon.png"],
      apple: "/apple-icon.png",
    },
  };
}

export default async function Layout({
  params,
  children,
}: {
  params: Promise<{ lang: string }>;
  children: ReactNode;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) {
    notFound();
  }

  return (
    <html
      lang={lang}
      className="font-sans font-setting"
      suppressHydrationWarning
    >
      <head>
        <link
          rel="stylesheet"
          href="https://i02.appmifile.com/i18n/fonts/MiSansChinese/index.css"
        />
        <style>{`
          html, body, button, input, select, textarea {
            font-family: var(--font-sans) !important;
          }

          code, kbd, pre, samp {
            font-family: var(--font-mono) !important;
          }
        `}</style>
        <meta name="theme-color" content="#1781ff" />
        <script
          type="text/javascript"
          dangerouslySetInnerHTML={{
            __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "wvq04i133x");`,
          }}
        />
        <meta name="baidu-site-verification" content="codeva-iBhfHrcAtx" />
        <meta name="google-site-verification" content="sNHpAbOCDMylrieI_PT-NbFXxpjsYgUGkL5sexF4ncE" />
      </head>
      <Body>
        <I18nRootProvider locale={lang}>{children}</I18nRootProvider>
      </Body>
    </html>
  );
}
