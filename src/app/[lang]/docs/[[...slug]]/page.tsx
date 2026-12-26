import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentProps, ComponentType } from "react";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page";
import { createRelativeLink } from "fumadocs-ui/mdx";
import { getMDXComponents } from "@/mdx-components";
import { source } from "@/lib/source";
import { CopyDocForAgent } from "@/components/copy-doc-for-agent";
import { Footer } from "@/components/footer";
import {
  RoundedTableOfContent,
  RoundedTableOfContentPopover,
} from "@/components/rounded-toc";
import { localizePath, resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import {
  getSiteMeta,
  resolvePageDescription,
} from "@/lib/site-config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug?: string[] }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = resolveLocale(lang);
  const page = source.getPage(slug, locale);
  const siteMeta = getSiteMeta(locale);
  const messages = getMessages(locale);

  if (!page) {
    return {
      title: messages.meta.docNotFound,
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = page.data.title ?? siteMeta.title;
  const description = resolvePageDescription(title, page.data.description, locale);
  const slugs = page.slugs.filter(
    (item): item is string => typeof item === "string" && item.trim().length > 0,
  );
  const keywords = Array.from(
    new Set([...siteMeta.keywords, title, ...slugs]),
  );
  const docPath = `/docs${slugs.length > 0 ? `/${slugs.join("/")}` : ""}`;

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: page.url,
      languages: {
        "zh-CN": localizePath(docPath, "zh-CN"),
        en: localizePath(docPath, "en"),
      },
    },
    openGraph: {
      type: "article",
      locale: siteMeta.ogLocale,
      url: page.url,
      title,
      description,
      siteName: siteMeta.title,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function DocPage({
  params,
}: {
  params: Promise<{ lang: string; slug?: string[] }>;
}) {
  const { lang, slug } = await params;
  const locale = resolveLocale(lang);
  const page = source.getPage(slug, locale);
  const siteMeta = getSiteMeta(locale);
  const { docs: docsCopy } = getMessages(locale);

  if (!page) {
    notFound();
  }

  const pageData = page.data as typeof page.data & {
    description?: string;
    full?: boolean;
    title?: string;
    load: () => Promise<{
      body: ComponentType<any>;
      toc?: unknown;
    }>;
  };
  const loaded = await pageData.load();
  const MDX = loaded.body;
  const title = pageData.title ?? siteMeta.title;
  const content = await page.data.getText("processed");
  const slugs = page.slugs.filter(
    (item): item is string => typeof item === "string" && item.trim().length > 0,
  );
  const canonicalUrl = localizePath(
    `/docs${slugs.length > 0 ? `/${slugs.join("/")}` : ""}`,
    locale,
  );
  const markdown = `# ${title}\n\n${docsCopy.sourceLabel}${new URL(canonicalUrl, process.env.NEXT_PUBLIC_SITE_URL ?? "https://abox.run")}\n\n${content}`.trim();
  const [section, gallery, entry] = page.slugs;
  const isAerisComponent =
    section === "canopus-dev" &&
    gallery === "ui-gallery" &&
    entry !== undefined &&
    !["getting-started", "components", "theme", "linoval-sans"].includes(entry);

  const RelativeLink = createRelativeLink(source, page);
  const LocalizedLink = ({
    href,
    ...props
  }: ComponentProps<typeof RelativeLink>) => {
    const localizedHref =
      typeof href === "string" ? localizePath(href, locale) : href;
    return <RelativeLink href={localizedHref} {...props} />;
  };

  return (
    <DocsPage
      toc={loaded.toc}
      full={pageData.full}
      tableOfContent={{ component: <RoundedTableOfContent /> }}
      tableOfContentPopover={{ component: <RoundedTableOfContentPopover /> }}
      footer={{ children: <Footer /> }}
      className={isAerisComponent ? "aeris-component-doc" : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <DocsTitle className={isAerisComponent ? "text-3xl font-bold sm:text-4xl" : undefined}>
          {title}
        </DocsTitle>
        <CopyDocForAgent key={canonicalUrl} markdown={markdown} />
      </div>
      <DocsDescription className={isAerisComponent ? "mb-4" : undefined}>
        {pageData.description}
      </DocsDescription>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            a: LocalizedLink,
          })}
        />
      </DocsBody>
    </DocsPage>
  );
}

export function generateStaticParams() {
  return source.generateParams("slug", "lang");
}
