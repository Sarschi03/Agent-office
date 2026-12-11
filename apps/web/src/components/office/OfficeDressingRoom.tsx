import { ArrowLeftIcon, ArmchairIcon } from "lucide-react";

import { Button } from "../ui/button";
import { OfficeAppearanceEditor } from "./OfficeAppearanceEditor";
import { OfficeCharacterPortrait } from "./OfficeCharacterPortrait";
import type { CharacterAppearance } from "./officeAppearance";
import type { OfficeResident } from "./officeCharacters";
import type { FurnitureItem } from "./officeLayout";
import cloudBackdrop from "./wardrobe-clouds.svg";

function focusHeading(element: HTMLHeadingElement | null) {
  element?.focus();
}

export function OfficeDressingRoom({
  resident,
  appearance,
  desks,
  onChange,
  onReset,
  onClose,
  onFurnish,
}: {
  resident: OfficeResident;
  appearance: CharacterAppearance;
  desks: readonly FurnitureItem[];
  onChange: (appearance: CharacterAppearance) => void;
  onReset: () => void;
  onClose: () => void;
  onFurnish: () => void;
}) {
  return (
    <section
      className="flex min-h-0 flex-1 flex-col overflow-auto scrollbar-gutter-both lg:flex-row lg:overflow-hidden"
      aria-label="Character dressing room"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="relative flex min-h-[440px] flex-1 flex-col overflow-hidden lg:min-h-0">
        <img
          src={cloudBackdrop}
          alt=""
          className="absolute inset-0 h-full w-full object-cover [image-rendering:pixelated]"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-5">
          <Button variant="outline" size="sm" onClick={onClose}>
            <ArrowLeftIcon /> Back to office
          </Button>
          <Button variant="outline" size="sm" onClick={onFurnish}>
            <ArmchairIcon /> Furnish office
          </Button>
        </div>
        <div className="relative z-10 px-6 pt-3 text-center text-office-ink">
          <p className="font-mono text-3xs tracking-widest uppercase">
            A little wardrobe in the clouds
          </p>
          <h1
            tabIndex={-1}
            ref={focusHeading}
            className="mt-3 text-3xl font-semibold tracking-tight outline-none"
          >
            {appearance.name || resident.name}'s dressing room
          </h1>
          <p className="mt-2 text-xs text-office-muted">Same little friend. A whole new look.</p>
        </div>
        <div className="relative z-10 mx-auto flex min-h-64 w-full max-w-md flex-1 items-center justify-center p-6">
          <div className="h-72 w-60 sm:h-96 sm:w-80">
            <OfficeCharacterPortrait appearance={appearance} />
          </div>
        </div>
        <p className="relative z-10 px-6 pb-6 text-center font-mono text-2xs text-office-muted">
          Still portrait · Changes saved on this device
        </p>
      </div>
      <div className="w-full shrink-0 border-t border-border bg-background p-5 lg:w-1/2 lg:overflow-y-auto lg:border-t-0 lg:border-l xl:max-w-2xl xl:p-7">
        <OfficeAppearanceEditor
          id={resident.id}
          appearance={appearance}
          desks={desks}
          onChange={onChange}
          onReset={onReset}
        />
      </div>
    </section>
  );
}
