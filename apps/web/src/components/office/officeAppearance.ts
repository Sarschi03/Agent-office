import * as Schema from "effect/Schema";

import { OFFICE_RESIDENTS } from "./officeCharacters";

export const CHARACTER_SPECIES = ["human", "cat", "bunny"] as const;
export const HAIRSTYLES = ["curly", "bun", "swept", "short", "none"] as const;
export const OUTFITS = ["tshirt", "hoodie", "overalls"] as const;
export const ACCESSORIES = ["glasses", "headphones", "badge", "hat", "scarf"] as const;
const Color = Schema.String.check(Schema.isPattern(/^#[\da-f]{6}$/i));
const AppearanceSchema = Schema.Struct({
  name: Schema.String.check(Schema.isMaxLength(32)),
  deskId: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(256))),
  species: Schema.Literals(CHARACTER_SPECIES),
  hairstyle: Schema.Literals(HAIRSTYLES),
  outfit: Schema.Literals(OUTFITS),
  accessories: Schema.Array(Schema.Literals(ACCESSORIES)).check(Schema.isMaxLength(5)),
  shirt: Color,
  trousers: Color,
  skin: Color,
  hair: Color,
  accent: Color,
});
export type CharacterAppearance = typeof AppearanceSchema.Type;
export const BoundOfficeAppearancesSchema = Schema.Record(Schema.String, AppearanceSchema);
export const OfficeAppearancesSchema = Schema.Struct({
  fern: AppearanceSchema,
  miso: AppearanceSchema,
  pip: AppearanceSchema,
});

function defaultAppearance(resident: (typeof OFFICE_RESIDENTS)[number]): CharacterAppearance {
  return {
    name: resident.name,
    species: "human",
    hairstyle: resident.hairstyle,
    outfit: "tshirt",
    accessories: [resident.accessory],
    shirt: resident.shirt,
    trousers: resident.trousers,
    skin: resident.skin,
    hair: resident.hair,
    accent: "#efd29b",
  };
}

export const DEFAULT_OFFICE_APPEARANCES = {
  fern: defaultAppearance(OFFICE_RESIDENTS[0]),
  miso: defaultAppearance(OFFICE_RESIDENTS[1]),
  pip: defaultAppearance(OFFICE_RESIDENTS[2]),
};

export const OFFICE_COLORS = [
  { name: "Forest", value: "#518f79" },
  { name: "Mustard", value: "#e7b953" },
  { name: "Coral", value: "#cb7d74" },
  { name: "Lavender", value: "#9982bd" },
  { name: "Ocean", value: "#5d92bb" },
  { name: "Rose", value: "#d590b4" },
  { name: "Cream", value: "#f3dfbd" },
  { name: "Charcoal", value: "#39464c" },
] as const;
export const SKIN_COLORS = [
  { name: "Ivory", value: "#f4dfca" },
  { name: "Peach", value: "#f3c6a1" },
  { name: "Honey", value: "#e7ac83" },
  { name: "Caramel", value: "#bd7f60" },
  { name: "Cocoa", value: "#89563e" },
  { name: "Espresso", value: "#563c32" },
  { name: "Silver fur", value: "#b4bdc8" },
  { name: "White fur", value: "#eee9dd" },
] as const;
