"use client";

import { useEffect, useCallback, useState } from "react";
import { ArrowSquareOutIcon, CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

export interface DownloadItem {
  label: string;
  href: string;
  password?: string;
  linkLabel?: string;
  disabled?: boolean;
}

export interface DownloadSource {
  name: string;
  downloads?: DownloadItem[];
  command?: string;
}

interface DownloadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  sources?: DownloadSource[];
  downloads?: DownloadItem[];
  onConfirm?: () => void;
}

function CopyButton({
  text,
  label,
  copiedLabel,
  title,
}: {
  text: string;
  label: string;
  copiedLabel: string;
  title: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
    }
    setTimeout(() => setCopied(false), 2000);
  }, [text]);

  return (
    <button
      onClick={handleCopy}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-xs font-medium text-fd-foreground transition-colors hover:bg-fd-accent/50"
      title={title}
    >
      {copied ? (
        <>
          <CheckIcon className="size-3.5 text-green-500" />
          <span>{copiedLabel}</span>
        </>
      ) : (
        <>
          <CopyIcon className="size-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

function DownloadItemCard({
  item,
  showGoButton,
  onGo,
}: {
  item: DownloadItem;
  showGoButton?: boolean;
  onGo?: () => void;
}) {
  const { locale } = useI18n();
  const { downloads: copy } = getMessages(resolveLocale(locale));

  if (item.disabled) {
    return (
      <div className="rounded-xl border border-fd-border/60 bg-fd-accent/30 p-4 opacity-60">
        <div className="text-xs font-medium text-fd-muted-foreground">{item.label}</div>
        <div className="mt-2">
          <div className="text-xs text-fd-muted-foreground">
            {item.linkLabel ?? copy.downloadLinkLabel}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="truncate text-sm text-fd-muted-foreground">
              {copy.linkNotProvided}
            </span>
          </div>
        </div>
        <div className="mt-3 border-t border-fd-border/50 pt-3 text-xs text-fd-muted-foreground/70">
          {copy.comingSoon}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-fd-border/60 bg-fd-accent/30 p-4">
      {/* 版本标签 */}
      <div className="text-xs font-medium text-fd-primary">{item.label}</div>

      {/* 下载链接 */}
      <div className="mt-2">
        <div className="text-xs text-fd-muted-foreground">
          {item.linkLabel ?? copy.downloadLinkLabel}
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span className="truncate text-sm text-fd-foreground">
            {item.href}
          </span>
        </div>
      </div>

      {/* 提取码 */}
      {item.password && (
        <div className="mt-3 border-t border-fd-border/50 pt-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs text-fd-muted-foreground">
                {copy.accessCodeLabel}
              </div>
              <div className="mt-1 text-lg font-mono font-semibold tracking-widest text-fd-foreground">
                {item.password}
              </div>
            </div>
            <CopyButton
              text={item.password}
              label={copy.copy}
              copiedLabel={copy.copied}
              title={copy.copyCodeTitle}
            />
          </div>
        </div>
      )}

      {/* 卡片内前往按钮（多版本时显示） */}
      {showGoButton && (
        <div className="mt-3 flex justify-end">
          <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              onGo?.();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-fd-primary px-3 py-1.5 text-xs font-medium text-fd-primary-foreground dark:!text-[#051327] transition-colors hover:bg-fd-primary/90"
          >
            {copy.openNow}
            <ArrowSquareOutIcon className="size-3" />
          </a>
        </div>
      )}
    </div>
  );
}

export function DownloadDialog({
  isOpen,
  onClose,
  title,
  description,
  sources,
  downloads,
  onConfirm,
}: DownloadDialogProps) {
  const { locale } = useI18n();
  const { downloads: copy } = getMessages(resolveLocale(locale));
  const [activeTab, setActiveTab] = useState(0);

  const resolvedTitle = title ?? copy.confirmTitle;
  const resolvedDescription = description ?? copy.leavingDescription;

  const normalizedSources: DownloadSource[] =
    sources && sources.length > 0
      ? sources
      : downloads && downloads.length > 0
        ? [{ name: copy.download, downloads }]
        : [];

  const currentSource = normalizedSources[activeTab] ?? null;
  const currentDownloads = currentSource?.downloads ?? [];
  const hasCommand = Boolean(currentSource?.command);
  const single = currentDownloads.length === 1 ? currentDownloads[0] : null;
  const multiple = currentDownloads.length > 1;

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const handleCustomClose = () => onClose();
    document.addEventListener("keydown", handleEsc);
    window.addEventListener("download-dialog-close", handleCustomClose);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEsc);
      window.removeEventListener("download-dialog-close", handleCustomClose);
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
      <div className="relative w-full max-w-[460px] rounded-2xl border border-fd-border bg-fd-background shadow-2xl not-prose">
        <div className="!pt-6 px-6 pb-6">
          {/* 标题 */}
          <h3 className="text-lg font-semibold text-fd-foreground">{resolvedTitle}</h3>
          <p className="mt-1.5 text-sm text-fd-muted-foreground">
            {resolvedDescription}
          </p>

          {/* 多源 Tab 切换 */}
          {normalizedSources.length > 1 && (
            <div className="mt-5 flex gap-1 rounded-xl border border-fd-border/60 bg-fd-accent/20 p-1">
              {normalizedSources.map((source, index) => (
                <button
                  key={source.name}
                  onClick={() => setActiveTab(index)}
                  className={`relative flex-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    index === activeTab
                      ? "border border-fd-border bg-fd-background text-fd-foreground"
                      : "text-fd-muted-foreground hover:text-fd-foreground"
                  }`}
                >
                  {source.name}
                </button>
              ))}
            </div>
          )}

          {/* 当前源的单源名称提示 */}
          {normalizedSources.length === 1 && currentSource && currentSource.name !== copy.download && (
            <div className="mt-4 inline-flex items-center rounded-lg bg-fd-accent/30 px-3 py-1.5 text-xs font-medium text-fd-muted-foreground">
              {copy.sourcePrefix}{currentSource.name}
            </div>
          )}

          {/* 一键安装命令 */}
          {hasCommand && currentSource.command && (
            <div className="mt-5 rounded-xl border border-fd-border/60 bg-fd-accent/30 p-4">
              <div className="text-xs font-medium text-fd-primary">{currentSource.name}</div>
              <div className="mt-2 text-xs text-fd-muted-foreground">{copy.runInTerminal}</div>
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-fd-border bg-fd-background p-3">
                <code className="flex-1 break-all font-mono text-xs text-fd-foreground">
                  {currentSource.command}
                </code>
                <CopyButton
                  text={currentSource.command}
                  label={copy.copy}
                  copiedLabel={copy.copied}
                  title={copy.copyCommandTitle}
                />
              </div>
            </div>
          )}

          {/* 多版本列表 */}
          {!hasCommand && multiple && (
            <div className="mt-5 flex flex-col gap-3">
              {currentDownloads.map((item) => (
                <DownloadItemCard
                  key={item.label}
                  item={item}
                  showGoButton
                  onGo={onConfirm}
                />
              ))}
            </div>
          )}

          {/* 单版本 */}
          {!hasCommand && single && (
            <div className="mt-5">
              <DownloadItemCard item={single} />
            </div>
          )}

          {/* 无下载项 */}
          {!hasCommand && currentDownloads.length === 0 && (
            <div className="mt-5 rounded-xl border border-fd-border/60 bg-fd-accent/30 p-6 text-center text-sm text-fd-muted-foreground">
              {copy.noDownloads}
            </div>
          )}

          {/* 底部说明 */}
          <p className="mt-4 text-xs leading-relaxed text-fd-muted-foreground/80">
            {copy.thirdPartyDisclaimer}
          </p>
        </div>

        {/* 底部按钮 */}
        <div className="flex items-center justify-end gap-2 border-t border-fd-border/60 px-6 py-4">
          {single && !hasCommand && !single.disabled ? (
            <>
              <button
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-lg bg-fd-secondary px-4 py-2 text-sm font-medium text-fd-secondary-foreground transition-colors hover:bg-fd-accent"
              >
                {copy.cancel}
              </button>
              <button
                onClick={() => {
                  window.open(single.href, "_blank", "noopener,noreferrer");
                  onConfirm?.();
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground dark:!text-[#051327] transition-colors hover:bg-fd-primary/90"
              >
                {copy.openNow}
                <ArrowSquareOutIcon className="size-3.5" />
              </button>
            </>
          ) : (
            <button
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-lg bg-fd-secondary px-4 py-2 text-sm font-medium text-fd-secondary-foreground transition-colors hover:bg-fd-accent"
            >
              {copy.close}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
