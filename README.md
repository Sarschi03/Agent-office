# Agent Office

A cozy 3D office for real AI coding agents, built as a fork of [T3 Code](https://github.com/pingdotgg/t3code).

Agent Office turns projects and coding threads into an interactive workspace populated by customizable characters. Watch agents work at their computers, notice when they need your attention, and give them their next job from inside the office.

The original T3 Code interface is available alongside Office Mode. Agent Office reuses its provider integrations, authentication, sessions, terminals, Git tools, and Electron desktop architecture.

## Features

- **Live agents:** Characters reflect actual thread states. Working agents type at desks; questions, approvals, and failures show attention bubbles.
- **A growing crew:** Each project has a persistent character identity, with additional characters for concurrent tasks and at least two residents per office.
- **Three office sizes:** Cozy, Studio, and Headquarters adapt to the crew and available furniture space.
- **Project floors:** Switch between independent project offices, or group related projects on a shared floor.
- **Character customization:** Rename residents, choose human, cat, or bunny appearances, and change hair, clothing, colors, accessories, and desk assignments.
- **A cloud dressing room:** Customize a still pixel-art character portrait against a pixel-cloud background.
- **Idle personality:** Available characters stroll around; characters wearing headphones dance instead.
- **Character actions:** Click a character to give it a job, customize it, or open its underlying coding session. Desktop job prompts appear in a floating conversation panel.
- **Office furnishing:** Place, move, rotate, recolor, and remove procedural furniture using a grid with collision checks and undo.
- **Office pets:** Adopt cats, dogs, and bunnies for free. Pets roam and perform playful grooming animations.
- **Cozy presentation:** Isometric camera controls, soft lighting, matching light surroundings, and a day/evening toggle.
- **Motion controls:** Pause animation or follow the system's reduced-motion preference.

Characters, furniture, and pets are generated in code; no external 3D model downloads are required.

## Run locally

### Install vp

This repository uses [Vite+](https://viteplus.dev/guide/) and its `vp` command. Use the Node version pinned in `package.json` when working on this checkout.

**Windows PowerShell:**

```powershell
irm https://vite.plus/ps1 | iex
```

**macOS / Linux:**

```sh
curl -fsSL https://vite.plus | bash
```

Reopen your terminal after installation if `vp` is not recognized. On Windows, the executable is normally installed in `%LOCALAPPDATA%\vite-plus\bin`.

### Clone, install, and start

```sh
git clone https://github.com/Sarschi03/Agent-office.git
cd Agent-office
vp i
vp run dev --home-dir .t3
```

Use the complete pairing URL printed by the server to connect your browser. The development ports can vary; use the URL from your terminal.

The explicit `--home-dir .t3` keeps development data inside this checkout. Do not point development at an installed T3 Code instance's live data directory.

Once connected, open **Office Mode** from the sidebar or command palette. Use **Coding** to return to the original interface.

### Connect a coding provider

Real coding tasks use the providers supported by the underlying T3 Code checkout. Install and authenticate your chosen provider, then configure it through T3 Code's normal settings and composer. Provider access and usage costs remain your responsibility.

For a local demonstration without a paid agent turn, the development server registers **Replay (dev)** with recorded scenarios. These are replayed fixtures rather than live model output.

### Desktop development

```sh
vp run dev:desktop --home-dir .t3
```

The repository retains Electron tooling for Windows, macOS, and Linux. Agent Office is currently a source-development project; it does not yet publish its own packaged desktop releases. Installing upstream T3 Code will not install this fork's Office Mode.

## Using the office

1. Add projects through the existing T3 Code interface. Their threads appear in the corresponding office.
2. Select a floor to see that project's crew. Use **Shared project** to bring related projects together.
3. Click an available character and choose **Give a job** or **Customize**.
4. Continue an existing thread from its job prompt, or choose **New isolated task** to review a new task in the normal composer with a worktree selected.
5. Open a character's coding session to answer questions, approve requests, inspect output, or use the terminal and Git tools.
6. Choose **Furnish office** to edit the room or adopt a pet.
7. Choose **Settings > Appearance > Office Mode** to set a fixed office theme or pick custom background and accent colors.

Animations never launch coding actions. Existing-thread jobs use the normal guarded T3 command path. The office blocks starting another task in a shared checkout that is already busy, and desks used by active tasks are protected from furniture edits.

## Current scope

Office Mode is available in the web frontend and the Electron desktop client that wraps it. The separate React Native mobile client retains the existing T3 Code experience.

Shared floors organize existing projects and sessions visually. They do not automatically plan work, delegate tasks, merge changes, or create a separate orchestration runtime.

Appearance settings, office groups, pets, furniture layouts, lighting, and motion preferences are stored locally in the current browser or desktop profile. They do not sync between devices. The 3D office requires WebGL.

Automated checks cover task-state mapping, project grouping, checkout guards, desk allocation, layout collision rules, and React compiler compatibility. Interactive visual and animation verification remains work in progress.

## Technology and repository

- **Frontend:** React, TypeScript, Vite, React Three Fiber, Three.js, and Drei.
- **Desktop:** Electron, using the existing T3 Code packaging architecture.
- **Agent infrastructure:** T3 Code's Node server, typed WebSocket contracts, orchestration, and provider adapters.
- **Package tooling:** Vite+ (`vp`) and the repository's existing workspace setup.

| Location                               | Purpose                                                                    |
| -------------------------------------- | -------------------------------------------------------------------------- |
| `apps/web/src/components/office`       | Office scene, characters, wardrobe, furniture, pets, and live task adapter |
| `apps/web/src/routes/_chat.office.tsx` | Office Mode route                                                          |
| `apps/server`                          | Existing server, orchestration, and agent providers                        |
| `apps/desktop`                         | Electron shell and desktop tooling                                         |
| `apps/mobile`                          | Existing React Native client                                               |
| `packages/client-runtime`              | Shared client state and command infrastructure                             |
| `packages/contracts`                   | Typed client/server contracts                                              |

See the [development guide](docs/operations/development.md) for additional setup and the [appearance guide](docs/user/appearance.md#office-mode) for Office Mode usage.

## Credits and license

Agent Office is based on [T3 Code by T3 Tools](https://github.com/pingdotgg/t3code). This fork preserves the existing application architecture and upstream history.

Distributed under the [MIT license](LICENSE). Upstream copyright and third-party notices are retained.
