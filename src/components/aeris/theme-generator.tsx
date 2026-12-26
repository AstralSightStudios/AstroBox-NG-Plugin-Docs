"use client";

import { useState } from "react";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { AerisPreview } from "./preview";

const fieldDefs = [
  { id: "background", color: "#000000" },
  { id: "primary", color: "#FFFFFF" },
  { id: "secondary", color: "#AAAAAA" },
  { id: "accent", color: "#0091FF" },
] as const;

const defaults = fieldDefs.map(({ color }) => color);

export function AerisThemeGenerator() {
  const { locale } = useI18n();
  const { aeris: copy } = getMessages(resolveLocale(locale));
  const [buttonTheme, setButtonTheme] = useState<"glass" | "flat">("glass");
  const [appliedButtonTheme, setAppliedButtonTheme] = useState(buttonTheme);
  const [colors, setColors] = useState<string[]>([...defaults]);
  const [applied, setApplied] = useState<string[]>([...defaults]);
  const palette = applied.map((color, index) => fieldDefs[index].id !== "accent" && color === defaults[index] ? "" : color).join(",");

  function restore() {
    setColors([...defaults]);
    setApplied([...defaults]);
    setButtonTheme("glass");
    setAppliedButtonTheme("glass");
  }

  return (
    <>
      <form
        className="not-prose space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          setApplied(colors);
          setAppliedButtonTheme(buttonTheme);
        }}
      >
        {fieldDefs.map(({ id }, index) => {
          const meta = copy.themeFields[id];
          return (
            <div key={id} className="flex items-center gap-3">
              <input
                id={`aeris-color-${id}`}
                type="color"
                value={colors[index]}
                aria-describedby={`aeris-color-description-${id}`}
                onChange={(event) => {
                  const color = event.currentTarget.value.toUpperCase();
                  setColors((current) => current.map((value, position) => position === index ? color : value));
                }}
              />
              <div>
                <label htmlFor={`aeris-color-${id}`}>{meta.label}</label>
                <span className="ms-2 font-mono text-sm text-fd-muted-foreground">{colors[index]}</span>
                <div id={`aeris-color-description-${id}`} className="text-sm text-fd-muted-foreground">
                  {meta.description}
                </div>
              </div>
            </div>
          );
        })}
        <label className="flex items-center gap-3">
          {copy.buttonAppearance}
          <select value={buttonTheme} onChange={(event) => setButtonTheme(event.currentTarget.value === "flat" ? "flat" : "glass")}
            className="rounded-md border bg-fd-background px-2 py-1 text-sm">
            <option value="glass">{copy.glass}</option>
            <option value="flat">{copy.flat}</option>
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="rounded-md bg-fd-primary px-3 py-2 text-sm text-fd-primary-foreground">
            {copy.applyTheme}
          </button>
          <button type="button" className="rounded-md border px-3 py-2 text-sm" onClick={restore}>
            {copy.restoreDefault}
          </button>
        </div>
      </form>
      <h2>{copy.devicePreviewHeading}</h2>
      <AerisPreview component="theme" title={copy.themePreviewTitle} palette={palette} buttonTheme={appliedButtonTheme} />
    </>
  );
}
