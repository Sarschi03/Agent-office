import { createFileRoute } from "@tanstack/react-router";

import { OfficeMode } from "../components/office/OfficeMode";

export const Route = createFileRoute("/_chat/office")({
  component: OfficeMode,
});
