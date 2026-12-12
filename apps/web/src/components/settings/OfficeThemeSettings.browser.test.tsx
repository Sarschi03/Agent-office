import { expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { render } from "../../../test/render";
import { useActiveOfficeTheme } from "../office/officeTheme";
import {
  getThemePreviewAppearance,
  themeAppearanceForBackground,
  themeColorToHex,
} from "../../themePalette";
import { OfficeThemeSettings } from "./OfficeThemeSettings";

function OfficeSurface() {
  useActiveOfficeTheme();
  return null;
}

it("keeps the custom office colors across preset changes and restores the coding palette on exit", async () => {
  const key = "agent-office.theme.v1";
  const previous = localStorage.getItem(key);
  using cleanup = new DisposableStack();
  cleanup.defer(() => {
    if (previous === null) localStorage.removeItem(key);
    else localStorage.setItem(key, previous);
  });
  localStorage.removeItem(key);
  const root = document.documentElement;
  const codingTheme = root.dataset.themeId;
  await using screen = await render(<OfficeSurface />);
  expect(getThemePreviewAppearance()).toBe("light");
  expect(themeColorToHex(root.style.getPropertyValue("--app-theme-canvas"))).toBe("#f6f0e5");
  const sidebar = root.style.getPropertyValue("--app-theme-sidebar");
  expect(themeAppearanceForBackground(sidebar)).toBe("light");
  await screen.rerender(<OfficeThemeSettings />);
  const choose = async (name: string) =>
    userEvent.click(screen.getByRole("button", { name, exact: true }));
  await choose("Custom");
  await userEvent.click(screen.getByRole("slider", { name: "Brightness" }));
  await userEvent.keyboard("{Home}");
  await choose("Rose");
  await choose("Custom");
  await expect.element(screen.getByRole("button", { name: /Background #000000/ })).toBeVisible();
  await screen.rerender(<OfficeSurface />);
  expect(getThemePreviewAppearance()).toBe("dark");
  expect(themeColorToHex(root.style.getPropertyValue("--app-theme-canvas"))).toBe("#000000");
  await screen.rerender(<OfficeThemeSettings />);
  expect(getThemePreviewAppearance()).toBeNull();
  expect(root.dataset.themeId).toBe(codingTheme);
});
