import type { MetadataRoute } from "next";
import { blogSource } from "@/lib/blog-source";
import { i18n, localizePath, stripLocalePrefix } from "@/lib/i18n";
import { getSiteUrl } from "@/lib/site-config";
import { source } from "@/lib/source";

const PRIORITY_CONFIG = {
  home: 1.0,
  category: 0.9,
  core: 0.85,
  doc: 0.7,
  nested: 0.6,
} as const;

const CORE_PAGE_KEYWORDS = [
  "install",
  "quickstart",
  "getting-started",
  "usage",
  "plugin-development",
  "creator-tools",
];

function getPagePriority(url: string, slugLength: number): number {
  const cleanUrl = stripLocalePrefix(url);
  if (cleanUrl === "/") return PRIORITY_CONFIG.home;

  const lowerUrl = cleanUrl.toLowerCase();
  const isCorePage = CORE_PAGE_KEYWORDS.some((keyword) =>
    lowerUrl.includes(keyword),
  );
  if (isCorePage && slugLength <= 2) return PRIORITY_CONFIG.core;
  if (slugLength === 1) return PRIORITY_CONFIG.category;
  if (slugLength >= 4) return PRIORITY_CONFIG.nested;
  return PRIORITY_CONFIG.doc;
}

function getChangeFrequency(
  url: string,
  slugLength: number,
): MetadataRoute.Sitemap[number]["changeFrequency"] {
  const cleanUrl = stripLocalePrefix(url);
  if (cleanUrl === "/") return "daily";
  if (slugLength <= 2) return "weekly";
  return "monthly";
}

function buildLanguageAlternates(basePath: string) {
  return {
    languages: {
      "zh-CN": getSiteUrl(localizePath(basePath, "zh-CN")),
      en: getSiteUrl(localizePath(basePath, "en")),
    },
  };
}

export default function sitemap(): MetadataRoute.Sitemap {
  const sitemapEntries: MetadataRoute.Sitemap = [];
  const lastModified = new Date();

  for (const locale of i18n.languages) {
    sitemapEntries.push({
      url: getSiteUrl(localizePath("/", locale)),
      lastModified,
      changeFrequency: "daily",
      priority: PRIORITY_CONFIG.home,
      alternates: buildLanguageAlternates("/"),
    });

    for (const page of source.getPages(locale)) {
      const slugLength = page.slugs.length;
      const basePath = stripLocalePrefix(page.url);
      sitemapEntries.push({
        url: getSiteUrl(page.url),
        lastModified,
        changeFrequency: getChangeFrequency(page.url, slugLength),
        priority: getPagePriority(page.url, slugLength),
        alternates: buildLanguageAlternates(basePath),
      });
    }

    sitemapEntries.push({
      url: getSiteUrl(localizePath("/blog", locale)),
      lastModified,
      changeFrequency: "weekly",
      priority: PRIORITY_CONFIG.category,
      alternates: buildLanguageAlternates("/blog"),
    });

    for (const post of blogSource.getPages(locale)) {
      const basePath = stripLocalePrefix(post.url);
      sitemapEntries.push({
        url: getSiteUrl(post.url),
        lastModified,
        changeFrequency: "monthly",
        priority: PRIORITY_CONFIG.doc,
        alternates: buildLanguageAlternates(basePath),
      });
    }
  }

  const seen = new Set<string>();
  return sitemapEntries.filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}
