"use client";

import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RootProvider } from "fumadocs-ui/provider/next";
import { CustomSearchDialog } from "@/components/search-dialog";
import {
  buildSwitchedPath,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
  resolveLocale,
  type Locale,
} from "@/lib/i18n";
import { i18nUI } from "@/lib/i18n-ui";

export function I18nRootProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const providerConfig = i18nUI.provider(locale);

  const onLocaleChange = (nextLocale: string) => {
    const targetLocale = resolveLocale(nextLocale);
    if (typeof document !== "undefined") {
      document.cookie = `${LOCALE_COOKIE_NAME}=${targetLocale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
    }
    const nextPath = buildSwitchedPath(pathname, targetLocale);
    const search = typeof window !== "undefined" ? window.location.search : "";
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    router.push(`${nextPath}${search}${hash}`);
  };

  return (
    <RootProvider
      i18n={{
        ...providerConfig,
        onLocaleChange,
      }}
      theme={{ disableTransitionOnChange: false }}
      search={{
        SearchDialog: CustomSearchDialog as any,
      }}
    >
      {children}
    </RootProvider>
  );
}
