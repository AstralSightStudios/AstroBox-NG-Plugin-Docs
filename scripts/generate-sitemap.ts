#!/usr/bin/env tsx
/**
 * Sitemap 生成脚本
 * 在构建时运行，生成静态 sitemap.xml 到 public 目录
 *
 * 使用方法:
 *   pnpm tsx scripts/generate-sitemap.ts
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://abox.run"
).replace(/\/+$/, "");

const LOCALES = ["zh-CN", "en"] as const;
type Locale = (typeof LOCALES)[number];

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

interface SitemapEntry {
  url: string;
  lastmod: string;
  changefreq: string;
  priority: number;
}

function stripLocaleSuffix(fileName: string): { baseName: string; locale: Locale } {
  const withoutExt = fileName.replace(/\.(md|mdx)$/, "");
  if (withoutExt.endsWith(".en")) {
    return { baseName: withoutExt.slice(0, -3), locale: "en" };
  }
  if (withoutExt.endsWith(".zh-CN")) {
    return { baseName: withoutExt.slice(0, -6), locale: "zh-CN" };
  }
  return { baseName: withoutExt, locale: "zh-CN" };
}

function localizeUrlPath(urlPath: string, locale: Locale): string {
  if (locale === "en") {
    return urlPath === "/" ? "/en" : `/en${urlPath}`;
  }
  return urlPath;
}

/**
 * 从 content 目录扫描所有文档文件（去重并归拢为规范路径）
 */
function getContentPages(): Array<{ url: string; slugs: string[] }> {
  const contentDir = path.join(projectRoot, "content", "docs");
  const pagesMap = new Map<string, { url: string; slugs: string[] }>();

  function scanDir(dir: string, baseSlugs: string[] = []) {
    const items = fs.readdirSync(dir);

    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        scanDir(fullPath, [...baseSlugs, item]);
      } else if (item.endsWith(".md") || item.endsWith(".mdx")) {
        const { baseName } = stripLocaleSuffix(item);
        const finalSlugs =
          baseName === "index" ? baseSlugs : [...baseSlugs, baseName];
        const urlPath = "/docs/" + finalSlugs.join("/");
        if (!pagesMap.has(urlPath)) {
          pagesMap.set(urlPath, {
            url: urlPath,
            slugs: finalSlugs,
          });
        }
      }
    }
  }

  if (fs.existsSync(contentDir)) {
    scanDir(contentDir);
  }

  return Array.from(pagesMap.values());
}

/**
 * 从 content/blog 目录扫描所有博客文件
 */
function getBlogPages(): Array<{ url: string; slug: string }> {
  const blogDir = path.join(projectRoot, "content", "blog");
  const pagesMap = new Map<string, { url: string; slug: string }>();

  if (!fs.existsSync(blogDir)) {
    return [];
  }

  const items = fs.readdirSync(blogDir);

  for (const item of items) {
    const fullPath = path.join(blogDir, item);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      continue;
    }

    if (item.endsWith(".md") || item.endsWith(".mdx")) {
      const { baseName } = stripLocaleSuffix(item);
      if (baseName === "meta") {
        continue;
      }
      const urlPath = `/blog/${baseName}`;
      if (!pagesMap.has(urlPath)) {
        pagesMap.set(urlPath, {
          url: urlPath,
          slug: baseName,
        });
      }
    }
  }

  return Array.from(pagesMap.values());
}

function getPagePriority(url: string, slugLength: number): number {
  if (url === "/") return PRIORITY_CONFIG.home;

  const lowerUrl = url.toLowerCase();
  const isCorePage = CORE_PAGE_KEYWORDS.some((keyword) =>
    lowerUrl.includes(keyword),
  );
  if (isCorePage && slugLength <= 2) return PRIORITY_CONFIG.core;
  if (slugLength === 1) return PRIORITY_CONFIG.category;
  if (slugLength >= 4) return PRIORITY_CONFIG.nested;
  return PRIORITY_CONFIG.doc;
}

function getChangeFrequency(url: string, slugLength: number): string {
  if (url === "/") return "daily";
  if (slugLength <= 2) return "weekly";
  return "monthly";
}

function generateSitemapXml(entries: SitemapEntry[]): string {
  const urls = entries
    .map(
      (entry) => `  <url>
    <loc>${entry.url}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}

function main() {
  console.log("🗺️  开始生成 sitemap.xml...");

  try {
    const pages = getContentPages();
    const blogPages = getBlogPages();
    console.log(`📄 发现 ${pages.length} 个文档页，${blogPages.length} 篇博客`);

    const lastmod = new Date().toISOString();
    const entries: SitemapEntry[] = [];

    for (const locale of LOCALES) {
      entries.push({
        url: `${SITE_URL}${localizeUrlPath("/", locale)}`.replace(/\/+$/, ""),
        lastmod,
        changefreq: "daily",
        priority: PRIORITY_CONFIG.home,
      });

      for (const page of pages) {
        const slugLength = page.slugs.length;
        entries.push({
          url: `${SITE_URL}${localizeUrlPath(page.url, locale)}`,
          lastmod,
          changefreq: getChangeFrequency(page.url, slugLength),
          priority: getPagePriority(page.url, slugLength),
        });
      }

      entries.push({
        url: `${SITE_URL}${localizeUrlPath("/blog", locale)}`,
        lastmod,
        changefreq: "weekly",
        priority: PRIORITY_CONFIG.category,
      });

      for (const page of blogPages) {
        entries.push({
          url: `${SITE_URL}${localizeUrlPath(page.url, locale)}`,
          lastmod,
          changefreq: "monthly",
          priority: PRIORITY_CONFIG.doc,
        });
      }
    }

    const seen = new Set<string>();
    const uniqueEntries = entries.filter((entry) => {
      if (seen.has(entry.url)) return false;
      seen.add(entry.url);
      return true;
    });

    console.log(`✅ 生成 ${uniqueEntries.length} 个唯一 URL`);

    const xml = generateSitemapXml(uniqueEntries);

    const publicDir = path.join(projectRoot, "public");
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }

    const sitemapPath = path.join(publicDir, "sitemap.xml");
    fs.writeFileSync(sitemapPath, xml, "utf-8");

    console.log(`🎉 Sitemap 已生成: ${sitemapPath}`);
    console.log(`🔗 访问地址: ${SITE_URL}/sitemap.xml`);
  } catch (error) {
    console.error("❌ 生成 sitemap 失败:", error);
    process.exit(1);
  }
}

main();
