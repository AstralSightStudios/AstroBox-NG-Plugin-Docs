"use client";

import { useState } from "react";
import { CaretRightIcon, SparkleIcon } from "@phosphor-icons/react";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { DownloadDialog } from "./download-dialog";
import {
  getLocalizedDownloads,
  type LocalizedThirdPartyItem,
} from "@/lib/downloads-i18n";
import { resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

function ThirdPartyBadge({
  badge,
  tooltip,
}: {
  badge: string;
  tooltip: string | null;
}) {
  return (
    <span className="group/badge relative inline-flex cursor-help items-center rounded-full border border-yellow-400/50 bg-yellow-400/10 px-2 py-0.5 text-xs font-medium text-yellow-600 transition-colors hover:border-yellow-500 hover:bg-yellow-400/20 hover:text-yellow-700 dark:text-yellow-400 dark:hover:text-yellow-300">
      {badge}
      {tooltip && (
        <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-max max-w-[18rem] -translate-x-1/2 rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-center text-xs text-fd-foreground opacity-0 shadow-lg transition-opacity duration-200 group-hover/badge:opacity-100">
          {tooltip}
        </span>
      )}
    </span>
  );
}

export function ThirdPartyDownloads() {
  const { locale } = useI18n();
  const resolvedLocale = resolveLocale(locale);
  const { downloads: copy } = getMessages(resolvedLocale);
  const { thirdParty } = getLocalizedDownloads(resolvedLocale);
  const { title, subtitle, items: thirdPartyItems } = thirdParty;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeItemName, setActiveItemName] = useState<string | null>(null);
  const [toast, setToast] = useState<{ show: boolean; message: string }>({
    show: false,
    message: "",
  });

  const activeItem =
    thirdPartyItems.find((item) => item.name === activeItemName) ?? null;

  const showToast = (message: string) => {
    setToast({ show: true, message });
    setTimeout(() => setToast({ show: false, message: "" }), 2500);
  };

  const handleClick = (item: LocalizedThirdPartyItem) => {
    if (!item.hasDownload) {
      showToast(copy.temporarilyUnavailable);
      return;
    }
    setActiveItemName(item.name);
    setDialogOpen(true);
  };

  if (thirdPartyItems.length === 0) return null;

  const featuredItems = thirdPartyItems.filter((item) => item.featured);
  const regularItems = thirdPartyItems.filter((item) => !item.featured);

  return (
    <section className="mx-auto w-full max-w-5xl px-4 sm:px-6">
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold tracking-wide text-fd-foreground md:text-3xl">
          {title}
        </h2>
        <p className="mt-3 text-sm whitespace-pre-line text-fd-muted-foreground md:text-base">
          {subtitle}
        </p>
      </div>

      {/* #1 Featured Spotlight Cards */}
      {featuredItems.length > 0 && (
        <div className="flex flex-col gap-4">
          {featuredItems.map((item) => {
            const primaryHref = item.sources?.[0]?.downloads?.[0]?.href;
            const displayHost = primaryHref
              ? primaryHref.replace(/^https?:\/\//, "").replace(/\/$/, "")
              : null;

            return (
              <div
                key={item.name}
                className="group relative overflow-hidden rounded-3xl border border-[#6750A4]/25 bg-gradient-to-br from-[#faf8ff] via-fd-background to-fd-background p-6 shadow-xl shadow-[#6750A4]/10 transition-all duration-300 hover:border-[#6750A4]/45 dark:border-[#D0BCFF]/25 dark:from-[#17151c] dark:via-fd-background dark:to-fd-background dark:shadow-black/50 dark:hover:border-[#D0BCFF]/45 sm:p-8"
              >
                {/* OronBox Material 3 Expressive subtle backdrop */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  <div className="absolute -right-16 -top-20 size-80 rounded-full bg-[#6750A4]/12 blur-3xl dark:bg-[#D0BCFF]/15" />
                  <div className="absolute bottom-0 right-1/4 size-64 rounded-full bg-[#2A4A7E]/10 blur-3xl dark:bg-[#4F378B]/25" />
                  <svg
                    className="absolute -right-6 -top-6 size-44 opacity-20"
                    viewBox="0 0 200 200"
                    fill="none"
                  >
                    <path
                      d="M45.7,-62.4C59.2,-53.4,70.1,-40.1,75.8,-24.7C81.5,-9.3,82.1,8.2,76.3,23.6C70.5,39,58.3,52.3,43.8,62.3C29.3,72.3,12.5,79,-3.4,76.4C-19.3,73.8,-34.4,61.9,-47.8,49.1C-61.2,36.3,-72.9,22.6,-76.8,6.3C-80.7,-10,-76.8,-28.9,-65.8,-42.5C-54.8,-56.1,-36.7,-64.4,-19.6,-68.5C-2.5,-72.6,13.6,-72.5,28.7,-68.1Z"
                      transform="translate(100 100)"
                      className="fill-[#EADDFF] dark:fill-[#4F378B]"
                    />
                  </svg>
                  <svg
                    className="absolute -bottom-8 left-1/2 size-32 opacity-15"
                    viewBox="0 0 200 200"
                    fill="none"
                  >
                    <path
                      d="M100 12 L121 56 L168 42 L149 87 L188 114 L143 132 L154 179 L109 162 L76 196 L64 150 L18 158 L41 116 L8 82 L53 69 L48 22 L87 50 Z"
                      className="fill-[#D6E3FF] dark:fill-[#2A4A7E]"
                    />
                  </svg>
                </div>

                <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                  {/* Left: Icon, Badges, Description, Highlights & CTA */}
                  <div className="flex flex-col items-start">
                    <div className="flex flex-wrap items-center gap-3">
                      {(item.iconLight || item.iconDark) && (
                        <div className="shrink-0 overflow-hidden rounded-2xl border border-black/10 shadow-sm dark:border-white/15">
                          {item.iconLight && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={item.iconLight}
                              alt={`${item.name} icon`}
                              width={48}
                              height={48}
                              className="block size-12 dark:hidden"
                            />
                          )}
                          {item.iconDark && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={item.iconDark}
                              alt={`${item.name} icon`}
                              width={48}
                              height={48}
                              className="hidden size-12 dark:block"
                            />
                          )}
                        </div>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-xl font-bold tracking-tight text-fd-foreground sm:text-2xl">
                            {item.name}
                          </h3>
                          {item.featuredBadge && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#6750A4]/30 bg-[#6750A4]/10 px-2.5 py-0.5 text-xs font-semibold text-[#6750A4] dark:border-[#D0BCFF]/30 dark:bg-[#D0BCFF]/15 dark:text-[#D0BCFF]">
                              <SparkleIcon className="size-3.5" weight="fill" />
                              {item.featuredBadge}
                            </span>
                          )}
                          {item.badge && (
                            <ThirdPartyBadge
                              badge={item.badge}
                              tooltip={item.badgeTooltip}
                            />
                          )}
                        </div>
                        {item.author && (
                          <p className="mt-0.5 text-xs text-fd-muted-foreground">
                            {item.author}
                          </p>
                        )}
                      </div>
                    </div>

                    {item.description && (
                      <p className="mt-5 text-sm leading-relaxed text-fd-foreground/90 sm:text-base">
                        {item.description}
                      </p>
                    )}

                    {item.highlights && item.highlights.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {item.highlights.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-lg bg-[#6750A4]/8 px-2.5 py-1 text-xs font-medium text-[#4F378B] dark:bg-[#D0BCFF]/12 dark:text-[#EADDFF]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      {item.hasDownload ? (
                        <button
                          type="button"
                          onClick={() => handleClick(item)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-fd-primary px-5 py-2.5 text-sm font-semibold text-fd-primary-foreground transition-all hover:brightness-110 active:scale-[0.98] dark:!text-[#051327]"
                        >
                          <span>{item.actionLabel ?? copy.download}</span>
                          <CaretRightIcon className="size-4" />
                        </button>
                      ) : (
                        <span className="inline-flex cursor-not-allowed items-center justify-center rounded-xl border border-fd-border/60 bg-fd-muted/10 px-5 py-2.5 text-sm font-medium text-fd-muted-foreground/60">
                          {copy.unavailable}
                        </span>
                      )}
                      {displayHost && (
                        <span className="font-mono text-xs text-fd-muted-foreground/75">
                          {displayHost}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Dual-Device Official Screenshots */}
                  {item.showcase && (
                    <div className="relative mx-auto w-full max-w-[440px] pb-4 pr-3 sm:pb-6 sm:pr-5">
                      <div className="overflow-hidden rounded-2xl border border-black/12 bg-fd-background shadow-xl transition-transform duration-300 ease-out group-hover:-translate-y-1 dark:border-white/14">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.showcase.desktopLight}
                          alt={item.showcase.desktopAlt}
                          loading="lazy"
                          className="block aspect-[2268/1434] w-full object-cover object-top dark:hidden"
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.showcase.desktopDark}
                          alt={item.showcase.desktopAlt}
                          loading="lazy"
                          className="hidden aspect-[2268/1434] w-full object-cover object-top dark:block"
                        />
                      </div>

                      <div className="absolute bottom-0 right-0 w-[29%] min-w-[92px] max-w-[126px] overflow-hidden rounded-2xl border-2 border-[#6750A4]/30 bg-fd-background shadow-2xl transition-transform duration-300 ease-out group-hover:-translate-x-1 group-hover:-translate-y-1.5 group-hover:scale-[1.02] dark:border-[#D0BCFF]/35">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.showcase.mobileLight}
                          alt={item.showcase.mobileAlt}
                          loading="lazy"
                          className="block aspect-[1440/3200] w-full object-cover object-top dark:hidden"
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.showcase.mobileDark}
                          alt={item.showcase.mobileAlt}
                          loading="lazy"
                          className="hidden aspect-[1440/3200] w-full object-cover object-top dark:block"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* #2 & #3 Compact 2-Column Row */}
      {regularItems.length > 0 && (
        <div
          className={`${featuredItems.length > 0 ? "mt-4 " : ""}grid grid-cols-1 gap-4 md:grid-cols-2`}
        >
          {regularItems.map((item) => (
            <div
              key={item.name}
              className="group flex flex-col justify-between gap-4 rounded-2xl border border-fd-border/60 bg-fd-background p-5 transition-all hover:border-fd-primary/30 hover:bg-fd-accent/20 hover:shadow-lg hover:shadow-fd-primary/5"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-fd-foreground">
                    {item.name}
                  </span>
                  {item.badge && (
                    <ThirdPartyBadge
                      badge={item.badge}
                      tooltip={item.badgeTooltip}
                    />
                  )}
                </div>
                {item.description && (
                  <p className="mt-1.5 text-sm leading-relaxed text-fd-muted-foreground">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-2 text-xs text-fd-muted-foreground/75">
                  {item.author && <span>{item.author}</span>}
                  {item.version && !item.hideVersion && (
                    <span>{item.version}</span>
                  )}
                </div>
                {item.hasDownload ? (
                  <button
                    type="button"
                    onClick={() => handleClick(item)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground transition-colors hover:bg-fd-primary/90 dark:!text-[#051327]"
                  >
                    {item.actionLabel ?? copy.download}
                    <CaretRightIcon className="size-4" />
                  </button>
                ) : (
                  <span className="inline-flex cursor-not-allowed items-center justify-center rounded-xl border border-fd-border/60 bg-fd-muted/10 px-4 py-2 text-sm font-medium text-fd-muted-foreground/60">
                    {copy.unavailable}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <DownloadDialog
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={copy.leavingTitle}
        description={copy.leavingDescription}
        sources={activeItem?.sources}
      />

      {/* Toast */}
      <div
        className={`fixed top-6 left-1/2 z-[1200] -translate-x-1/2 transition-all duration-300 ${toast.show ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0 pointer-events-none"}`}
      >
        <div className="rounded-xl border border-fd-border bg-fd-background px-5 py-3 text-sm font-medium text-fd-foreground shadow-xl">
          {toast.message}
        </div>
      </div>
    </section>
  );
}
