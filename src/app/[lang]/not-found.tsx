"use client";

import Link from "next/link";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { Footer } from "@/components/footer";
import { baseOptions } from "@/lib/layout.shared";
import { localizePath, resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

export default function NotFound() {
  const { locale } = useI18n();
  const resolvedLocale = resolveLocale(locale);
  const { meta } = getMessages(resolvedLocale);

  return (
    <>
      <HomeLayout {...baseOptions({ locale: resolvedLocale })} className="bg-fd-background">
        <div className="mx-auto flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
          <p className="text-sm font-medium text-fd-primary">404</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fd-foreground sm:text-4xl">
            {meta.notFoundTitle}
          </h1>
          <p className="mt-3 text-sm text-fd-muted-foreground">
            {meta.notFoundDescription}
          </p>
          <Link
            href={localizePath("/", resolvedLocale)}
            className="mt-6 inline-flex items-center justify-center rounded-full bg-fd-primary px-6 py-2.5 text-sm font-medium text-fd-primary-foreground transition-all hover:brightness-110"
          >
            {meta.notFoundBackHome}
          </Link>
        </div>
      </HomeLayout>
      <Footer />
    </>
  );
}
