import * as Schema from "effect/Schema";

export const FURNITURE_KINDS = ["desk", "couch", "table", "shelf", "plant", "lamp", "rug"] as const;
export const FURNITURE_CATALOG = {
  desk: { name: "Computer desk", width: 3, depth: 2.5 },
  couch: { name: "Cozy couch", width: 3.5, depth: 1.25 },
  table: { name: "Coffee table", width: 1.5, depth: 2 },
  shelf: { name: "Bookshelf", width: 2, depth: 1 },
  plant: { name: "Houseplant", width: 1.5, depth: 1.5 },
  lamp: { name: "Floor lamp", width: 1, depth: 1 },
  rug: { name: "Soft rug", width: 6.5, depth: 3.5 },
};

const OfficeFurnitureSchema = Schema.Struct({
  id: Schema.String.check(Schema.isMaxLength(256)),
  kind: Schema.Literals(FURNITURE_KINDS),
  x: Schema.Finite,
  z: Schema.Finite,
  rotation: Schema.Literals([0, 1, 2, 3]),
  color: Schema.String.check(Schema.isPattern(/^#[\da-f]{6}$/i)),
});
export type FurnitureItem = typeof OfficeFurnitureSchema.Type;
export const OfficeLayoutSchema = Schema.Array(OfficeFurnitureSchema).check(
  Schema.isMaxLength(120),
);

export const DEFAULT_OFFICE_LAYOUT: readonly FurnitureItem[] = [
  { id: "desk-fern", kind: "desk", x: -3.5, z: -1, rotation: 0, color: "#6b9c88" },
  { id: "desk-miso", kind: "desk", x: 0, z: -1, rotation: 0, color: "#d9b15d" },
  { id: "desk-pip", kind: "desk", x: 3.5, z: -1, rotation: 0, color: "#bd8583" },
  { id: "lounge", kind: "couch", x: -5, z: 3, rotation: 1, color: "#ce8f70" },
  { id: "coffee-table", kind: "table", x: -2, z: 3, rotation: 0, color: "#f3dfbd" },
  { id: "books", kind: "shelf", x: 4.5, z: 3, rotation: 0, color: "#bc825b" },
  { id: "plant-left", kind: "plant", x: -5, z: -3.5, rotation: 0, color: "#ce9577" },
  { id: "plant-right", kind: "plant", x: 5, z: -3.5, rotation: 0, color: "#ce9577" },
  { id: "plant-lounge", kind: "plant", x: 2.5, z: 4, rotation: 0, color: "#ce9577" },
  { id: "reading-light", kind: "lamp", x: -3.5, z: -4, rotation: 0, color: "#efd29b" },
  { id: "lounge-rug", kind: "rug", x: 0.5, z: 2.5, rotation: 0, color: "#b7c5ae" },
];

export function furnitureBounds(item: FurnitureItem) {
  const shape = FURNITURE_CATALOG[item.kind];
  const width = item.rotation % 2 ? shape.depth : shape.width;
  const depth = item.rotation % 2 ? shape.width : shape.depth;
  return {
    left: item.x - width / 2,
    right: item.x + width / 2,
    back: item.z - depth / 2,
    front: item.z + depth / 2,
    width,
    depth,
  };
}

export function furniturePlacementError(
  item: FurnitureItem,
  layout: readonly FurnitureItem[],
  room = { width: 12, depth: 10 },
  limit = 40,
) {
  if (!Number.isFinite(item.x) || !Number.isFinite(item.z)) return "Choose a valid floor position.";
  if (item.x * 2 !== Math.round(item.x * 2) || item.z * 2 !== Math.round(item.z * 2))
    return "Furniture must snap to the half-unit grid.";
  const bounds = furnitureBounds(item);
  if (
    bounds.left < -room.width / 2 + 0.2 ||
    bounds.right > room.width / 2 - 0.2 ||
    bounds.back < -room.depth / 2 + 0.2 ||
    bounds.front > room.depth / 2 - 0.2
  )
    return "Keep the furniture inside the room.";
  for (const other of layout) {
    if (other.id === item.id || (item.kind === "rug") !== (other.kind === "rug")) continue;
    const occupied = furnitureBounds(other);
    if (
      bounds.left < occupied.right - 0.01 &&
      bounds.right > occupied.left + 0.01 &&
      bounds.back < occupied.front - 0.01 &&
      bounds.front > occupied.back + 0.01
    )
      return "That space is occupied. Move to a clear grid square.";
  }
  if (layout.length >= limit && !layout.some((entry) => entry.id === item.id))
    return `The office can hold up to ${limit} furniture pieces.`;
  return null;
}
