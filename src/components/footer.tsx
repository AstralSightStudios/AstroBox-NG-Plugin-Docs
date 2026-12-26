"use client";

import Link from "next/link";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";
import { resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

export function Footer() {
  const { locale } = useI18n();
  const resolvedLocale = resolveLocale(locale);
  const { footer } = getMessages(resolvedLocale);
  const dateLocale = resolvedLocale === "en" ? "en-US" : "zh-CN";

  return (
    <footer className="relative mt-auto border-t border-fd-border/50 bg-fd-background/60 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 py-10 md:flex-row md:items-end md:justify-between md:py-12">
        {/* 左侧：Logo + 版权信息 */}
        <div className="flex flex-col items-center gap-4 md:items-start">
          <div className="inline-flex items-center">
            <span
              aria-hidden="true"
              className="h-7 w-[190px] shrink-0 bg-fd-foreground"
              style={{
                WebkitMask: "url('/assets/brand/teamlogo.svg') center / contain no-repeat",
                mask: "url('/assets/brand/teamlogo.svg') center / contain no-repeat",
              }}
            />
          </div>

          <div className="flex flex-col items-center gap-1 text-xs text-fd-muted-foreground md:items-start">
            <p>{footer.copyright}</p>
            <p>
              {footer.licensePrefix}{" "}
              <Link
                href={footer.licenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 transition-colors hover:text-fd-primary"
              >
                CC BY-NC-SA 4.0
              </Link>
              {footer.licenseSuffix ? ` ${footer.licenseSuffix}` : null}
            </p>
            {process.env.NEXT_PUBLIC_BUILD_TIME && (
              <p className="mt-1 text-fd-muted-foreground/60">
                {footer.builtAt}{" "}
                {new Date(process.env.NEXT_PUBLIC_BUILD_TIME).toLocaleString(
                  dateLocale,
                  {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  },
                )}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 text-xs text-fd-muted-foreground/70 md:items-end">
          <LanguageSwitcher variant="footer" className="mb-1" />

          <a
            href="https://qm.qq.com/q/AL8Js6khKq"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-fd-muted-foreground"
          >
            <span>{footer.qqGroup}</span>
          </a>

          <a
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-fd-muted-foreground"
          >
            <span>{footer.icp}</span>
          </a>
        </div>
      </div>

      {/* 底部装饰线 */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-fd-primary/20 to-transparent" />
    </footer>
  );
}
