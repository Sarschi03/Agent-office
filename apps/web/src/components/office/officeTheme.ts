import { useLayoutEffect } from "react";
import { refreshTheme } from "../../hooks/useTheme";
import {
  applyThemeColorPreview,
  createVividThemeColors,
  themeAppearanceForBackground,
} from "../../themePalette";
import * as Schema from "effect/Schema";
import { useLocalStorage } from "../../hooks/useLocalStorage";

const Color = Schema.String.check(Schema.isPattern(/^#[0-9a-f]{6}$/i));
const OfficeThemeSchema = Schema.Struct({
  id: Schema.Literals(["beige", "rose", "midnight", "espresso", "custom"]),
  background: Color,
  accent: Color,
});
export const officeThemes = [
  { id: "beige", name: "Beige", background: "#f6f0e5", accent: "#996b40" },
  { id: "rose", name: "Rose", background: "#fcecf1", accent: "#b94c7b" },
  { id: "midnight", name: "Midnight", background: "#171e2b", accent: "#88a6eb" },
  { id: "espresso", name: "Espresso", background: "#251e1a", accent: "#dda36d" },
] as const;

export function useOfficeTheme() {
  const [settings, save] = useLocalStorage(
    "agent-office.theme.v1",
    {
      id: "beige",
      background: "#e5efe9",
      accent: "#40846b",
    },
    OfficeThemeSchema,
  );
  const palette = officeThemes.find((item) => item.id === settings.id) ?? settings;
  return { settings, save, palette };
}

export function useActiveOfficeTheme() {
  const { palette } = useOfficeTheme();
  const mode = themeAppearanceForBackground(palette.background);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- apply the office palette to the shared sidebar and restore the coding theme on exit
  useLayoutEffect(() => {
    applyThemeColorPreview(createVividThemeColors(mode, palette.background, palette.accent), mode);
    return () => refreshTheme();
  }, [mode, palette.background, palette.accent]);
  return { palette, mode };
}
