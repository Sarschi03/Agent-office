import { Component, lazy, Suspense, useRef, useState, type ReactNode } from "react";
import {
  ArmchairIcon,
  ArrowLeftIcon,
  CatIcon,
  DogIcon,
  RabbitIcon,
  LayersIcon,
  MoonIcon,
  PaletteIcon,
  PauseIcon,
  PlayIcon,
  SunIcon,
  RotateCcwIcon,
  MessageCircleIcon,
  ShirtIcon,
} from "lucide-react";
import * as Schema from "effect/Schema";
import { CommandId, AuthOrchestrationOperateScope } from "@t3tools/contracts";
import { scopeProjectRef, scopeThreadRef } from "@t3tools/client-runtime/environment";
import { settlePromise, squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { SidebarInset } from "../ui/sidebar";
import { WorkspacePageHeader } from "../WorkspacePageHeader";
import { useNavigateToMainApp } from "../sidebar/mainAppLocation";
import { OfficeCharacterPortrait } from "./OfficeCharacterPortrait";
import { useActiveOfficeTheme } from "./officeTheme";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useNewThreadHandler } from "../../hooks/useHandleNewThread";
import {
  useProjects,
  useQuietThreadShells,
  readThreadShell,
  readThreadShells,
} from "../../state/entities";
import { useEnvironments } from "../../state/environments";
import { useEnvironmentScope } from "../../state/session";
import { threadEnvironment } from "../../state/threads";
import { useOrchestrationCommand } from "../../state/use-orchestration-command";
import { buildThreadRouteParams } from "../../threadRoutes";
import { isElectron } from "../../env";
import { workspaceAreaProps } from "../../lib/workspaceFocus";
import { cn, randomUUID, newMessageId } from "../../lib/utils";
import {
  DEFAULT_OFFICE_APPEARANCES,
  OfficeAppearancesSchema,
  BoundOfficeAppearancesSchema,
  type CharacterAppearance,
} from "./officeAppearance";
import {
  DEFAULT_OFFICE_LAYOUT,
  OfficeLayoutSchema,
  furnitureBounds,
  furniturePlacementError,
  type FurnitureItem,
} from "./officeLayout";
import { OfficeDressingRoom } from "./OfficeDressingRoom";
import { OfficeFurnitureEditor } from "./OfficeFurnitureEditor";
import { OfficeAgentActions } from "./OfficeAgentActions";
import { OfficePetsSchema, type OfficePetSettings } from "./OfficePet";
import {
  AGENT_STATE_LABELS,
  OfficeTeamsSchema,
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

const OfficeScene = lazy(() => import("./OfficeScene"));
const OptionalLayoutSchema = Schema.NullOr(OfficeLayoutSchema);
class SceneBoundary extends Component<
  { children: ReactNode; onRetry: () => void },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (
      <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-6">
        <p>The graphics device could not open the office.</p>
        <Button onClick={this.props.onRetry}>Try again</Button>
      </div>
    ) : (
      this.props.children
    );
  }
}

export function OfficeMode() {
  const projects = useProjects();
  const threads = useQuietThreadShells();
  const { environments } = useEnvironments();
  const [teams, setTeams] = useLocalStorage("agent-office.teams.v1", [], OfficeTeamsSchema);
  const floors = officeFloors(projects, teams);
  const [floorId, setFloorId] = useLocalStorage("agent-office.floor.v1", "", Schema.String);
  const floor = floors.find((entry) => entry.id === floorId) ?? floors[0]!;
  const agents = floorAgents(floor, threads);
  const connected = new Set(
    environments
      .filter((entry) => entry.connection.phase === "connected")
      .map((entry) => entry.environmentId),
  );
  const [legacyAppearances] = useLocalStorage(
    "agent-office.appearances.v1",
    DEFAULT_OFFICE_APPEARANCES,
    OfficeAppearancesSchema,
  );
  const [boundAppearances, setBoundAppearances] = useLocalStorage(
    "agent-office.bound-appearances.v1",
    {} as Record<string, CharacterAppearance>,
    BoundOfficeAppearancesSchema,
  );
  const [savedLayout, setSavedLayout] = useLocalStorage(
    `agent-office.floor-layout.v1:${floor.id}`,
    null,
    OptionalLayoutSchema,
  );
  const [legacyLayout] = useLocalStorage(
    "agent-office.layout.v1",
    DEFAULT_OFFICE_LAYOUT,
    OfficeLayoutSchema,
  );
  let capacity = Math.max(
    agents.length,
    savedLayout?.filter((item) => item.kind === "desk").length ?? 0,
  );
  if (
    savedLayout?.some((item) => {
      const b = furnitureBounds(item);
      return b.left < -6 || b.right > 6 || b.back < -5 || b.front > 5;
    })
  )
    capacity = Math.max(capacity, 4);
  if (
    savedLayout?.some((item) => {
      const b = furnitureBounds(item);
      return b.left < -10 || b.right > 10 || b.back < -7 || b.front > 7;
    })
  )
    capacity = Math.max(capacity, 9);
  const size = officeSize(capacity);
  const savedDepth = Math.max(
    0,
    ...(savedLayout ?? []).map((item) => {
      const b = furnitureBounds(item);
      return Math.max(Math.abs(b.back), Math.abs(b.front)) * 2;
    }),
  );
  const initialRoom = { ...size, depth: Math.max(size.depth, Math.ceil(savedDepth / 2) * 2) };
  const residents = agents.map((agent, index) => residentForAgent(agent, index, initialRoom));
  const defaults = defaultFloorLayout(residents, initialRoom);
  const initialLayout =
    initialRoom.name === "Cozy" && floor.id === floors[0]?.id
      ? defaults.map((item, index) => {
          const legacy =
            item.kind === "desk"
              ? legacyLayout.filter((entry) => entry.kind === "desk")[index]
              : legacyLayout.find((entry) => entry.id === item.id);
          return legacy ? { ...legacy, id: item.id } : item;
        })
      : defaults;
  const baseLayout = savedLayout ?? initialLayout;
  const states = Object.fromEntries(
    agents.map((agent) => [
      agent.id,
      officeAgentState(
        agent.thread,
        agent.project ? connected.has(agent.project.environmentId) : true,
      ),
    ]),
  );
  const requiredDesks = defaults.filter(
    (item) =>
      item.kind === "desk" &&
      (states[item.id.slice(5)] === "working" || states[item.id.slice(5)] === "preparing"),
  );
  const { layout, room } = withTaskDesks(baseLayout, requiredDesks, residents, initialRoom);
  const storedAppearances = Object.fromEntries(
    agents.map((agent) => [
      agent.id,
      boundAppearances[agent.id] ?? {
        ...legacyAppearances[agent.template.id],
        name: agent.project?.title.slice(0, 32) ?? agent.template.name,
        deskId: `desk-${agent.id}`,
      },
    ]),
  );
  const appearances = workingDeskAppearances(agents, states, storedAppearances, layout);
  const busyDeskIds = new Set(
    agents
      .filter((agent) => states[agent.id] === "working" || states[agent.id] === "preparing")
      .map((agent) => appearances[agent.id]?.deskId),
  );
  const animations = Object.fromEntries(
    agents.map((agent) => [
      agent.id,
      agentAnimation(states[agent.id] ?? "idle", appearances[agent.id]!),
    ]),
  );
  const attentionIds = new Set(
    agents
      .filter((agent) => states[agent.id] === "attention" || states[agent.id] === "error")
      .map((agent) => agent.id),
  );
  const [selectedId, setSelectedId] = useState("");
  const selected = agents.find((agent) => agent.id === selectedId) ?? agents[0]!;
  const resident = residents.find((entry) => entry.id === selected.id)!;
  const appearance = appearances[selected.id]!;
  const state = states[selected.id] ?? "idle";
  const [interaction, setInteraction] = useState<"menu" | "job" | "customize" | null>(null);
  const [panel, setPanel] = useState<"residents" | "furnish" | "teams">("residents");
  const [draft, setDraft] = useState<FurnitureItem | null>(null);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [history, setHistory] = useState<readonly (readonly FurnitureItem[])[]>([]);
  const [message, setMessage] = useState("");
  const [pets, setPets] = useLocalStorage(
    `agent-office.pets.v1:${floor.id}`,
    [] as readonly OfficePetSettings[],
    OfficePetsSchema,
  );
  const [teamName, setTeamName] = useState("");
  const [teamMembers, setTeamMembers] = useState<readonly string[]>([]);
  const [prompt, setPrompt] = useState("");
  const [newTask, setNewTask] = useState(false);
  const [pending, setPending] = useState(false);
  const sending = useRef(false);
  const submission = useRef<{
    key: string;
    commandId: ReturnType<typeof CommandId.make>;
    messageId: ReturnType<typeof newMessageId>;
  } | null>(null);
  const [paused, setPaused] = useLocalStorage(
    "agent-office.motion-paused.v1",
    false,
    Schema.Boolean,
  );
  const { palette, mode } = useActiveOfficeTheme();
  const [evening, setEvening] = useLocalStorage(
    `agent-office.evening.v2:${palette.id}:${mode}`,
    mode === "dark",
    Schema.Boolean,
  );
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [cameraRevision, setCameraRevision] = useState(0);
  const [sceneRevision, setSceneRevision] = useState(0);
  const [contextLost, setContextLost] = useState(false);
  const navigate = useNavigate();
  const backToCoding = useNavigateToMainApp();
  const newThread = useNewThreadHandler();
  const startTurn = useOrchestrationCommand(threadEnvironment.startTurn);
  const canOperate = useEnvironmentScope(
    selected.project?.environmentId ?? null,
    AuthOrchestrationOperateScope,
  );
  const editing = panel === "furnish";
  const motion = !paused && !reducedMotion;
  const jobBubble = useMediaQuery("(min-width: 1024px)") && !contextLost;
  const canCustomize = state === "idle" || state === "error";
  const showWardrobe = interaction === "customize" && canCustomize;
  const workingCount = agents.filter(
    (agent) => states[agent.id] === "working" || states[agent.id] === "preparing",
  ).length;

  const chooseFloor = (id: string) => {
    setFloorId(id);
    setSelectedId("");
    setInteraction(null);
    setDraft(null);
    setSelectedFurnitureId(null);
    setHistory([]);
    setPrompt("");
    setNewTask(false);
    setMessage("");
  };
  const updateAppearance = (next: CharacterAppearance) =>
    setBoundAppearances((current) => ({ ...current, [selected.id]: next }));
  const replaceLayout = (next: readonly FurnitureItem[]) => {
    setHistory((current) => [...current.slice(-19), layout]);
    setSavedLayout(next);
  };
  const placementError = (item: FurnitureItem) =>
    furniturePlacementError(item, layout, room, 120) ??
    (blocksResidentLane(item, residents) ? "Keep the residents' aisle clear." : null);
  const commitFurniture = (item: FurnitureItem) => {
    const error = placementError(item);
    if (error) {
      setMessage(error);
      return;
    }
    replaceLayout(
      layout.some((entry) => entry.id === item.id)
        ? layout.map((entry) => (entry.id === item.id ? item : entry))
        : [...layout, item],
    );
    setDraft(null);
    setSelectedFurnitureId(item.id);
    setMessage("Furniture saved. Undo is available.");
  };
  const beginFurniture = (kind: FurnitureItem["kind"]) => {
    let item: FurnitureItem = { id: randomUUID(), kind, x: 0, z: 0, rotation: 0, color: "#bc825b" };
    search: for (let z = -room.depth / 2 + 1; z <= room.depth / 2 - 1; z += 0.5)
      for (let x = -room.width / 2 + 1; x <= room.width / 2 - 1; x += 0.5) {
        const candidate = { ...item, x, z };
        if (!placementError(candidate)) {
          item = candidate;
          break search;
        }
      }
    setDraft(item);
  };
  const openFurniture = () => {
    setPanel("furnish");
    setInteraction(null);
    setDraft(null);
  };
  const pickUpFurniture = (id: string) => {
    const item = layout.find((entry) => entry.id === id);
    if (!item) return;
    if (busyDeskIds.has(id)) {
      setMessage("This desk is in use. Wait for its task to finish before moving it.");
      return;
    }
    setPanel("furnish");
    setInteraction(null);
    setSelectedFurnitureId(id);
    setDraft(item);
  };
  const selectAgent = (id: string) => {
    if (editing) return;
    setSelectedId(id);
    setInteraction("menu");
    setPrompt("");
    setMessage("");
    setNewTask(false);
  };
  const openSession = () => {
    if (!selected.thread) return;
    void navigate({
      to: "/$environmentId/$threadId",
      params: buildThreadRouteParams(
        scopeThreadRef(selected.thread.environmentId, selected.thread.id),
      ),
    });
  };
  const sendJob = async () => {
    const text = prompt.trim();
    const project = selected.project;
    if (
      !text ||
      !project ||
      !canOperate ||
      sending.current ||
      !connected.has(project.environmentId)
    )
      return;
    sending.current = true;
    setPending(true);
    setMessage("");
    if (!selected.thread || newTask) {
      const result = await settlePromise(() =>
        newThread(scopeProjectRef(project.environmentId, project.id), {
          prompt: text,
          envMode: "worktree",
        }),
      );
      sending.current = false;
      setPending(false);
      if (result._tag === "Failure") {
        const error = squashAtomCommandFailure(result);
        setMessage(error instanceof Error ? error.message : "Could not open the task composer.");
      }
      return;
    }
    const latest = readThreadShell(
      scopeThreadRef(selected.thread.environmentId, selected.thread.id),
    );
    if (!latest || !["idle", "error"].includes(officeAgentState(latest))) {
      sending.current = false;
      setPending(false);
      setMessage("This thread is busy or needs an answer. Open its coding session.");
      return;
    }
    if (sharedCheckoutBusy(latest, readThreadShells())) {
      sending.current = false;
      setPending(false);
      setMessage(
        "Another task is using this shared checkout. Choose New isolated task to use a separate worktree.",
      );
      return;
    }
    const key = JSON.stringify([selected.id, text]);
    if (submission.current?.key !== key)
      submission.current = {
        key,
        commandId: CommandId.make(randomUUID()),
        messageId: newMessageId(),
      };
    const result = await startTurn({
      environmentId: latest.environmentId,
      input: {
        commandId: submission.current.commandId,
        threadId: latest.id,
        message: { messageId: submission.current.messageId, role: "user", text, attachments: [] },
        runtimeMode: latest.runtimeMode,
        interactionMode: latest.interactionMode,
        dispatchMode: "start",
      },
    });
    sending.current = false;
    setPending(false);
    if (result._tag === "Failure") {
      const error = squashAtomCommandFailure(result);
      setMessage(error instanceof Error ? error.message : "Could not start this task.");
      return;
    }
    submission.current = null;
    setPrompt("");
    setInteraction(null);
    setMessage("Task accepted by T3 Code. Its live state will appear here.");
  };
  const adopt = (species: OfficePetSettings["species"]) => {
    if (pets.length >= 6) return;
    setPets((current) => [
      ...current,
      {
        id: randomUUID(),
        species,
        color: species === "dog" ? "#bc916d" : species === "cat" ? "#c0a28c" : "#eee6dc",
      },
    ]);
  };
  const jobForm =
    interaction === "job" && (canCustomize || newTask) ? (
      <form
        className="flex w-72 max-w-full flex-col gap-3 rounded-lg border border-border bg-popover text-popover-foreground p-4 shadow-md"
        onPointerDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          void sendJob();
        }}
      >
        <h3 className="text-sm font-medium">A job for {appearance.name}</h3>
        <Textarea
          aria-label="Task prompt"
          rows={5}
          value={prompt}
          placeholder="What should we build?"
          onChange={(event) => setPrompt(event.currentTarget.value)}
        />
        <Button
          type="submit"
          disabled={!prompt.trim() || pending || !canOperate || !selected.project}
        >
          {pending
            ? "Submitting..."
            : selected.thread && !newTask
              ? "Send to this thread"
              : "Review new task in composer"}
        </Button>
        <Button variant="ghost" size="sm" disabled={pending} onClick={() => setInteraction(null)}>
          Cancel
        </Button>
        <p className="text-2xs text-muted-foreground">
          {selected.thread && !newTask
            ? "Uses this thread's existing provider and permissions."
            : "New tasks open the standard composer with an isolated worktree selected. Review the model and workspace, then send."}
        </p>
        {!canOperate ? (
          <p className="text-2xs text-muted-foreground">This connection cannot start tasks.</p>
        ) : null}
      </form>
    ) : null;
  const menu =
    interaction === "menu" ? (
      <OfficeAgentActions
        state={state}
        onJob={() => {
          setNewTask(false);
          setInteraction("job");
        }}
        onCustomize={() => setInteraction("customize")}
        onOpen={openSession}
      />
    ) : jobBubble ? (
      jobForm
    ) : null;
  const retry = () => {
    setContextLost(false);
    setSceneRevision((current) => current + 1);
  };

  return (
    <SidebarInset
      {...workspaceAreaProps("office", 1, "Agent Office")}
      className="h-dvh min-h-0 overflow-hidden"
    >
      <WorkspacePageHeader electron={isElectron}>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <ArmchairIcon className="size-4" />
          <span className="truncate text-sm font-medium">Office Mode</span>
          <span className="text-3xs text-muted-foreground">{room.name}</span>
        </div>
        <div className="flex gap-2 [-webkit-app-region:no-drag]">
          <Button size="sm" variant="outline" onClick={openFurniture}>
            Furnish office
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void backToCoding()}>
            <ArrowLeftIcon /> Coding
          </Button>
        </div>
      </WorkspacePageHeader>
      {showWardrobe ? (
        <OfficeDressingRoom
          resident={resident}
          appearance={appearance}
          desks={layout.filter((item) => item.kind === "desk")}
          onChange={updateAppearance}
          onReset={() => updateAppearance(defaultAgentAppearance(selected))}
          onClose={() => setInteraction(null)}
          onFurnish={openFurniture}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-auto lg:flex-row lg:overflow-hidden">
          <nav
            className="flex shrink-0 gap-1 overflow-auto border-b border-sidebar-border bg-sidebar text-sidebar-foreground p-2 lg:w-44 lg:flex-col lg:border-r lg:border-b-0"
            aria-label="Office floors"
          >
            <p className="hidden px-2 py-2 text-xs font-medium text-muted-foreground lg:block">
              Project floors
            </p>
            {floors.map((entry, index) => (
              <button
                key={entry.id}
                type="button"
                aria-current={entry.id === floor.id ? "page" : undefined}
                onClick={() => chooseFloor(entry.id)}
                className={cn(
                  "flex min-w-28 items-center gap-2.5 rounded-md p-2 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:min-w-0",
                  entry.id === floor.id ? "bg-sidebar-row-selected" : "hover:bg-sidebar-row-hover",
                )}
              >
                <LayersIcon className="size-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-3xs text-sidebar-muted-foreground">
                    Floor {index + 1}
                  </span>
                  <span className="block truncate font-medium">{entry.name}</span>
                </span>
              </button>
            ))}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPanel("teams");
                setInteraction(null);
              }}
            >
              Shared project
            </Button>
            {floor.team ? (
              <Button
                size="compact"
                variant="ghost"
                onClick={() => {
                  setTeams((current) => current.filter((team) => `team:${team.id}` !== floor.id));
                  chooseFloor("");
                }}
              >
                Ungroup floor
              </Button>
            ) : null}
          </nav>
          <section
            className="relative flex min-h-[430px] min-w-0 flex-1 flex-col overflow-hidden bg-radial from-background to-sidebar text-foreground lg:min-h-0"
            aria-label="Live office scene"
          >
            <div className="absolute inset-x-4 top-4 z-20 flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-base font-semibold">{floor.name}</h1>
                <p className="text-xs text-muted-foreground">
                  {workingCount} of {agents.length} active
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Office theme"
                title="Office theme"
                onClick={() => void navigate({ to: "/settings/appearance", hash: "office-theme" })}
              >
                <PaletteIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-pressed={evening}
                aria-label="Toggle evening lighting"
                onClick={() => setEvening(!evening)}
              >
                {evening ? <MoonIcon /> : <SunIcon />}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Reset camera"
                onClick={() => setCameraRevision((current) => current + 1)}
              >
                <RotateCcwIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={paused ? "Resume animations" : "Pause animations"}
                disabled={reducedMotion}
                onClick={() => setPaused(!paused)}
              >
                {paused || reducedMotion ? <PlayIcon /> : <PauseIcon />}
              </Button>
            </div>
            <div className="relative mt-20 min-h-80 flex-1">
              <SceneBoundary key={sceneRevision} onRetry={retry}>
                {contextLost ? (
                  <div role="alert" className="p-8">
                    <Button onClick={retry}>Reopen graphics</Button>
                  </div>
                ) : (
                  <Suspense
                    fallback={
                      <p role="status" className="p-8 text-sm">
                        Opening this floor...
                      </p>
                    }
                  >
                    <OfficeScene
                      selectedId={selected.id}
                      residents={residents}
                      animations={animations}
                      attentionIds={attentionIds}
                      menu={menu}
                      pets={pets}
                      room={room}
                      motion={motion}
                      evening={evening}
                      cameraRevision={cameraRevision}
                      appearances={appearances}
                      layout={layout}
                      editing={editing}
                      selectedFurnitureId={selectedFurnitureId}
                      draft={draft}
                      placementError={draft ? placementError(draft) : null}
                      onSelect={selectAgent}
                      onContextLost={() => setContextLost(true)}
                      onFurnitureSelect={pickUpFurniture}
                      onFloorHover={(x, z) => {
                        const gx = Math.round(x * 2) / 2,
                          gz = Math.round(z * 2) / 2;
                        setDraft((current) =>
                          !current || (current.x === gx && current.z === gz)
                            ? current
                            : { ...current, x: gx, z: gz },
                        );
                      }}
                      onFloorClick={(x, z) => {
                        if (!draft) return;
                        const item = {
                          ...draft,
                          x: Math.round(x * 2) / 2,
                          z: Math.round(z * 2) / 2,
                        };
                        setDraft(item);
                        commitFurniture(item);
                      }}
                    />
                  </Suspense>
                )}
              </SceneBoundary>
            </div>
            <p className="relative px-6 pb-4 text-2xs text-muted-foreground">
              {editing
                ? "Click furniture to move it · Click a clear floor square to place"
                : "Select a resident to give a job or customize · ! means attention is needed"}
            </p>
          </section>
          <aside
            className="flex w-full shrink-0 flex-col gap-4 border-t border-sidebar-border bg-sidebar text-sidebar-foreground p-4 lg:w-72 lg:overflow-y-auto lg:border-t-0 lg:border-l"
            aria-label="Office controls"
          >
            <div className="grid grid-cols-3 gap-1 border-b border-sidebar-border pb-3">
              {(["residents", "furnish", "teams"] as const).map((tab) => (
                <Button
                  key={tab}
                  size="compact"
                  aria-pressed={panel === tab}
                  variant={panel === tab ? "secondary" : "ghost"}
                  onClick={() => {
                    setPanel(tab);
                    setDraft(null);
                    setInteraction(null);
                  }}
                >
                  {tab === "teams" ? "Projects" : tab === "furnish" ? "Furnish" : "Crew"}
                </Button>
              ))}
            </div>
            {panel === "teams" ? (
              <section className="flex flex-col gap-4">
                <h2 className="text-lg font-semibold">A shared project office</h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Group related projects on one floor to see their agents together and open each
                  task from the same office.
                </p>
                <Input
                  aria-label="Shared project name"
                  placeholder="Project / team name"
                  value={teamName}
                  maxLength={60}
                  onChange={(event) => setTeamName(event.currentTarget.value)}
                />
                <div className="flex flex-col gap-2">
                  {projects
                    .filter((project) => !project.archivedAt)
                    .map((project) => {
                      const key = officeProjectKey(project);
                      return (
                        <Button
                          key={key}
                          variant={teamMembers.includes(key) ? "secondary" : "outline"}
                          aria-pressed={teamMembers.includes(key)}
                          size="sm"
                          onClick={() =>
                            setTeamMembers((current) =>
                              current.includes(key)
                                ? current.filter((entry) => entry !== key)
                                : [...current, key],
                            )
                          }
                        >
                          {project.title}
                        </Button>
                      );
                    })}
                </div>
                <Button
                  disabled={!teamName.trim() || teamMembers.length < 2}
                  onClick={() => {
                    const id = randomUUID();
                    setTeams((current) => [
                      ...current
                        .map((team) => ({
                          ...team,
                          projectKeys: team.projectKeys.filter((key) => !teamMembers.includes(key)),
                        }))
                        .filter((team) => team.projectKeys.length),
                      { id, name: teamName.trim(), projectKeys: teamMembers },
                    ]);
                    chooseFloor(`team:${id}`);
                    setTeamName("");
                    setTeamMembers([]);
                    setPanel("residents");
                  }}
                >
                  Create shared floor
                </Button>
                <p className="text-2xs text-muted-foreground">
                  Threads in one existing project already share its office. Grouping is an office
                  view. Each task keeps its original coding session.
                </p>
              </section>
            ) : panel === "furnish" ? (
              <>
                <OfficeFurnitureEditor
                  layout={layout}
                  draft={draft}
                  selectedId={selectedFurnitureId}
                  error={draft ? placementError(draft) : null}
                  message={message}
                  limit={120}
                  onBegin={beginFurniture}
                  onSelect={(id) => {
                    setSelectedFurnitureId(id);
                    setDraft(null);
                  }}
                  onEdit={(item) => {
                    if (busyDeskIds.has(item.id)) {
                      setMessage("This desk is in use. Wait until the task finishes.");
                      return;
                    }
                    if (draft) setDraft(item);
                    else commitFurniture(item);
                  }}
                  onMove={(item) => pickUpFurniture(item.id)}
                  onPlace={() => {
                    if (draft) commitFurniture(draft);
                  }}
                  onCancel={() => setDraft(null)}
                  onRemove={(id) => {
                    if (busyDeskIds.has(id)) {
                      setMessage("An active task needs this desk.");
                      return;
                    }
                    replaceLayout(layout.filter((item) => item.id !== id));
                    setSelectedFurnitureId(null);
                  }}
                  onReset={() => {
                    if (busyDeskIds.size) {
                      setMessage("Wait for active tasks to finish before resetting the room.");
                      return;
                    }
                    replaceLayout(initialLayout);
                    setDraft(null);
                    setSelectedFurnitureId(null);
                  }}
                  canUndo={history.length > 0}
                  onUndo={() => {
                    const last = history.at(-1);
                    if (last) {
                      if (
                        layout.some(
                          (item) =>
                            busyDeskIds.has(item.id) &&
                            !last.some(
                              (previous) =>
                                previous.id === item.id &&
                                previous.x === item.x &&
                                previous.z === item.z &&
                                previous.rotation === item.rotation,
                            ),
                        )
                      ) {
                        setMessage(
                          "This undo would move an active desk. Wait for its task to finish.",
                        );
                        return;
                      }
                      setSavedLayout(last);
                      setHistory((current) => current.slice(0, -1));
                      setDraft(null);
                    }
                  }}
                />
                <section
                  className="flex flex-col gap-3 border-t border-border pt-4"
                  aria-label="Office pet shop"
                >
                  <h3 className="text-sm font-medium">Pet shop</h3>
                  <p className="text-2xs text-muted-foreground">
                    Free adoption · Up to six pets per floor · No real payments
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="compact"
                      variant="outline"
                      disabled={pets.length >= 6}
                      onClick={() => adopt("cat")}
                    >
                      <CatIcon /> Cat
                    </Button>
                    <Button
                      size="compact"
                      variant="outline"
                      disabled={pets.length >= 6}
                      onClick={() => adopt("dog")}
                    >
                      <DogIcon /> Dog
                    </Button>
                    <Button
                      size="compact"
                      variant="outline"
                      disabled={pets.length >= 6}
                      onClick={() => adopt("bunny")}
                    >
                      <RabbitIcon /> Bunny
                    </Button>
                  </div>
                  {pets.map((pet, index) => (
                    <div key={pet.id} className="flex items-center justify-between gap-2 text-xs">
                      <span>
                        {index + 1}. {pet.species}
                      </span>
                      <Button
                        size="compact"
                        variant="ghost"
                        onClick={() =>
                          setPets((current) => current.filter((entry) => entry.id !== pet.id))
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                  <p className="text-2xs text-muted-foreground">
                    Pets roam, sit, and do a cheeky grooming animation.
                  </p>
                </section>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-medium">Your crew</h2>
                  <Button
                    size="compact"
                    variant="ghost"
                    disabled={!selected.project || !canOperate}
                    onClick={() => {
                      setNewTask(true);
                      setInteraction("job");
                    }}
                  >
                    New isolated task
                  </Button>
                </div>
                {!floor.projects.length ? (
                  <p className="text-xs text-muted-foreground">
                    Add a project in the T3 sidebar to connect real tasks. These two companions keep
                    the lobby company.
                  </p>
                ) : null}
                <div className="-mx-2 flex flex-col gap-1">
                  {agents.map((agent) => (
                    <button
                      key={agent.id}
                      type="button"
                      aria-pressed={selected.id === agent.id}
                      onClick={() => selectAgent(agent.id)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        selected.id === agent.id
                          ? "bg-sidebar-row-selected"
                          : "hover:bg-sidebar-row-hover",
                      )}
                    >
                      <span
                        style={{
                          backgroundColor: `color-mix(in srgb, ${appearances[agent.id]!.shirt} 20%, var(--background))`,
                        }}
                        className="size-11 shrink-0 overflow-hidden rounded-md"
                        aria-hidden="true"
                      >
                        <OfficeCharacterPortrait avatar appearance={appearances[agent.id]!} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {appearances[agent.id]!.name}
                        </span>
                        <span className="block text-2xs text-sidebar-muted-foreground">
                          {AGENT_STATE_LABELS[states[agent.id] ?? "idle"]}
                        </span>
                        {agent.thread ? (
                          <span className="block truncate text-3xs text-sidebar-muted-foreground">
                            {agent.thread.title}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  ))}
                </div>
                {!jobBubble ? jobForm : null}
                <div className="flex flex-wrap gap-2">
                  {canCustomize ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setNewTask(false);
                          setInteraction("job");
                        }}
                      >
                        <MessageCircleIcon /> Give a job
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setInteraction("customize")}
                      >
                        <ShirtIcon /> Customize
                      </Button>
                    </>
                  ) : null}
                  {selected.thread ? (
                    <Button size="sm" variant="outline" onClick={openSession}>
                      Open coding session
                    </Button>
                  ) : null}
                </div>
                {state === "error" || state === "attention" ? (
                  <div className="border-t border-sidebar-border pt-2 text-xs leading-relaxed">
                    {state === "error" ? (
                      <p className="mt-2 text-muted-foreground">
                        {selected.thread?.runtime?.lastError ??
                          "Open the coding session to inspect the failure."}
                      </p>
                    ) : null}
                    {state === "attention" ? (
                      <p className="mt-2 text-muted-foreground">
                        {selected.thread?.hasPendingApprovals
                          ? "An approval is waiting."
                          : selected.thread?.hasPendingUserInput
                            ? "The agent has a question."
                            : "This task is waiting."}{" "}
                        Open its session to respond.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
            {message ? (
              <p role="status" className="text-xs leading-relaxed text-muted-foreground">
                {message}
              </p>
            ) : null}
          </aside>
        </div>
      )}
    </SidebarInset>
  );
}
