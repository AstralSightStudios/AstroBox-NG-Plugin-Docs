import { createI18nMiddleware } from "fumadocs-core/i18n/middleware";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import {
  detectPreferredLocale,
  i18n,
  isBotUserAgent,
  isLocale,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
  localizePath,
} from "@/lib/i18n";

const baseMiddleware = createI18nMiddleware(i18n);

function isNavigationRequest(request: NextRequest): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  if (request.headers.get("rsc") === "1") return false;
  if (request.headers.get("next-router-prefetch") === "1") return false;
  if (request.headers.has("next-router-segment-prefetch")) return false;
  if (isBotUserAgent(request.headers.get("user-agent"))) return false;
  return true;
}

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;
  const firstSeg = pathname.split("/")[1];
  const pathLocale = isLocale(firstSeg) ? firstSeg : undefined;

  if (!pathLocale) {
    const cookieLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;

    if (cookieLocale === "zh-CN") {
      const response = await baseMiddleware(request, event);
      if (response) response.headers.set("Vary", "Accept-Language, Cookie");
      return response;
    }

    if (isNavigationRequest(request)) {
      const shouldRedirectToEn =
        cookieLocale === "en" ||
        (!isLocale(cookieLocale) &&
          detectPreferredLocale(request.headers.get("accept-language")) === "en");

      if (shouldRedirectToEn) {
        const target = request.nextUrl.clone();
        target.pathname = localizePath(pathname, "en");
        const response = NextResponse.redirect(target);
        response.headers.set("Vary", "Accept-Language, Cookie");
        return response;
      }
    }

    const response = await baseMiddleware(request, event);
    if (response) response.headers.set("Vary", "Accept-Language, Cookie");
    return response;
  }

  const response = await baseMiddleware(request, event);
  if (pathLocale === "zh-CN" && response instanceof NextResponse) {
    response.cookies.set(LOCALE_COOKIE_NAME, "zh-CN", {
      path: "/",
      maxAge: LOCALE_COOKIE_MAX_AGE,
      sameSite: "lax",
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|assets|wj|discord|favicon\\.ico|icon\\.png|apple-icon\\.png|sitemap\\.xml|robots\\.txt|install\\.sh|version_v2\\.json|_redirects|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|css|js|json|xml|txt|sh|mp4|webm|pdf|zip|dmg|msi|apk|ipa)$).*)",
  ],
};
