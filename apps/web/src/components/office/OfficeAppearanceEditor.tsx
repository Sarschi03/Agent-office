import type { ReactNode } from "react";

import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { cn } from "../../lib/utils";
import type { FurnitureItem } from "./officeLayout";
import {
  ACCESSORIES,
  CHARACTER_SPECIES,
  HAIRSTYLES,
  OFFICE_COLORS,
  OUTFITS,
  SKIN_COLORS,
  type CharacterAppearance,
} from "./officeAppearance";

export function OfficeColorPicker({
  label,
  value,
  colors = OFFICE_COLORS,
  onChange,
  hideLabel = false,
}: {
  hideLabel?: boolean;
  label: string;
  value: string;
  colors?: readonly { name: string; value: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={hideLabel ? "sr-only" : "mb-2 text-xs font-medium"}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {colors.map((color) => (
          <button
            key={color.value}
            type="button"
            aria-label={`${label}: ${color.name}`}
            aria-pressed={color.value === value}
            onClick={() => onChange(color.value)}
            style={{ backgroundColor: color.value }}
            className={cn(
              "size-7 rounded-full border-2 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              color.value === value ? "border-foreground" : "border-border",
            )}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span className="text-2xs text-muted-foreground">Custom color</span>
        <div className="w-14">
          <Input
            nativeInput
            type="color"
            aria-label={`${label}: custom color`}
            value={value}
            onChange={(event) => onChange(event.currentTarget.value)}
            size="compact"
          />
        </div>
        <span className="font-mono text-3xs text-muted-foreground">{value}</span>
      </div>
    </fieldset>
  );
}

function WardrobeRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <tr className="border-t border-border">
      <th
        scope="row"
        className="w-24 px-3 py-4 text-left align-top text-xs font-medium text-muted-foreground sm:w-28"
      >
        {label}
      </th>
      <td className="px-3 py-4">{children}</td>
    </tr>
  );
}

export function OfficeAppearanceEditor({
  id,
  appearance,
  onChange,
  onReset,
  desks,
}: {
  id: string;
  appearance: CharacterAppearance;
  onChange: (appearance: CharacterAppearance) => void;
  onReset: () => void;
  desks: readonly FurnitureItem[];
}) {
  return (
    <section className="flex min-w-0 flex-col gap-4" aria-label="Customize resident">
      <div>
        <p className="font-mono text-3xs tracking-widest text-muted-foreground uppercase">
          Pick. Mix. Make it yours.
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">Your wardrobe</h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Choose a look below. Your still portrait updates instantly and changes save automatically.
        </p>
      </div>
      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full table-fixed" aria-label="Character wardrobe options">
          <thead className="bg-muted/40">
            <tr>
              <th
                scope="col"
                className="w-24 px-3 py-3 text-left text-2xs font-medium text-muted-foreground sm:w-28"
              >
                Category
              </th>
              <th
                scope="col"
                className="px-3 py-3 text-left text-2xs font-medium text-muted-foreground"
              >
                Choose a look
              </th>
            </tr>
          </thead>
          <tbody>
            <WardrobeRow label="Name">
              <Input
                id={`office-name-${id}`}
                aria-label="Resident name"
                value={appearance.name}
                maxLength={32}
                onChange={(event) => onChange({ ...appearance, name: event.currentTarget.value })}
              />
            </WardrobeRow>
            <WardrobeRow label="Character">
              <div className="flex flex-wrap gap-2">
                {CHARACTER_SPECIES.map((species) => (
                  <Button
                    key={species}
                    variant={appearance.species === species ? "secondary" : "outline"}
                    size="compact"
                    aria-pressed={appearance.species === species}
                    onClick={() => onChange({ ...appearance, species })}
                  >
                    {species === "human" ? "Human" : species === "cat" ? "Cat" : "Bunny"}
                  </Button>
                ))}
              </div>
            </WardrobeRow>
            <WardrobeRow label="Clothing">
              <div className="flex flex-wrap gap-2">
                {OUTFITS.map((outfit) => (
                  <Button
                    key={outfit}
                    variant={appearance.outfit === outfit ? "secondary" : "outline"}
                    size="compact"
                    aria-pressed={appearance.outfit === outfit}
                    onClick={() => onChange({ ...appearance, outfit })}
                  >
                    {outfit === "tshirt" ? "T-shirt" : outfit === "hoodie" ? "Hoodie" : "Overalls"}
                  </Button>
                ))}
              </div>
            </WardrobeRow>
            <WardrobeRow label="Top color">
              <OfficeColorPicker
                hideLabel
                label="Clothes color"
                value={appearance.shirt}
                onChange={(shirt) => onChange({ ...appearance, shirt })}
              />
            </WardrobeRow>
            <WardrobeRow label="Trousers">
              <OfficeColorPicker
                hideLabel
                label="Trousers / overalls"
                value={appearance.trousers}
                onChange={(trousers) => onChange({ ...appearance, trousers })}
              />
            </WardrobeRow>
            <WardrobeRow label={appearance.species === "human" ? "Skin tone" : "Fur color"}>
              <OfficeColorPicker
                hideLabel
                label={appearance.species === "human" ? "Skin tone" : "Fur color"}
                value={appearance.skin}
                colors={SKIN_COLORS}
                onChange={(skin) => onChange({ ...appearance, skin })}
              />
            </WardrobeRow>
            {appearance.species === "human" ? (
              <WardrobeRow label="Hairstyle">
                <div className="flex flex-wrap gap-2">
                  {HAIRSTYLES.map((hairstyle) => (
                    <Button
                      key={hairstyle}
                      variant={appearance.hairstyle === hairstyle ? "secondary" : "outline"}
                      size="compact"
                      aria-pressed={appearance.hairstyle === hairstyle}
                      onClick={() => onChange({ ...appearance, hairstyle })}
                    >
                      {hairstyle === "none"
                        ? "Bald"
                        : hairstyle.slice(0, 1).toUpperCase() + hairstyle.slice(1)}
                    </Button>
                  ))}
                </div>
              </WardrobeRow>
            ) : null}
            <WardrobeRow label={appearance.species === "human" ? "Hair color" : "Whiskers"}>
              <OfficeColorPicker
                hideLabel
                label={appearance.species === "human" ? "Hair color" : "Whisker color"}
                value={appearance.hair}
                colors={[...SKIN_COLORS, ...OFFICE_COLORS]}
                onChange={(hair) => onChange({ ...appearance, hair })}
              />
            </WardrobeRow>
            <WardrobeRow label="Accessories">
              <div className="flex flex-wrap gap-2">
                {ACCESSORIES.map((accessory) => (
                  <Button
                    key={accessory}
                    variant={appearance.accessories.includes(accessory) ? "secondary" : "outline"}
                    size="compact"
                    aria-pressed={appearance.accessories.includes(accessory)}
                    onClick={() =>
                      onChange({
                        ...appearance,
                        accessories: appearance.accessories.includes(accessory)
                          ? appearance.accessories.filter((entry) => entry !== accessory)
                          : [...appearance.accessories, accessory],
                      })
                    }
                  >
                    {accessory.slice(0, 1).toUpperCase() + accessory.slice(1)}
                  </Button>
                ))}
              </div>
              <p className="mt-2 text-2xs text-muted-foreground">
                Mix accessories. Click one again to take it off.
              </p>
            </WardrobeRow>
            <WardrobeRow label="Trim color">
              <OfficeColorPicker
                hideLabel
                label="Accessory / trim color"
                value={appearance.accent}
                onChange={(accent) => onChange({ ...appearance, accent })}
              />
            </WardrobeRow>
            <WardrobeRow label="Desk">
              <div className="flex flex-wrap gap-2">
                {desks.map((desk, index) => (
                  <Button
                    key={desk.id}
                    size="compact"
                    variant={
                      (appearance.deskId ?? `desk-${id}`) === desk.id ? "secondary" : "outline"
                    }
                    aria-pressed={(appearance.deskId ?? `desk-${id}`) === desk.id}
                    onClick={() => onChange({ ...appearance, deskId: desk.id })}
                  >
                    Desk {index + 1}
                  </Button>
                ))}
              </div>
              <p className="mt-2 text-2xs text-muted-foreground">
                {desks.length
                  ? "Where this resident sits in the office."
                  : "Add a desk using Furnish office."}
              </p>
            </WardrobeRow>
          </tbody>
        </table>
      </div>
      <Button variant="ghost" size="sm" onClick={onReset}>
        Reset this character
      </Button>
    </section>
  );
}
