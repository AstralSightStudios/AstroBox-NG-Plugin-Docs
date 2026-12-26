import { defineI18n } from "fumadocs-core/i18n";

export const i18n = defineI18n({
  defaultLanguage: "zh-CN",
  languages: ["zh-CN", "en"],
  hideLocale: "default-locale",
  parser: "dot",
  fallbackLanguage: "zh-CN",
});

export type Locale = (typeof i18n.languages)[number];

export const LOCALE_COOKIE_NAME = "FD_LOCALE";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const BOT_USER_AGENT_RE =
  /bot|crawl|spider|slurp|mediapartners|bingpreview|facebookexternalhit|twitterbot|whatsapp|telegrambot|slackbot|discordbot|headless|lighthouse/i;

export function isBotUserAgent(userAgent?: string | null): boolean {
  return Boolean(userAgent && BOT_USER_AGENT_RE.test(userAgent));
}

export function detectPreferredLocale(acceptLanguage?: string | null): Locale {
  if (!acceptLanguage) return "zh-CN";

  const candidates: Array<{ tag: string; q: number; index: number }> = [];
  const parts = acceptLanguage.split(",");

  for (let i = 0; i < parts.length; i++) {
    const raw = parts[i]?.trim();
    if (!raw) continue;

    const segments = raw.split(";");
    const tag = segments[0]?.trim().toLowerCase() ?? "";
    if (!tag) continue;

    let q = 1.0;
    let validQ = true;
    for (let j = 1; j < segments.length; j++) {
      const param = segments[j]?.trim().toLowerCase();
      if (param?.startsWith("q=")) {
        const parsed = Number.parseFloat(param.slice(2));
        if (Number.isNaN(parsed) || parsed < 0 || parsed > 1) {
          validQ = false;
        } else {
          q = parsed;
        }
        break;
      }
    }

    if (!validQ || q <= 0) continue;
    candidates.push({ tag, q, index: i });
  }

  candidates.sort((a, b) => b.q - a.q || a.index - b.index);

  for (const { tag } of candidates) {
    if (tag === "zh" || tag.startsWith("zh-")) return "zh-CN";
    if (tag === "en" || tag.startsWith("en-")) return "en";
  }

  return "zh-CN";
}

export function isLocale(value?: string | null): value is Locale {
  return value === "zh-CN" || value === "en";
}

export function resolveLocale(value?: string | null): Locale {
  return value === "en" ? "en" : "zh-CN";
}

function splitPathAndSuffix(path: string): { pathname: string; suffix: string } {
  const match = /^([^?#]*)(.*)$/.exec(path);
  return {
    pathname: match?.[1] ?? path,
    suffix: match?.[2] ?? "",
  };
}

export function stripLocalePrefix(pathname: string): string {
  if (!pathname) return "/";
  const { pathname: rawPath, suffix } = splitPathAndSuffix(pathname);
  const withLeading = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;

  let stripped = withLeading;
  for (const lang of i18n.languages) {
    if (withLeading === `/${lang}` || withLeading === `/${lang}/`) {
      stripped = "/";
      break;
    }
    if (withLeading.startsWith(`/${lang}/`)) {
      stripped = withLeading.slice(lang.length + 1);
      break;
    }
  }

  return `${stripped || "/"}${suffix}`;
}

export function getLocaleFromPathname(pathname: string): Locale {
  if (!pathname) return "zh-CN";
  const { pathname: rawPath } = splitPathAndSuffix(pathname);
  const withLeading = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  if (withLeading === "/en" || withLeading.startsWith("/en/")) {
    return "en";
  }
  return "zh-CN";
}

export function localizePath(path: string, locale: Locale): string {
  if (!path) return path;
  if (
    path.startsWith("#") ||
    path.startsWith("?") ||
    /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(path) ||
    path.startsWith("//")
  ) {
    return path;
  }

  const { pathname, suffix } = splitPathAndSuffix(path);
  if (!pathname.startsWith("/")) {
    return path;
  }

  const cleanPath = stripLocalePrefix(pathname);
  if (locale === "en") {
    return cleanPath === "/" ? `/en${suffix}` : `/en${cleanPath}${suffix}`;
  }

  return `${cleanPath}${suffix}`;
}

export function buildSwitchedPath(
  pathname: string,
  targetLocale: Locale,
): string {
  return localizePath(stripLocalePrefix(pathname), targetLocale);
}
