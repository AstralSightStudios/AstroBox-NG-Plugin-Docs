import type { MainItemType } from "fumadocs-ui/layouts/shared";
import { localizePath, resolveLocale, type Locale } from "./i18n";
import { getMessages } from "./messages";

export const siteHomeHref = "/";
export const siteBrandName = "AstroBox";
export const siteGithubUrl = "https://github.com/AstralSightStudios/AstroBox-NG";
export const sitePublisherName = "AstralSight Studios";

const zhMeta = getMessages("zh-CN").meta;
export const siteTitle = zhMeta.title;
export const siteLocale = zhMeta.ogLocale;
export const siteLanguage = "zh-CN";
export const siteDescription = zhMeta.description;
export const siteKeywords = zhMeta.keywords;

const defaultSiteUrl = "https://abox.run";

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? defaultSiteUrl
).replace(/\/+$/, "");

export function getSiteUrl(path = siteHomeHref) {
  return new URL(path, `${siteUrl}/`).toString();
}

export function getSiteMeta(locale?: string | null) {
  const resolved = resolveLocale(locale);
  const { meta } = getMessages(resolved);
  return {
    locale: resolved,
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    ogLocale: meta.ogLocale,
  };
}

export function resolvePageDescription(
  title: string,
  description?: string | null,
  locale?: string | null,
) {
  const meta = getSiteMeta(locale);
  return description?.trim() || `${title} - ${meta.description}`;
}

export function getTopNavLinks(locale?: string | null): MainItemType[] {
  const resolved: Locale = resolveLocale(locale);
  const { nav } = getMessages(resolved);
  return [
    {
      text: nav.usage,
      url: localizePath("/docs/usage", resolved),
      active: "nested-url",
    },
    {
      text: nav.pluginDev,
      url: localizePath("/docs/plugin-development/v5", resolved),
      active: "nested-url",
    },
    {
      text: nav.creatorTools,
      url: localizePath("/docs/creator-tools", resolved),
      active: "nested-url",
    },
    {
      text: nav.blog,
      url: localizePath("/blog", resolved),
      active: "nested-url",
    },
  ];
}

export const topNavLinks: MainItemType[] = getTopNavLinks("zh-CN");
