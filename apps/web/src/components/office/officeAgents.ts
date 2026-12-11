import type {
  EnvironmentProject,
  EnvironmentThreadShell,
} from "@t3tools/client-runtime/state/shell";
import { scopedProjectKey, scopeProjectRef } from "@t3tools/client-runtime/environment";
import * as Schema from "effect/Schema";

import { OFFICE_RESIDENTS, type OfficeAnimation, type OfficeResident } from "./officeCharacters";
import { DEFAULT_OFFICE_APPEARANCES, type CharacterAppearance } from "./officeAppearance";
import {
  DEFAULT_OFFICE_LAYOUT,
  furnitureBounds,
  furniturePlacementError,
  type FurnitureItem,
} from "./officeLayout";

const OfficeTeamSchema = Schema.Struct({
  id: Schema.String,
  name: Schema.String.check(Schema.isMaxLength(60)),
  projectKeys: Schema.Array(Schema.String),
});
export const OfficeTeamsSchema = Schema.Array(OfficeTeamSchema);
export type OfficeTeam = typeof OfficeTeamSchema.Type;
export interface OfficeFloor {
  id: string;
  name: string;
  projects: readonly EnvironmentProject[];
  team: boolean;
}
export interface OfficeAgent {
  id: string;
  project: EnvironmentProject | null;
  thread: EnvironmentThreadShell | null;
  template: (typeof OFFICE_RESIDENTS)[number];
}
export type OfficeAgentState = "working" | "preparing" | "attention" | "error" | "idle" | "offline";

export function officeProjectKey(project: Pick<EnvironmentProject, "environmentId" | "id">) {
  return scopedProjectKey(scopeProjectRef(project.environmentId, project.id));
}

export function officeAgentState(
  thread: EnvironmentThreadShell | null,
  connected = true,
): OfficeAgentState {
  if (!connected) return "offline";
  if (!thread) return "idle";
  if (thread.hasPendingApprovals || thread.hasPendingUserInput) return "attention";
  const status = thread.latestRun?.status ?? thread.runtime?.status;
  if (status === "failed") return "error";
  if (thread.latestRun?.turnEnded) return "idle";
  if (status === "running") return "working";
  if (status === "starting" || status === "preparing" || status === "queued") return "preparing";
  if (status === "waiting") return "attention";
  return "idle";
}

export function agentAnimation(
  state: OfficeAgentState,
  appearance: CharacterAppearance,
): OfficeAnimation {
  if (state === "working") return "typing";
  if (state === "preparing") return "sitting";
  if (state === "attention") return "waiting";
  if (state === "error") return "error";
  if (state === "offline") return "idle";
  return appearance.accessories.includes("headphones") ? "dancing" : "roaming";
}

export const AGENT_STATE_LABELS: Record<OfficeAgentState, string> = {
  working: "Working",
  preparing: "Preparing / queued",
  attention: "Needs your attention",
  error: "Task failed",
  idle: "Available",
  offline: "Connection unavailable",
};

export function officeFloors(
  projects: readonly EnvironmentProject[],
  teams: readonly OfficeTeam[],
): OfficeFloor[] {
  const available = projects.filter((project) => !project.archivedAt);
  const assigned = new Set<string>();
  const floors: OfficeFloor[] = [];
  for (const team of teams) {
    const members = available.filter(
      (project) =>
        team.projectKeys.includes(officeProjectKey(project)) &&
        !assigned.has(officeProjectKey(project)),
    );
    if (!members.length) continue;
    members.forEach((project) => assigned.add(officeProjectKey(project)));
    floors.push({ id: `team:${team.id}`, name: team.name, projects: members, team: true });
  }
  for (const project of available) {
    if (!assigned.has(officeProjectKey(project)))
      floors.push({
        id: officeProjectKey(project),
        name: project.title,
        projects: [project],
        team: false,
      });
  }
  return floors.length
    ? floors
    : [{ id: "lobby", name: "Welcome office", projects: [], team: false }];
}

function templateFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return OFFICE_RESIDENTS[Math.abs(hash) % OFFICE_RESIDENTS.length] ?? OFFICE_RESIDENTS[0];
}

export function floorAgents(
  floor: OfficeFloor,
  threads: readonly EnvironmentThreadShell[],
): OfficeAgent[] {
  const agents: OfficeAgent[] = [];
  for (const project of floor.projects) {
    const matches = threads
      .filter(
        (thread) =>
          thread.environmentId === project.environmentId &&
          thread.projectId === project.id &&
          !thread.archivedAt &&
          !thread.deletedAt,
      )
      .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const actionable = matches
      .filter((thread) => officeAgentState(thread) !== "idle")
      .toSorted(
        (a, b) =>
          a.createdAt.localeCompare(b.createdAt) || String(a.id).localeCompare(String(b.id)),
      );
    const primary = actionable[0] ?? matches[0] ?? null;
    const id = `project:${officeProjectKey(project)}`;
    agents.push({ id, project, thread: primary, template: templateFor(id) });
    for (const thread of actionable) {
      if (thread.id === primary?.id) continue;
      const key = `thread:${project.environmentId}:${thread.id}`;
      agents.push({ id: key, project, thread, template: templateFor(key) });
    }
    if (floor.projects.length === 1 && agents.length < 2) {
      const extra = matches.find((thread) => thread.id !== primary?.id);
      if (extra)
        agents.push({
          id: `thread:${project.environmentId}:${extra.id}`,
          project,
          thread: extra,
          template: templateFor(String(extra.id)),
        });
    }
  }
  while (agents.length < 2) {
    const id = `${floor.id}:companion:${agents.length}`;
    agents.push({
      id,
      project: floor.projects[0] ?? null,
      thread: null,
      template: templateFor(id),
    });
  }
  return agents;
}

export function officeSize(count: number) {
  if (count <= 3) return { name: "Cozy" as const, width: 12, depth: 10, columns: 3 };
  if (count <= 8) return { name: "Studio" as const, width: 20, depth: 14, columns: 4 };
  return {
    name: "Headquarters" as const,
    width: 28,
    depth: Math.max(18, Math.ceil((Math.ceil(count / 6) * 3.5 + 7) / 2) * 2),
    columns: 6,
  };
}
export type OfficeSize = ReturnType<typeof officeSize>;

export function residentForAgent(
  agent: OfficeAgent,
  index: number,
  size: OfficeSize,
): OfficeResident {
  const x =
    size.name === "Cozy"
      ? -3.5 + index * 3.5
      : ((index % size.columns) - (size.columns - 1) / 2) * 4;
  const z =
    size.name === "Cozy" ? -1 : -size.depth / 2 + 2 + Math.floor(index / size.columns) * 3.5;
  return {
    ...agent.template,
    id: agent.id,
    name: agent.project?.title ?? agent.template.name,
    desk: index + 1,
    position: [x, 0, z + 1.75],
    patrolId: agent.template.id,
  };
}

export function defaultAgentAppearance(agent: OfficeAgent): CharacterAppearance {
  return {
    ...DEFAULT_OFFICE_APPEARANCES[agent.template.id],
    name: agent.project?.title.slice(0, 32) ?? agent.template.name,
    deskId: `desk-${agent.id}`,
  };
}

export function defaultFloorLayout(
  residents: readonly OfficeResident[],
  size: OfficeSize,
): readonly FurnitureItem[] {
  const desks: FurnitureItem[] = residents.map((resident) => ({
    id: `desk-${resident.id}`,
    kind: "desk",
    x: resident.position[0],
    z: resident.position[2] - 1.75,
    rotation: 0,
    color: resident.shirt,
  }));
  const decor = DEFAULT_OFFICE_LAYOUT.filter((item) => item.kind !== "desk");
  if (size.name === "Cozy") return [...desks, ...decor];
  return [
    ...desks,
    ...decor.map((item) => {
      if (item.kind === "plant" && item.z < 0)
        return { ...item, x: Math.sign(item.x) * (size.width / 2 - 1), z: -size.depth / 2 + 1 };
      if (item.kind === "lamp") return { ...item, x: -size.width / 2 + 1, z: 0 };
      return {
        ...item,
        x: item.kind === "couch" ? -size.width / 2 + 1 : item.x,
        z: size.depth / 2 - (item.kind === "plant" ? 1 : 2),
      };
    }),
  ];
}

export function blocksResidentLane(item: FurnitureItem, residents: readonly OfficeResident[]) {
  if (item.kind === "rug") return false;
  const bounds = furnitureBounds(item);
  return residents.some(
    (resident) =>
      bounds.left < resident.position[0] + 0.85 &&
      bounds.right > resident.position[0] - 0.85 &&
      bounds.back < resident.position[2] + 0.45 &&
      bounds.front > resident.position[2] - 0.45,
  );
}

export function sharedCheckoutBusy(
  thread: EnvironmentThreadShell,
  threads: readonly EnvironmentThreadShell[],
) {
  if (thread.worktreePath) return false;
  return threads.some(
    (other) =>
      other.id !== thread.id &&
      other.environmentId === thread.environmentId &&
      other.projectId === thread.projectId &&
      !other.worktreePath &&
      ["working", "preparing"].includes(officeAgentState(other)),
  );
}

export function withTaskDesks(
  saved: readonly FurnitureItem[],
  required: readonly FurnitureItem[],
  residents: readonly OfficeResident[],
  size: OfficeSize,
) {
  const layout = [...saved];
  let room = size;
  for (const desk of required) {
    if (layout.some((item) => item.id === desk.id)) continue;
    const fits = (item: FurnitureItem) =>
      !furniturePlacementError(item, layout, room, Number.POSITIVE_INFINITY) &&
      !blocksResidentLane(item, residents);
    let placement = fits(desk) ? desk : null;
    while (!placement) {
      search: for (let z = -room.depth / 2 + 1.5; z <= room.depth / 2 - 1.5; z += 0.5) {
        for (let x = -room.width / 2 + 2; x <= room.width / 2 - 2; x += 0.5) {
          const candidate = { ...desk, x, z };
          if (fits(candidate)) {
            placement = candidate;
            break search;
          }
        }
      }
      if (!placement)
        room = {
          name: room.name,
          width: room.width,
          columns: room.columns,
          depth: room.depth + 4,
        };
    }
    layout.push(placement);
  }
  return { layout, room };
}

export function workingDeskAppearances(
  agents: readonly OfficeAgent[],
  states: Record<string, OfficeAgentState>,
  appearances: Record<string, CharacterAppearance>,
  layout: readonly FurnitureItem[],
) {
  const result = { ...appearances };
  const claimed = new Set<string>();
  for (const agent of agents) {
    if (states[agent.id] !== "working" && states[agent.id] !== "preparing") continue;
    const look = appearances[agent.id];
    if (!look) continue;
    const preferred = layout.find(
      (item) => item.kind === "desk" && item.id === look.deskId && !claimed.has(item.id),
    );
    const desk = preferred ?? layout.find((item) => item.kind === "desk" && !claimed.has(item.id));
    if (desk) {
      claimed.add(desk.id);
      result[agent.id] = { ...look, deskId: desk.id };
    }
  }
  return result;
}
