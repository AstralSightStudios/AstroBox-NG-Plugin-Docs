import { createI18nMiddleware } from "fumadocs-core/i18n/middleware";
import { i18n } from "@/lib/i18n";

export default createI18nMiddleware(i18n);

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|assets|wj|favicon\\.ico|icon\\.png|apple-icon\\.png|sitemap\\.xml|robots\\.txt|install\\.sh|version_v2\\.json|_redirects|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|css|js|json|xml|txt|sh|mp4|webm|pdf|zip|dmg|msi|apk|ipa)$).*)",
  ],
};
