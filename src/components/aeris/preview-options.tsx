import { ColorArea, ColorField, ColorPicker, ColorSlider, ColorSwatch, Input, Label, ListBox, NumberField, Select } from "@heroui/react";
import { useId, useState } from "react";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

const options: Record<string, { min: number; max: number; initial: number; select?: boolean; color?: string }> = {
  "confirmation-overlay": { min: 0, max: 60, initial: 4 },
  "rolling-time": { min: 16, max: 72, initial: 48 },
  "progress-ring": { min: 0, max: 256, initial: 128, color: "#ff8400" },
  "progress-bar": { min: 1, max: 256, initial: 64, color: "#0088ff" },
  "stepped-slider": { min: 1, max: 10, initial: 3, select: true },
  "numeric-wheel": { min: 1, max: 3, initial: 2, select: true },
};

const fieldClass = "min-w-0 max-w-xs flex-[1_1_12rem] max-md:w-full max-md:max-w-none max-md:basis-full";
const controlsClass = "flex flex-wrap items-end gap-4";

export function hasPreviewOptions(component: string) {
  return Object.hasOwn(options, component);
}

function NumericField({ label, value, onChange, min, max, decrementLabel, incrementLabel }: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  decrementLabel: string;
  incrementLabel: string;
}) {
  return (
    <NumberField className={fieldClass} value={value} onChange={(nextValue) => {
      if (Number.isInteger(nextValue) && nextValue >= min && nextValue <= max) onChange(nextValue);
    }} minValue={min} maxValue={max}
      step={1} isRequired formatOptions={{ useGrouping: false }}>
      <Label>{label}</Label>
      <NumberField.Group>
        <NumberField.DecrementButton aria-label={decrementLabel} />
        <NumberField.Input />
        <NumberField.IncrementButton aria-label={incrementLabel} />
      </NumberField.Group>
    </NumberField>
  );
}

function SelectField({ label, value, onChange, items }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: { label: string; value: string }[];
}) {
  return (
    <Select className={fieldClass} value={value} onChange={(key) => {
      if (typeof key === "string") onChange(key);
    }}>
      <Label>{label}</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover className="aeris-preview-popover dark" data-theme="dark">
        <ListBox>
          {items.map((item) => (
            <ListBox.Item key={item.value} id={item.value} textValue={item.label}>
              {item.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

export function PreviewOptions({ component, maxWheelColumns, onChange }: {
  component: string;
  maxWheelColumns: number;
  onChange: (value: number, color?: string, firstStage?: number, firstTap?: string) => void;
}) {
  const { locale } = useI18n();
  const { aeris: copy } = getMessages(resolveLocale(locale));
  const option = options[component];
  const [draft, setDraft] = useState(() => option?.initial ?? 0);
  const [color, setColor] = useState<string>();
  const [colorPortal, setColorPortal] = useState<HTMLDivElement | null>(null);
  const [firstStage, setFirstStage] = useState(550);
  const [firstTap, setFirstTap] = useState("1");
  const colorLabelId = useId();
  const currentColor = color ?? option?.color;
  const confirmation = component === "confirmation-overlay";
  if (!option) return null;

  const optionLabel = copy.options[component] ?? component;
  const max = component === "numeric-wheel" ? maxWheelColumns : option.max;
  const items = option.select ? Array.from({ length: max - option.min + 1 }, (_, index) => {
      const value = String(option.min + index);
      return { label: value, value };
    }) : [];

  return (
    <div className="space-y-3 border-b border-fd-border p-4">
      <div className={controlsClass}>
        {option.select ? (
          <SelectField label={optionLabel} items={items} value={String(Math.min(draft, max))} onChange={(value) => {
            setDraft(Number(value));
            onChange(Number(value));
          }} />
        ) : (
          <NumericField label={optionLabel} min={option.min} max={option.max} value={draft}
            decrementLabel={copy.decreaseValue} incrementLabel={copy.increaseValue}
            onChange={(value) => {
              setDraft(value);
              onChange(value, color, confirmation ? firstStage : undefined, confirmation ? firstTap : undefined);
            }} />
        )}
        {confirmation && (
          <>
            <NumericField label={copy.firstStageLabel} min={0} max={60000} value={firstStage}
              decrementLabel={copy.decreaseValue} incrementLabel={copy.increaseValue}
              onChange={(value) => {
                setFirstStage(value);
                onChange(draft, color, value, firstTap);
              }} />
            <SelectField label={copy.firstTapLabel} items={copy.tapActions} value={firstTap} onChange={(value) => {
              setFirstTap(value);
              onChange(draft, color, firstStage, value);
            }} />
          </>
        )}
        {currentColor !== undefined && (
          <div className={`flex flex-col gap-1 ${fieldClass}`}>
            <Label id={colorLabelId}>{copy.colorLabel}</Label>
            <ColorPicker value={currentColor} onChange={(value) => {
              const hex = value.toString("hex");
              setColor(hex);
              onChange(draft, hex);
            }}>
              <ColorPicker.Trigger aria-labelledby={`${colorLabelId} ${colorLabelId}-value`}
                className="w-full bg-transparent! px-1.5">
                <span className="aeris-color-wheel" aria-hidden="true">
                  <ColorSwatch size="xs" className="rounded-full" />
                </span>
                <span id={`${colorLabelId}-value`} className="font-mono text-sm">{currentColor.toUpperCase()}</span>
              </ColorPicker.Trigger>
              <ColorPicker.Popover aria-labelledby={colorLabelId} placement="top" offset={8}
                UNSTABLE_portalContainer={colorPortal ?? undefined} className="aeris-preview-popover dark" data-theme="dark">
                <ColorArea aria-label={copy.saturationBrightness} colorSpace="hsb" xChannel="saturation" yChannel="brightness">
                  <ColorArea.Thumb />
                </ColorArea>
                <ColorSlider aria-label={copy.hue} channel="hue" colorSpace="hsb">
                  <ColorSlider.Track>
                    <ColorSlider.Thumb />
                  </ColorSlider.Track>
                </ColorSlider>
                <ColorField>
                  <Label>{copy.hexColor}</Label>
                  <Input />
                </ColorField>
              </ColorPicker.Popover>
            </ColorPicker>
            <div ref={setColorPortal} className="pointer-events-none fixed inset-0 z-40" />
          </div>
        )}
      </div>
      <p className="text-sm text-fd-muted-foreground">{copy.autoApplyHint}</p>
    </div>
  );
}
