import { useState, type PointerEvent } from "react";
import { CheckIcon } from "lucide-react";
import { hexToHsv, hsvToHex, type HsvColor } from "../../lib/color";
import { officeThemes, useOfficeTheme } from "../office/officeTheme";
import { Button } from "../ui/button";
import { SettingsSection } from "./settingsLayout";
import { searchableSetting } from "./settingsSearch";

function ColorWheel({ color, onChange }: { color: string; onChange: (color: string) => void }) {
  const [hsv, setHsv] = useState(() => hexToHsv(color));
  const angle = (hsv.h * Math.PI) / 180;
  function change(next: HsvColor) {
    setHsv(next);
    onChange(hsvToHex(next.h, next.s, next.v));
  }
  function pick(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    change({
      ...hsv,
      h: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360,
      s: Math.min(1, Math.hypot(x, y)),
    });
  }
  return (
    <div className="flex flex-wrap items-center gap-6 py-2">
      <div
        aria-hidden="true"
        className="relative size-36 touch-none cursor-crosshair rounded-full"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pick(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event);
        }}
      >
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle closest-side, white, transparent), conic-gradient(from 90deg, red, yellow, lime, cyan, blue, magenta, red)",
            filter: `brightness(${hsv.v})`,
          }}
        />
        <span
          className="pointer-events-none absolute size-3 -translate-1/2 rounded-full border-2 border-background ring-1 ring-foreground"
          style={{
            left: `${50 + 50 * hsv.s * Math.cos(angle)}%`,
            top: `${50 + 50 * hsv.s * Math.sin(angle)}%`,
          }}
        />
      </div>
      <div className="grid min-w-40 flex-1 gap-2">
        {(
          [
            ["h", "Hue", 360],
            ["s", "Saturation", 100],
            ["v", "Brightness", 100],
          ] as const
        ).map(([key, label, max]) => {
          const scale = key === "h" ? 1 : 100;
          const value = Math.round(hsv[key] * scale);
          return (
            <label key={key} className="grid grid-cols-2 items-center text-xs">
              {label}
              <span className="text-right tabular-nums text-muted-foreground">
                {value}
                {key === "h" ? "°" : "%"}
              </span>
              <input
                type="range"
                min={0}
                max={max}
                value={value}
                aria-label={label}
                className="col-span-2 w-full accent-primary"
                onChange={(event) => change({ ...hsv, [key]: event.target.valueAsNumber / scale })}
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}

export function OfficeThemeSettings() {
  const { settings, save } = useOfficeTheme();
  const [field, setField] = useState<"background" | "accent">("background");
  return (
    <SettingsSection {...searchableSetting("office-theme")} variant="plain">
      <p className="text-xs text-muted-foreground">
        Choose a fixed theme for the office and its sidebars. Your coding theme stays separate.
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-2">
        {[...officeThemes, { ...settings, id: "custom" as const, name: "Custom" }].map((theme) => (
          <button
            key={theme.id}
            type="button"
            aria-pressed={settings.id === theme.id}
            onClick={() => save({ ...settings, id: theme.id })}
            className="rounded-lg border border-border p-1 text-left text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-pressed:border-primary"
          >
            <span
              className="flex h-14 overflow-hidden rounded-md ring-1 ring-inset ring-foreground/10"
              style={{ backgroundColor: theme.background, color: theme.accent }}
            >
              <span className="flex w-1/4 flex-col gap-1 bg-current/10 p-1.5">
                <span className="h-1 rounded-full bg-current" />
                <span className="h-1 rounded-full bg-current opacity-50" />
              </span>
              <span className="m-auto size-5 rotate-45 rounded-sm bg-current" />
              <span className="flex w-1/5 flex-col items-center gap-1 bg-current/10 pt-2">
                <span className="size-2 rounded-full bg-current" />
                <span className="size-2 rounded-full bg-current opacity-50" />
              </span>
            </span>
            <span className="flex items-center justify-between gap-1 px-1 pt-1.5 pb-0.5">
              {theme.name}
              {settings.id === theme.id ? <CheckIcon className="size-3 shrink-0" /> : null}
            </span>
          </button>
        ))}
      </div>
      {settings.id === "custom" ? (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <div className="flex flex-wrap gap-2">
            {(["background", "accent"] as const).map((key) => (
              <Button
                key={key}
                size="sm"
                variant={key === field ? "secondary" : "ghost"}
                aria-pressed={key === field}
                onClick={() => setField(key)}
              >
                <span
                  className="size-3 rounded-full ring-1 ring-foreground/20"
                  style={{ backgroundColor: settings[key] }}
                />
                {key === "background" ? "Background" : "Accent"}{" "}
                <span className="font-mono text-2xs text-muted-foreground">{settings[key]}</span>
              </Button>
            ))}
          </div>
          <ColorWheel
            key={field}
            color={settings[field]}
            onChange={(color) => save({ ...settings, [field]: color })}
          />
        </div>
      ) : null}
    </SettingsSection>
  );
}
