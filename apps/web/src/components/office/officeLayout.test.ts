import { describe, expect, it } from "vite-plus/test";
import * as Schema from "effect/Schema";

import {
  DEFAULT_OFFICE_LAYOUT,
  OfficeLayoutSchema,
  furnitureBounds,
  furniturePlacementError,
} from "./officeLayout";
import { blocksOfficeWalkway } from "./officePatrol";
import { DEFAULT_OFFICE_APPEARANCES, OfficeAppearancesSchema } from "./officeAppearance";

const decodeAppearances = Schema.decodeSync(Schema.fromJsonString(OfficeAppearancesSchema));
const decodeLayout = Schema.decodeSync(Schema.fromJsonString(OfficeLayoutSchema));

describe("office furniture placement", () => {
  it("starts with a valid room and keeps every default walking lane clear", () => {
    for (const item of DEFAULT_OFFICE_LAYOUT) {
      expect(furniturePlacementError(item, DEFAULT_OFFICE_LAYOUT), item.id).toBeNull();
      expect(blocksOfficeWalkway(item), item.id).toBe(false);
    }
  });

  it("checks rotated footprints, room edges, snapping, self moves, and overlaps", () => {
    const couch = DEFAULT_OFFICE_LAYOUT.find((item) => item.kind === "couch")!;
    expect(furnitureBounds(couch)).toMatchObject({ width: 1.25, depth: 3.5 });
    expect(furniturePlacementError({ ...couch, rotation: 0 }, [])).toMatch(/inside/);
    expect(furniturePlacementError({ ...couch, x: 0.1 }, [])).toMatch(/grid/);
    const desk = DEFAULT_OFFICE_LAYOUT[0]!;
    expect(furniturePlacementError(desk, DEFAULT_OFFICE_LAYOUT)).toBeNull();
    expect(furniturePlacementError({ ...desk, id: "new-desk" }, DEFAULT_OFFICE_LAYOUT)).toMatch(
      /occupied/,
    );
    expect(furniturePlacementError({ ...desk, x: Number.NaN }, [])).toMatch(/valid/);
    const rug = DEFAULT_OFFICE_LAYOUT.find((item) => item.kind === "rug")!;
    expect(furniturePlacementError({ ...rug, x: 0, z: -1 }, DEFAULT_OFFICE_LAYOUT)).toBeNull();
    expect(furniturePlacementError({ ...rug, id: "other-rug" }, DEFAULT_OFFICE_LAYOUT)).toMatch(
      /occupied/,
    );
  });

  it("protects the full walking segments while allowing rugs underneath", () => {
    const plant = {
      ...DEFAULT_OFFICE_LAYOUT[0]!,
      id: "obstacle",
      kind: "plant" as const,
      x: 0.5,
      z: 2,
    };
    expect(blocksOfficeWalkway(plant)).toBe(true);
    expect(blocksOfficeWalkway({ ...plant, kind: "rug" })).toBe(false);
    expect(blocksOfficeWalkway({ ...plant, x: 0, z: -4 })).toBe(false);
    const full = Array.from({ length: 40 }, (_, index) => ({
      ...plant,
      id: String(index),
      x: -4,
      z: -4,
    }));
    expect(furniturePlacementError({ ...plant, x: 4, z: -4 }, full)).toMatch(/40/);
  });
});

describe("office saved settings", () => {
  it("round-trips animal characters, mixed accessories, desk assignment, and furniture", () => {
    const characters = {
      ...DEFAULT_OFFICE_APPEARANCES,
      fern: {
        ...DEFAULT_OFFICE_APPEARANCES.fern,
        name: "Mochi",
        species: "cat" as const,
        accessories: ["hat", "glasses"] as const,
        outfit: "hoodie" as const,
        deskId: "custom-desk",
      },
      miso: { ...DEFAULT_OFFICE_APPEARANCES.miso, species: "bunny" as const, skin: "#eeeeee" },
    };
    expect(decodeAppearances(JSON.stringify(characters))).toEqual(characters);
    expect(decodeLayout(JSON.stringify(DEFAULT_OFFICE_LAYOUT))).toEqual(DEFAULT_OFFICE_LAYOUT);
    expect(() =>
      decodeAppearances(
        JSON.stringify({
          ...characters,
          fern: { ...characters.fern, species: "dragon" },
        }),
      ),
    ).toThrow();
    expect(() =>
      decodeAppearances(
        JSON.stringify({
          ...characters,
          fern: { ...characters.fern, shirt: "broken-color" },
        }),
      ),
    ).toThrow();
  });
});
