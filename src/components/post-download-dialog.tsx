"use client";

import { useEffect } from "react";
import { BookOpenIcon, XIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { localizePath, resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

interface PostDownloadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  docHref?: string;
  docLabel?: string;
}

export function PostDownloadDialog({
  isOpen,
  onClose,
  docHref,
  docLabel,
}: PostDownloadDialogProps) {
  const { locale } = useI18n();
  const resolvedLocale = resolveLocale(locale);
  const { downloads: copy } = getMessages(resolvedLocale);
  const resolvedHref = localizePath(docHref ?? "/docs/usage", resolvedLocale);
  const resolvedLabel = docLabel ?? copy.defaultDocLabel;

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEsc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
      {/* 背景遮罩 */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* 对话框卡片 */}
      <div className="relative w-full max-w-[360px] rounded-2xl border border-fd-border bg-fd-background p-6 shadow-2xl">
        {/* 关闭按钮 */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex items-center justify-center rounded-md p-1 text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-foreground"
          aria-label={copy.close}
        >
          <XIcon className="size-4" />
        </button>

        {/* 图标 */}
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-fd-primary/10 text-fd-primary">
          <BookOpenIcon className="size-7" />
        </div>

        {/* 标题 */}
        <h3 className="mt-4 text-center text-lg font-semibold text-fd-foreground">
          {copy.postDownloadTitle}
        </h3>

        {/* 说明 */}
        <p className="mt-2 text-center text-sm leading-relaxed text-fd-muted-foreground">
          {copy.postDownloadDescription}
        </p>

        {/* 居中的跳转按钮 */}
        <div className="mt-6 flex justify-center">
          <Link
            href={resolvedHref}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-fd-primary px-6 py-2.5 text-sm font-medium text-fd-primary-foreground transition-colors hover:bg-fd-primary/90"
          >
            <BookOpenIcon className="size-4" />
            {resolvedLabel}
          </Link>
        </div>

        {/* 底部关闭 */}
        <div className="mt-4 flex justify-center">
          <button
            onClick={onClose}
            className="text-xs text-fd-muted-foreground transition-colors hover:text-fd-foreground"
          >
            {copy.maybeLater}
          </button>
        </div>
      </div>
    </div>
  );
}
