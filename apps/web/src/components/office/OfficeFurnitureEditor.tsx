import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  MoveIcon,
  RotateCwIcon,
  Trash2Icon,
} from "lucide-react";

import { Button } from "../ui/button";
import { OfficeColorPicker } from "./OfficeAppearanceEditor";
import { FURNITURE_CATALOG, FURNITURE_KINDS, type FurnitureItem } from "./officeLayout";

export function OfficeFurnitureEditor({
  layout,
  draft,
  selectedId,
  error,
  message,
  onBegin,
  onSelect,
  onEdit,
  onMove,
  onPlace,
  onCancel,
  onRemove,
  onReset,
  onUndo,
  canUndo,
  limit = 40,
}: {
  layout: readonly FurnitureItem[];
  draft: FurnitureItem | null;
  selectedId: string | null;
  error: string | null;
  message: string;
  onBegin: (kind: FurnitureItem["kind"]) => void;
  onSelect: (id: string) => void;
  onEdit: (item: FurnitureItem) => void;
  onMove: (item: FurnitureItem) => void;
  onPlace: () => void;
  onCancel: () => void;
  onRemove: (id: string) => void;
  onReset: () => void;
  onUndo: () => void;
  canUndo: boolean;
  limit?: number;
}) {
  const selected = draft ?? layout.find((item) => item.id === selectedId);
  return (
    <section className="flex flex-col gap-5" aria-label="Furniture editor">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Room to create</h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Pick a piece, preview it on the floor, then click to place it. Click existing furniture to
          pick it up and move it. Use the list below to recolor, rotate, or remove pieces. Walking
          lanes stay open.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2" aria-label="Furniture catalog">
        {FURNITURE_KINDS.map((kind) => (
          <Button
            key={kind}
            variant={draft?.kind === kind ? "secondary" : "outline"}
            size="compact"
            disabled={layout.length >= limit}
            onClick={() => onBegin(kind)}
          >
            + {FURNITURE_CATALOG[kind].name}
          </Button>
        ))}
      </div>
      <p className="text-2xs text-muted-foreground">
        {layout.length} / {limit} pieces · Half-unit grid · Saved locally
      </p>
      {selected ? (
        <div className="flex flex-col gap-4 rounded-xl border border-border p-4">
          <div>
            <h3 className="text-sm font-medium">
              {draft ? "Position" : "Selected"}: {FURNITURE_CATALOG[selected.kind].name}
            </h3>
            <p className="mt-1 font-mono text-2xs text-muted-foreground">
              X {selected.x.toFixed(1)} · Z {selected.z.toFixed(1)} · {selected.rotation * 90}°
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2" aria-label="Move on the grid">
            <span />
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Move furniture back"
              onClick={() => onEdit({ ...selected, z: selected.z - 0.5 })}
            >
              <ArrowUpIcon />
            </Button>
            <span />
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Move furniture left"
              onClick={() => onEdit({ ...selected, x: selected.x - 0.5 })}
            >
              <ArrowLeftIcon />
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Rotate furniture 90 degrees"
              onClick={() =>
                onEdit({
                  ...selected,
                  rotation: ((selected.rotation + 1) % 4) as FurnitureItem["rotation"],
                })
              }
            >
              <RotateCwIcon />
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Move furniture right"
              onClick={() => onEdit({ ...selected, x: selected.x + 0.5 })}
            >
              <ArrowRightIcon />
            </Button>
            <span />
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Move furniture forward"
              onClick={() => onEdit({ ...selected, z: selected.z + 0.5 })}
            >
              <ArrowDownIcon />
            </Button>
            <span />
          </div>
          <OfficeColorPicker
            label="Furniture color"
            value={selected.color}
            onChange={(color) => onEdit({ ...selected, color })}
          />
          {draft ? (
            <div className="flex gap-2">
              <Button size="sm" disabled={error !== null} onClick={onPlace}>
                Place here
              </Button>
              <Button variant="ghost" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => onMove(selected)}>
                <MoveIcon /> Move on floor
              </Button>
              <Button size="sm" variant="ghost-destructive" onClick={() => onRemove(selected.id)}>
                <Trash2Icon /> Remove
              </Button>
            </div>
          )}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
          Select furniture in the room or choose a piece from the catalog.
        </p>
      )}
      <p role="status" className="text-xs leading-relaxed text-muted-foreground">
        {error ?? message}
      </p>
      <details className="rounded-xl border border-border p-3">
        <summary className="cursor-pointer text-xs font-medium">Furniture in the office</summary>
        <div className="mt-3 flex flex-col gap-1">
          {layout.map((item, index) => (
            <Button
              key={item.id}
              variant={item.id === selectedId ? "secondary" : "ghost"}
              size="compact"
              onClick={() => onSelect(item.id)}
            >
              {index + 1}. {FURNITURE_CATALOG[item.kind].name} ({item.x}, {item.z})
            </Button>
          ))}
        </div>
      </details>
      <Button variant="outline" size="sm" disabled={!canUndo} onClick={onUndo}>
        Undo last furniture change
      </Button>
      <Button variant="ghost" size="sm" onClick={onReset}>
        Restore original room layout
      </Button>
    </section>
  );
}
