"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

export function CopyDocForAgent({ markdown }: { markdown: string }) {
  const { locale } = useI18n();
  const { docs } = getMessages(resolveLocale(locale));
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const Icon = status === "copied" ? Check : Copy;

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-fd-border px-3 py-2 text-sm font-medium text-fd-foreground transition-colors hover:bg-fd-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring"
    >
      <Icon className="size-4" aria-hidden="true" />
      <span aria-live="polite">
        {status === "copied"
          ? docs.copied
          : status === "failed"
            ? docs.copyFailed
            : docs.copyForAgent}
      </span>
    </button>
  );
}
