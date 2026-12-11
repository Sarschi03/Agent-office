import { useEffect, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Grid, OrbitControls, OrthographicCamera } from "@react-three/drei";

import { OfficeCharacter } from "./OfficeCharacter";
import { OfficeFurniture, OfficeRoom } from "./OfficeRoom";
import { type OfficeAnimation, type OfficeResident } from "./officeCharacters";
import { furnitureBounds, type FurnitureItem } from "./officeLayout";
import type { CharacterAppearance } from "./officeAppearance";
import type { OfficeSize } from "./officeAgents";
import { OfficePet, type OfficePetSettings } from "./OfficePet";

function deskStation(item: FurnitureItem | undefined) {
  if (!item) return null;
  const heading = (item.rotation * Math.PI) / 2;
  return { x: item.x + Math.sin(heading) * 0.745, z: item.z + Math.cos(heading) * 0.745, heading };
}

function SceneClock({ motion, onContextLost }: { motion: boolean; onContextLost: () => void }) {
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- drives demand rendering at 24 fps only while the office is visible and motion is enabled
  useEffect(() => {
    if (!motion) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") invalidate();
    }, 1000 / 24);
    return () => window.clearInterval(timer);
  }, [invalidate, motion]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- surfaces GPU context loss with a recoverable fallback instead of leaving a blank canvas
  useEffect(() => {
    const canvas = gl.domElement;
    const handleLoss = (event: Event) => {
      event.preventDefault();
      onContextLost();
    };
    canvas.addEventListener("webglcontextlost", handleLoss);
    return () => canvas.removeEventListener("webglcontextlost", handleLoss);
  }, [gl, onContextLost]);

  return null;
}

function CameraRig({ editing, room }: { editing: boolean; room: OfficeSize }) {
  const size = useThree((state) => state.size);
  return (
    <>
      <OrthographicCamera
        makeDefault
        position={[15, 13, 17]}
        zoom={Math.min(size.width / (room.width + 6), size.height / (room.depth + 3.5))}
        near={0.1}
        far={100}
      />
      <OrbitControls
        makeDefault
        target={[0, 1, 0]}
        enablePan={false}
        enableRotate={!editing}
        enableDamping={false}
        minZoom={5}
        maxZoom={120}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2.65}
        minAzimuthAngle={0.05}
        maxAzimuthAngle={Math.PI / 2 - 0.05}
      />
    </>
  );
}

export default function OfficeScene({
  selectedId,
  animations,
  residents,
  room,
  attentionIds,
  menu,
  pets,
  motion,
  evening,
  cameraRevision,
  onSelect,
  onContextLost,
  appearances,
  layout,
  editing,
  selectedFurnitureId,
  draft,
  placementError,
  onFurnitureSelect,
  onFloorHover,
  onFloorClick,
}: {
  selectedId: string;
  animations: Record<string, OfficeAnimation>;
  residents: readonly OfficeResident[];
  room: OfficeSize;
  attentionIds: ReadonlySet<string>;
  menu: ReactNode;
  pets: readonly OfficePetSettings[];
  motion: boolean;
  evening: boolean;
  cameraRevision: number;
  onSelect: (id: string) => void;
  onContextLost: () => void;
  appearances: Record<OfficeResident["id"], CharacterAppearance>;
  layout: readonly FurnitureItem[];
  editing: boolean;
  selectedFurnitureId: string | null;
  draft: FurnitureItem | null;
  placementError: string | null;
  onFurnitureSelect: (id: string) => void;
  onFloorHover: (x: number, z: number) => void;
  onFloorClick: (x: number, z: number) => void;
}) {
  const highlighted = draft ?? layout.find((item) => item.id === selectedFurnitureId);
  const footprint = highlighted ? furnitureBounds(highlighted) : null;
  return (
    <Canvas
      orthographic
      frameloop="demand"
      dpr={[1, 1.5]}
      shadows="soft"
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      fallback={
        <p className="p-8 text-center text-sm text-muted-foreground">
          This device does not support WebGL. You can return to the coding interface at any time.
        </p>
      }
      aria-label="Interactive isometric office with live coding agents. Use the crew buttons to select a character."
    >
      <CameraRig key={cameraRevision + room.name} editing={editing} room={room} />
      <SceneClock motion={motion && !editing} onContextLost={onContextLost} />
      <ambientLight intensity={evening ? 0.65 : 1.1} color={evening ? "#c2c8ee" : "#fff0dc"} />
      <hemisphereLight args={["#fff1d6", "#b49b89", 1.2]} />
      <directionalLight
        position={[-3, 12, 8]}
        color={evening ? "#d7ccf4" : "#fff0d2"}
        intensity={evening ? 1.4 : 2.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-room.width / 2 - 2}
        shadow-camera-right={room.width / 2 + 2}
        shadow-camera-top={room.depth / 2 + 4}
        shadow-camera-bottom={-room.depth / 2 - 4}
        shadow-normalBias={0.04}
      />
      <OfficeRoom evening={evening} width={room.width} depth={room.depth} />
      {layout
        .filter((item) => item.id !== draft?.id)
        .map((item) => (
          <group
            key={item.id}
            position={[item.x, 0, item.z]}
            rotation={[0, (item.rotation * Math.PI) / 2, 0]}
            onClick={(event) => {
              event.stopPropagation();
              if (draft) onFloorClick(event.point.x, event.point.z);
              else onFurnitureSelect(item.id);
            }}
            onPointerMove={(event) => {
              if (!editing || !draft) return;
              event.stopPropagation();
              onFloorHover(event.point.x, event.point.z);
            }}
          >
            <OfficeFurniture item={item} evening={evening} />
          </group>
        ))}
      {editing && draft ? (
        <group position={[draft.x, 0, draft.z]} rotation={[0, (draft.rotation * Math.PI) / 2, 0]}>
          <OfficeFurniture item={draft} evening={evening} />
        </group>
      ) : null}
      {editing ? (
        <group>
          <Grid
            args={[room.width, room.depth]}
            position={[0, 0.105, 0]}
            cellSize={0.5}
            sectionSize={2.5}
            cellColor="#a49b87"
            sectionColor="#726b5e"
            fadeDistance={25}
          />
          <mesh
            position={[0, 0.05, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onPointerMove={(event) => {
              event.stopPropagation();
              onFloorHover(event.point.x, event.point.z);
            }}
            onClick={(event) => {
              event.stopPropagation();
              onFloorClick(event.point.x, event.point.z);
            }}
          >
            <planeGeometry args={[room.width, room.depth]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      ) : null}
      {editing && highlighted && footprint ? (
        <mesh position={[highlighted.x, 0.13, highlighted.z]} raycast={() => undefined}>
          <boxGeometry args={[footprint.width, 0.025, footprint.depth]} />
          <meshBasicMaterial
            color={placementError ? "#dc776d" : "#74a990"}
            transparent
            opacity={0.4}
            depthWrite={false}
          />
        </mesh>
      ) : null}
      {residents.map((resident) => (
        <OfficeCharacter
          key={resident.id}
          resident={resident}
          appearance={appearances[resident.id]!}
          station={deskStation(
            layout.find(
              (item) =>
                item.id === (appearances[resident.id]?.deskId ?? `desk-${resident.id}`) &&
                item.kind === "desk",
            ),
          )}
          selected={selectedId === resident.id}
          animation={animations[resident.id] ?? "idle"}
          motion={motion && !editing && !(selectedId === resident.id && menu)}
          attention={attentionIds.has(resident.id)}
          layout={layout}
          actionMenu={selectedId === resident.id ? menu : null}
          onSelect={() => onSelect(resident.id)}
        />
      ))}
      {pets.map((pet, index) => (
        <OfficePet
          key={pet.id}
          pet={pet}
          index={index}
          room={room}
          layout={layout}
          motion={motion && !editing}
        />
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
    </Canvas>
  );
}
