"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { ListBox, Select } from "@heroui/react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import devices from "../../../public/assets/canopus/ui-gallery/devices.json";
import { resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { hasPreviewOptions, PreviewOptions } from "./preview-options";
import "./preview.css";

const defaultDevice = devices[0];
const deviceStorageKey = "aeris:preview-device";
const deviceListeners = new Set<() => void>();
let unsavedDevice: typeof defaultDevice | undefined;

function readDevice() {
  if (unsavedDevice) return unsavedDevice;
  try {
    const id = window.localStorage.getItem(deviceStorageKey);
    return devices.find((device) => device.id === id) ?? defaultDevice;
  } catch {
    return defaultDevice;
  }
}

function subscribeToDevice(listener: () => void) {
  function syncDevice(event: StorageEvent) {
    if (event.key === deviceStorageKey || event.key === null) listener();
  }

  deviceListeners.add(listener);
  window.addEventListener("storage", syncDevice);
  return () => {
    deviceListeners.delete(listener);
    window.removeEventListener("storage", syncDevice);
  };
}

function saveDevice(device: typeof defaultDevice) {
  try {
    window.localStorage.setItem(deviceStorageKey, device.id);
    unsavedDevice = undefined;
  } catch {
    unsavedDevice = device;
  }
  for (const listener of deviceListeners) listener();
}

const componentsWithDevicePreviews = new Set([
  "page", "scroll", "pager", "theme", "gallery", "switch", "radio", "choice-list", "checkbox",
  "stepped-slider", "progress-bar", "rolling-time", "option-grid", "confirm-slider",
  "keyboard", "menu", "stepper", "countdown-card",
]);

const codePanel = "var(--aeris-panel-background, #191919)";

const largeTitleLayouts = [
  { id: "top", label: "2 Buttons" },
  { id: "left", label: "Right" },
  { id: "right", label: "Left" },
] as const;
type LargeTitleLayout = (typeof largeTitleLayouts)[number]["id"];

export function AerisPreview({
  component,
  title,
  palette,
  buttonTheme = "glass",
  children,
}: {
  component: string;
  title: string;
  palette?: string;
  buttonTheme?: "glass" | "flat";
  children?: ReactNode;
}) {
  const { locale } = useI18n();
  const { aeris: copy } = getMessages(resolveLocale(locale));

  const previewStyles = useMemo<
    Partial<Record<string, ReadonlyArray<readonly [id: string, label: string]>>>
  >(
    () => ({
      dialog: [
        ["double", copy.dialogDouble],
        ["single", copy.dialogSingle],
      ],
      header: [
        ["top", "Top"], ["bottom", "Bottom"], ["left", "Left"], ["right", "Right"],
        ["simple", "Simple"], ["center-simple", "CenterSimple"], ["navigation", "Navigation"], ["large-title", "Large Title"],
      ],
      "status-card": [["default", "Default"], ["simple", "Simple"]],
      "progress-ring": [["determinate", "Determinate"], ["indeterminate", "Indeterminate"]],
      "text-block": [["standard", "Standard"], ["compact", "Compact"]],
      "capsule-button": [["regular", "Regular"], ["secondary", "Secondary"], ["primary", "Primary"]],
      "icon-button": [["neutral", "Neutral"], ["accent", "Accent"]],
      card: [["chevron", "Chevron"], ["up-down", "UpDown"], ["none", "None"]],
      "numeric-wheel": [["with-unit", "WithUnit"], ["number-only", "NumberOnly"]],
      "confirmation-overlay": [["simple", "Simple"], ["complex", "Complex"], ["primary-soft", "PrimarySoft"], ["primary", "Primary"]],
    }),
    [copy.dialogDouble, copy.dialogSingle],
  );

  const preferredDevice = useSyncExternalStore(subscribeToDevice, readDevice, () => defaultDevice);
  const [crop, setCrop] = useState<{ frame: string; height: number }>();
  const [settings, setSettings] = useState<{ option: number; color?: string; firstStage?: number; firstTap?: string }>();
  const [pendingSettings, setPendingSettings] = useState<typeof settings>();
  const [codeOpen, setCodeOpen] = useState(false);
  const [codeOverflows, setCodeOverflows] = useState(false);
  const [activeStyle, setActiveStyle] = useState(0);
  const [largeTitleLayout, setLargeTitleLayout] = useState<LargeTitleLayout>("top");
  const [showStatusDisclosure, setShowStatusDisclosure] = useState(true);
  const tabsId = useId();
  const tabs = useRef<HTMLDivElement>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const code = useRef<HTMLDivElement>(null);
  const styles = previewStyles[component];
  const isGallery = component === "gallery";
  const hasDevicePreview = Boolean(styles) || componentsWithDevicePreviews.has(component);
  const device = hasDevicePreview ? preferredDevice : defaultDevice;
  const deviceDisplayName = copy.deviceNames[device.id] ?? device.name;
  const previewContentWidth = device.safeWidth - 8;
  const maxWheelColumns = previewContentWidth >= 3 * 72 ? 3 : 2;
  const variant = styles?.[activeStyle]?.[0];
  const frameKey = `${device.id}:${variant ?? component}`;
  const showLargeTitleLayouts = component === "header" && variant === "large-title";
  const hasControls = hasPreviewOptions(component) && variant !== "indeterminate";

  function activateStyle(index: number) {
    if (activeStyle !== index) {
      setCrop(undefined);
      setActiveStyle(index);
    }
  }

  function navigateStyles(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!styles) return;
    const last = styles.length - 1;
    const next = {
      ArrowRight: (index + 1) % styles.length,
      ArrowLeft: (index + last) % styles.length,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    activateStyle(next);
    const tab = tabs.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next];
    tab?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      tab?.parentElement?.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  }

  const readCropHeight = useCallback(() => {
    const viewport = iframe.current?.contentDocument?.getElementById("viewport");
    const cropHeight = Number(viewport?.dataset.cropHeight);
    if (Number.isInteger(cropHeight) && cropHeight > 0 && cropHeight <= device.height) {
      setCrop({ frame: frameKey, height: cropHeight });
    }
  }, [device.height, frameKey]);

  useEffect(() => {
    function resize(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== iframe.current?.contentWindow) return;
      const { type, height } = event.data ?? {};
      if (type === "aeris-preview-size" && Number.isInteger(height) && height >= 1 && height <= device.height) {
        setCrop({ frame: frameKey, height });
      }
    }

    window.addEventListener("message", resize);
    return () => window.removeEventListener("message", resize);
  }, [device.height, frameKey]);

  useEffect(() => {
    readCropHeight();
  }, [readCropHeight]);

  useEffect(() => {
    if (!pendingSettings) return;
    const timeout = window.setTimeout(() => setSettings(pendingSettings), 250);
    return () => window.clearTimeout(timeout);
  }, [pendingSettings]);

  useEffect(() => {
    const element = code.current;
    if (!element) return;

    const check = () => setCodeOverflows(element.scrollHeight > 176);
    check();

    const observer = new ResizeObserver(check);
    observer.observe(element);
    return () => observer.disconnect();
  }, [children]);

  let frameSource = `/assets/canopus/ui-gallery/preview.html?${new URLSearchParams({ component })}`;
  if (isGallery) {
    frameSource = `/assets/canopus/ui-gallery/gallery.html?${new URLSearchParams({ device: device.id })}`;
  } else if (hasDevicePreview) {
    let option: number | string | boolean | undefined = settings?.option;
    if (showLargeTitleLayouts) option = largeTitleLayout;
    if (component === "status-card") option = showStatusDisclosure;
    if (component === "numeric-wheel" && settings) option = Math.min(settings.option, maxWheelColumns);
    const scene = component === "theme"
      ? [component, buttonTheme, ...(palette ?? "").split(",")].join(":")
      : [component, variant ?? "default", option, settings?.color?.replace(/^#/, "") ?? settings?.firstStage, settings?.firstTap].join(":");
    frameSource = `/assets/canopus/ui-gallery/component-previews.html?${new URLSearchParams({ scene, device: device.id })}`;
  }

  const reportedHeight = crop?.frame === frameKey ? crop.height : undefined;
  const frameHeight = reportedHeight ?? device.height;
  const showDeviceOutline = frameHeight === device.height &&
    (reportedHeight !== undefined || isGallery || !hasDevicePreview);
  const borderRadius = showDeviceOutline
    ? `${device.radius / device.width * 100}% / ${device.radius / device.height * 100}%`
    : undefined;
  const frame = (
    <div className={`relative w-full overflow-hidden${showDeviceOutline
      ? " after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-white/20"
      : ""}`}
      style={{ borderRadius, maxWidth: device.width * (isGallery || component === "theme" ? 1 : 0.5) }}>
      <iframe
        key={frameKey}
        ref={iframe}
        className="block h-auto w-full max-w-full border-0"
        style={{ aspectRatio: `${device.width} / ${frameHeight}` }}
        title={[title, deviceDisplayName, styles?.[activeStyle]?.[1]].filter(Boolean).join(" · ")}
        width={device.width}
        height={frameHeight}
        src={frameSource}
        onLoad={readCropHeight}
      />
    </div>
  );

  const codeCollapsed = Boolean(children) && codeOverflows && !codeOpen;

  return (
    <div data-theme="dark"
      className={`aeris-preview-controls dark not-prose rounded-xl border border-fd-border bg-[var(--aeris-panel-background,#191919)] text-fd-foreground [color-scheme:dark]`}>
      {hasDevicePreview && (
        <div className="flex min-w-0 items-stretch border-b border-fd-border">
          <Select aria-label={copy.previewDeviceLabel}
            className={`max-w-[55%] shrink-0${styles ? " border-e border-fd-border" : ""}`}
            value={device.id} onChange={(value) => {
              const selected = devices.find(({ id }) => id === value);
              if (selected && selected !== device) saveDevice(selected);
            }}>
            <Select.Trigger aria-label={copy.previewDeviceLabel}
              className="h-full! min-h-10! min-w-0! rounded-none! border-0! bg-transparent! pe-8! ps-3! font-semibold shadow-none! focus-visible:outline-offset-[-2px]!">
              <Select.Value className="min-w-0 truncate text-sm" />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover className="aeris-preview-popover dark" data-theme="dark" placement="bottom start">
              <ListBox>
                {devices.map(({ id, name }) => {
                  const label = copy.deviceNames[id] ?? name;
                  return (
                    <ListBox.Item key={id} id={id} textValue={label}>
                      {label}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  );
                })}
              </ListBox>
            </Select.Popover>
          </Select>

          {styles && (
            <div ref={tabs} role="tablist" aria-label={copy.previewStyleLabel}
              className="flex min-w-0 flex-1 gap-1 overflow-x-auto px-2 pt-2">
              {styles.map(([id, label], index) => {
                const selected = index === activeStyle;
                return (
                  <div key={id} role="presentation"
                    className={`flex shrink-0 items-stretch rounded-t-md border-b-2 ${selected ? "border-current text-fd-foreground" : "border-transparent text-fd-muted-foreground"}`}>
                    <button id={`${tabsId}-tab-${index}`} type="button" role="tab"
                      aria-selected={selected} aria-controls={`${tabsId}-panel-${index}`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => activateStyle(index)} onKeyDown={(event) => navigateStyles(event, index)}
                      className={`whitespace-nowrap pb-2 pl-3 pt-1.5 text-sm hover:text-fd-foreground ${id === "large-title" ? "pr-1" : "pr-3"} ${selected ? "font-semibold" : ""}`}>
                      {label}
                    </button>
                    {id === "large-title" && (
                      <Select aria-label={copy.largeTitleLayoutLabel} value={largeTitleLayout} onChange={(value) => {
                        const layout = largeTitleLayouts.find(({ id }) => id === value);
                        if (layout) {
                          setLargeTitleLayout(layout.id);
                          activateStyle(index);
                        }
                      }}>
                        <Select.Trigger aria-label={copy.largeTitleLayoutLabel}
                          className="h-full! min-h-0! w-7! min-w-0! justify-center! rounded-none! border-0! bg-transparent! px-0! pb-0.5! shadow-none!">
                          <Select.Indicator />
                        </Select.Trigger>
                        <Select.Popover className="aeris-preview-popover dark" data-theme="dark" placement="bottom end">
                          <ListBox>
                            {largeTitleLayouts.map(({ id, label }) => (
                              <ListBox.Item key={id} id={id} textValue={label}>
                                {label}
                                <ListBox.ItemIndicator />
                              </ListBox.Item>
                            ))}
                          </ListBox>
                        </Select.Popover>
                      </Select>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {styles?.map(([id], index) => index !== activeStyle && (
        <div key={id} hidden role="tabpanel"
          id={`${tabsId}-panel-${index}`} aria-labelledby={`${tabsId}-tab-${index}`} />
      ))}
      <div id={styles ? `${tabsId}-panel-${activeStyle}` : undefined}
        role={styles ? "tabpanel" : undefined}
        aria-labelledby={styles ? `${tabsId}-tab-${activeStyle}` : undefined}>
        {component === "status-card" && (
          <div className="border-b border-fd-border px-4 py-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-fd-foreground">
              <input type="checkbox" checked={showStatusDisclosure}
                onChange={(event) => setShowStatusDisclosure(event.target.checked)}
                className="size-4 accent-white" />
              {copy.showStatusDisclosure}
            </label>
          </div>
        )}
        <div hidden={!hasControls}>
          <PreviewOptions component={component} maxWheelColumns={maxWheelColumns} onChange={(option, color, firstStage, firstTap) => setPendingSettings({ option, color, firstStage, firstTap })} />
        </div>

        <div className={`grid min-h-[328px] content-center justify-items-center bg-black p-4 sm:p-8${hasDevicePreview ? "" : " rounded-t-[calc(var(--radius-xl)-1px)]"}${children ? "" : " rounded-b-[calc(var(--radius-xl)-1px)]"}`}>
          {frame}
        </div>
      </div>

      {children && (
        <div className="relative border-t border-fd-border">
          <div
            ref={code}
            className={`overflow-hidden rounded-b-[calc(var(--radius-xl)-1px)] [&_figure]:my-0 [&_figure]:rounded-none [&_figure]:border-0 [&_figure]:bg-transparent [&_figure]:shadow-none [&_pre]:px-4`}
            style={codeCollapsed ? ({ maxHeight: "176px" } as CSSProperties) : undefined}
          >
            {children}
          </div>

          {codeCollapsed && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 flex h-28 items-end justify-center rounded-b-[calc(var(--radius-xl)-1px)] pb-3"
              style={{ backgroundImage: `linear-gradient(to top, ${codePanel}, color-mix(in srgb, ${codePanel} 88%, transparent), transparent)` }}
            >
              <button
                type="button"
                onClick={() => setCodeOpen(true)}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-fd-border bg-fd-background/95 px-4 py-1.5 text-sm font-medium text-fd-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground"
              >
                {copy.expandCode}
                <ChevronDown className="size-4" />
              </button>
            </div>
          )}

          {codeOverflows && codeOpen && (
            <div className="flex justify-center border-t border-fd-border/60 py-1.5">
              <button
                type="button"
                onClick={() => setCodeOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm text-fd-muted-foreground transition-colors hover:text-fd-foreground"
              >
                {copy.collapseCode}
                <ChevronUp className="size-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
