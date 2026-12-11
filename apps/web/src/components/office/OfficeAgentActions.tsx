import { MessageCircleIcon, ShirtIcon } from "lucide-react";
import { Button } from "../ui/button";
import type { OfficeAgentState } from "./officeAgents";

export function OfficeAgentActions({
  state,
  onJob,
  onCustomize,
  onOpen,
}: {
  state: OfficeAgentState;
  onJob: () => void;
  onCustomize: () => void;
  onOpen: () => void;
}) {
  const idle = state === "idle" || state === "error";
  return (
    <div
      className="flex w-max gap-2 rounded-2xl border border-border bg-background/95 p-2 shadow-lg"
      onPointerDown={(event) => event.stopPropagation()}
    >
      {idle ? (
        <>
          <Button variant="outline" size="sm" onClick={onJob}>
            <MessageCircleIcon /> Give a job
          </Button>
          <Button variant="outline" size="sm" onClick={onCustomize}>
            <ShirtIcon /> Customize
          </Button>
        </>
      ) : (
        <Button variant="outline" size="sm" onClick={onOpen}>
          {state === "attention" ? "Answer / approve in session" : "Open coding session"}
        </Button>
      )}
    </div>
  );
}
