import { describe, expect, it } from "vite-plus/test";
import * as Schema from "effect/Schema";
import {
  EnvironmentId,
  ProjectId,
  RunId,
  ThreadId,
  type OrchestrationV2RunStatus,
} from "@t3tools/contracts";
import type {
  EnvironmentProject,
  EnvironmentThreadShell,
} from "@t3tools/client-runtime/state/shell";
import { makeThreadFixture } from "../../test-fixtures";
import { BoundOfficeAppearancesSchema, DEFAULT_OFFICE_APPEARANCES } from "./officeAppearance";
import { furniturePlacementError, OfficeLayoutSchema } from "./officeLayout";
import {
  agentAnimation,
  blocksResidentLane,
  defaultAgentAppearance,
  defaultFloorLayout,
  floorAgents,
  officeAgentState,
  officeFloors,
  officeProjectKey,
  officeSize,
  residentForAgent,
  sharedCheckoutBusy,
  workingDeskAppearances,
  withTaskDesks,
} from "./officeAgents";

const decodeLayout = Schema.decodeSync(OfficeLayoutSchema);
const decodeAppearances = Schema.decodeSync(BoundOfficeAppearancesSchema);

function project(id: string, environment = "env-a"): EnvironmentProject {
  return {
    id: ProjectId.make(id),
    environmentId: EnvironmentId.make(environment),
    title: id,
    workspaceRoot: "/" + id,
    defaultModelSelection: null,
    scripts: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}
function thread(
  id: string,
  owner: EnvironmentProject,
  status: OrchestrationV2RunStatus = "completed",
): EnvironmentThreadShell {
  return makeThreadFixture({
    id: ThreadId.make(id),
    environmentId: owner.environmentId,
    projectId: owner.id,
    latestRun: {
      runId: RunId.make("run-" + id),
      status,
      requestedAt: null,
      startedAt: null,
      completedAt: null,
      assistantMessageId: null,
    },
  });
}

describe("real office task state", () => {
  it.each([
    ["running", "working"],
    ["queued", "preparing"],
    ["starting", "preparing"],
    ["preparing", "preparing"],
    ["waiting", "attention"],
    ["failed", "error"],
    ["completed", "idle"],
    ["interrupted", "idle"],
  ] as const)("maps %s to %s", (status, expected) => {
    expect(officeAgentState(thread("one", project("alpha"), status))).toBe(expected);
  });
  it("prioritizes requests and connection state and stops typing when provider work has ended", () => {
    const running = thread("one", project("alpha"), "running");
    expect(officeAgentState({ ...running, hasPendingApprovals: true })).toBe("attention");
    expect(officeAgentState({ ...running, hasPendingUserInput: true })).toBe("attention");
    expect(officeAgentState(running, false)).toBe("offline");
    expect(
      officeAgentState({ ...running, latestRun: { ...running.latestRun!, turnEnded: true } }),
    ).toBe("idle");
    expect(
      agentAnimation("idle", { ...DEFAULT_OFFICE_APPEARANCES.fern, accessories: ["headphones"] }),
    ).toBe("dancing");
    expect(agentAnimation("working", DEFAULT_OFFICE_APPEARANCES.miso)).toBe("typing");
    expect(agentAnimation("offline", DEFAULT_OFFICE_APPEARANCES.miso)).toBe("idle");
  });
  it("creates one actor per live task, keeps at least two, and scopes projects by environment", () => {
    const a = project("alpha");
    const sameIdRemote = project("alpha", "env-b");
    const floors = officeFloors([a, sameIdRemote], []);
    expect(floors).toHaveLength(2);
    const tasks = [
      thread("one", a, "running"),
      thread("two", a, "running"),
      thread("three", a, "waiting"),
      thread("remote", sameIdRemote, "running"),
    ];
    const agents = floorAgents(floors[0]!, tasks);
    expect(agents).toHaveLength(3);
    expect(new Set(agents.map((agent) => agent.thread?.id)).size).toBe(3);
    expect(agents.every((agent) => agent.thread?.environmentId === a.environmentId)).toBe(true);
    expect(floorAgents(floors[0]!, [])).toHaveLength(2);
    const changed = tasks.map((entry) => ({
      ...entry,
      updatedAt: entry.id === tasks[1]!.id ? "2027-01-01T00:00:00.000Z" : entry.updatedAt,
    }));
    expect(floorAgents(floors[0]!, changed).map((agent) => [agent.id, agent.thread?.id])).toEqual(
      agents.map((agent) => [agent.id, agent.thread?.id]),
    );
  });
  it("groups related projects without duplicating floors and restores independent floors on ungroup", () => {
    const a = project("alpha"),
      b = project("beta"),
      c = project("gamma");
    const group = {
      id: "team",
      name: "Big build",
      projectKeys: [officeProjectKey(a), officeProjectKey(b)],
    };
    const floors = officeFloors([a, b, c], [group]);
    expect(floors.map((floor) => floor.name)).toEqual(["Big build", "gamma"]);
    expect(
      floorAgents(floors[0]!, [thread("a", a, "running"), thread("b", b, "running")]),
    ).toHaveLength(2);
    expect(officeFloors([a, b, c], [])).toHaveLength(3);
    expect(officeFloors([{ ...a, isScratch: true }], [])[0]?.projects).toHaveLength(1);
  });
  it("guards shared checkouts while allowing isolated worktrees and unrelated environments", () => {
    const a = project("alpha"),
      idle = thread("idle", a),
      busy = thread("busy", a, "running");
    expect(sharedCheckoutBusy(idle, [idle, busy])).toBe(true);
    expect(sharedCheckoutBusy({ ...idle, worktreePath: "/isolated" }, [idle, busy])).toBe(false);
    expect(sharedCheckoutBusy(idle, [{ ...busy, worktreePath: "/other" }])).toBe(false);
    expect(
      sharedCheckoutBusy(idle, [{ ...busy, environmentId: EnvironmentId.make("remote") }]),
    ).toBe(false);
  });
  it("keeps saved furniture while finding clear desks for new tasks and persists scoped IDs", () => {
    const owner = project(
      "3ba836f8-79f0-4bdf-8ef7-9700ada83ffe",
      "f6011eb8-d411-47f6-ae31-c318d31d7757",
    );
    const agents = floorAgents(officeFloors([owner], [])[0]!, [thread("active", owner, "running")]);
    const room = officeSize(agents.length);
    const residents = agents.map((agent, index) => residentForAgent(agent, index, room));
    const defaults = defaultFloorLayout(residents, room);
    const desks = defaults.filter((item) => item.kind === "desk");
    const occupied = defaults.map((item) =>
      item.kind === "desk" ? { ...item, id: `user-${item.id}` } : item,
    );
    const result = withTaskDesks(occupied, desks, residents, room);
    expect(result.layout.slice(0, occupied.length)).toEqual(occupied);
    for (const desk of result.layout.filter((item) => item.kind === "desk")) {
      expect(furniturePlacementError(desk, result.layout, result.room, 120)).toBeNull();
    }
    expect(result.layout).toHaveLength(occupied.length + desks.length);
    expect(decodeLayout(result.layout)).toEqual(result.layout);
    const looks = Object.fromEntries(
      agents.map((agent) => [agent.id, defaultAgentAppearance(agent)]),
    );
    expect(decodeAppearances(looks)).toEqual(looks);
  });
  it.each([2, 3, 4, 8, 9, 24, 40])(
    "fits %i residents and their furniture in the correct room",
    (count) => {
      const a = project("alpha"),
        floor = officeFloors([a], [])[0]!;
      const agents = floorAgents(
        floor,
        Array.from({ length: count }, (_, index) => thread(String(index), a, "running")),
      );
      const room = officeSize(agents.length);
      expect(room.name).toBe(count <= 3 ? "Cozy" : count <= 8 ? "Studio" : "Headquarters");
      const residents = agents.map((agent, index) => residentForAgent(agent, index, room));
      const layout = defaultFloorLayout(residents, room);
      for (const item of layout) {
        expect(furniturePlacementError(item, layout, room, 120), item.id).toBeNull();
        expect(blocksResidentLane(item, residents), item.id).toBe(false);
      }
      const first = agents[0]!,
        second = agents[1]!;
      const look = defaultAgentAppearance(first);
      const looks = workingDeskAppearances(
        agents,
        Object.fromEntries(agents.map((agent) => [agent.id, "working" as const])),
        Object.fromEntries(
          agents.map((agent) => [
            agent.id,
            { ...defaultAgentAppearance(agent), deskId: look.deskId! },
          ]),
        ),
        layout,
      );
      expect(looks[first.id]?.deskId).not.toBe(looks[second.id]?.deskId);
    },
  );
});
