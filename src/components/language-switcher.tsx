"use client";

import { useState, type CSSProperties } from "react";
import {
  CaretUpDownIcon,
  CheckIcon,
  TranslateIcon,
} from "@phosphor-icons/react";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "fumadocs-ui/components/ui/popover";
import { cn } from "fumadocs-ui/utils/cn";
import { resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

type LanguageSwitcherVariant =
  | "navbar-desktop"
  | "navbar-mobile"
  | "sidebar"
  | "footer";

interface LanguageSwitcherProps {
  variant?: LanguageSwitcherVariant;
  compact?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function LanguageSwitcher({
  variant = "navbar-desktop",
  compact = false,
  className,
  style,
}: LanguageSwitcherProps) {
  const { locale, locales = [], onChange, text } = useI18n();
  const [open, setOpen] = useState(false);
  const currentLocale = resolveLocale(locale);
  const messages = getMessages(currentLocale);
  const currentItem = locales.find((item) => item.locale === currentLocale);

  const handleSelect = (nextLocale: string) => {
    setOpen(false);
    if (nextLocale !== currentLocale) {
      onChange?.(nextLocale);
    }
  };

  let trigger: React.ReactNode;

  if (variant === "navbar-desktop") {
    trigger = (
      <button
        type="button"
        aria-label={text.chooseLanguage || messages.nav.switchLanguage}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors hover:border-fd-primary hover:bg-fd-primary hover:text-fd-primary-foreground",
          className,
        )}
        style={style}
      >
        <TranslateIcon className="size-4 shrink-0" weight="bold" />
        <span>{messages.nav.languageShort}</span>
      </button>
    );
  } else if (variant === "navbar-mobile") {
    trigger = (
      <button
        type="button"
        aria-label={text.chooseLanguage || messages.nav.switchLanguage}
        data-ab-mobile-icon-button=""
        className={cn(
          "inline-flex items-center justify-center rounded-full transition-colors hover:bg-fd-foreground/10 active:scale-90",
          !style?.width && "size-9",
          className,
        )}
        style={style}
      >
        <TranslateIcon className="size-[18px]" weight="bold" />
      </button>
    );
  } else if (variant === "sidebar") {
    trigger = (
      <button
        type="button"
        aria-label={text.chooseLanguage || messages.nav.switchLanguage}
        className={cn(
          buttonVariants({
            color: "ghost",
            size: compact ? "icon-sm" : "sm",
          }),
          compact
            ? "p-2 text-fd-muted-foreground"
            : "h-8 gap-1.5 rounded-lg px-2 text-xs font-medium text-fd-muted-foreground",
          className,
        )}
        style={style}
      >
        <TranslateIcon className="size-4 shrink-0" weight="bold" />
        {!compact && <span>{messages.nav.languageShort}</span>}
      </button>
    );
  } else {
    trigger = (
      <button
        type="button"
        aria-label={text.chooseLanguage || messages.nav.switchLanguage}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-fd-border/70 bg-fd-background/80 px-3 py-1.5 text-xs font-medium text-fd-muted-foreground transition-colors hover:border-fd-primary/50 hover:text-fd-foreground",
          className,
        )}
        style={style}
      >
        <TranslateIcon className="size-3.5 shrink-0" weight="bold" />
        <span>{currentItem?.name ?? messages.nav.languageShort}</span>
        <CaretUpDownIcon className="size-3 opacity-70" weight="bold" />
      </button>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align={variant === "sidebar" && !compact ? "start" : "end"}
        className="z-[1150] flex w-44 flex-col gap-0.5 rounded-2xl border border-fd-border bg-fd-background/95 p-1.5 shadow-xl backdrop-blur-md"
      >
        <p className="px-2.5 py-1.5 text-xs font-medium text-fd-muted-foreground">
          {text.chooseLanguage || messages.nav.switchLanguage}
        </p>
        {locales.map((item) => {
          const isActive = item.locale === currentLocale;
          return (
            <button
              key={item.locale}
              type="button"
              onClick={() => handleSelect(item.locale)}
              className={cn(
                "flex items-center justify-between rounded-xl px-2.5 py-2 text-start text-sm transition-colors",
                isActive
                  ? "bg-fd-primary/10 font-medium text-fd-primary"
                  : "text-fd-foreground hover:bg-fd-accent hover:text-fd-accent-foreground",
              )}
            >
              <span>{item.name}</span>
              <CheckIcon
                className={cn(
                  "size-4 text-fd-primary transition-opacity",
                  isActive ? "opacity-100" : "opacity-0",
                )}
                weight="bold"
              />
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
