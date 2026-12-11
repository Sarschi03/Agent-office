/* oxlint-disable shadcn/no-raw-colors -- Three.js materials use scene colors, not CSS theme values. */
import { RoundedBox } from "@react-three/drei";
import type { FurnitureItem } from "./officeLayout";

const WOOD = "#bc825b";
const CREAM = "#f3dfbd";
const INK = "#39464c";

function Box({
  at,
  size,
  color,
  round = false,
}: {
  at: [number, number, number];
  size: [number, number, number];
  color: string;
  round?: boolean;
}) {
  const material = <meshStandardMaterial color={color} roughness={0.86} />;
  return round ? (
    <RoundedBox
      position={at}
      args={size}
      radius={Math.min(0.07, ...size.map((value) => value / 4))}
      smoothness={2}
      bevelSegments={1}
      castShadow
      receiveShadow
    >
      {material}
    </RoundedBox>
  ) : (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      {material}
    </mesh>
  );
}

function Plant({
  position,
  scale = 1,
  color = "#ce9577",
}: {
  position: [number, number, number];
  scale?: number;
  color?: string;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.29, 0.22, 0.48, 8]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.48, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.025, 8]} />
        <meshStandardMaterial color="#70513c" />
      </mesh>
      <Box at={[0, 0.83, 0]} size={[0.08, 0.7, 0.08]} color="#5c7446" />
      {(
        [
          [-0.23, 0.84, 0],
          [0.24, 1.1, 0.05],
          [0, 1.3, -0.08],
          [0.05, 0.95, 0.23],
        ] as const
      ).map(([x, y, z], i) => (
        <mesh key={y} position={[x, y, z]} rotation={[0.2, i, i % 2 ? -0.6 : 0.6]} castShadow>
          <sphereGeometry args={[0.32, 7, 5]} />
          <meshStandardMaterial color={i % 2 ? "#739c5c" : "#98b86c"} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Mug({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.11, 0.09, 0.2, 12]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0.12, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.065, 0.024, 5, 12]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.102, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.01, 12]} />
        <meshStandardMaterial color="#64432c" />
      </mesh>
    </group>
  );
}

function Desk({ accent }: { accent: string }) {
  return (
    <group position={[0, 0, -0.575]}>
      <Box at={[0, 1.22, 0]} size={[2.6, 0.17, 1.35]} color={CREAM} round />
      {[-1.05, 1.05].map((leg) => (
        <Box key={leg} at={[leg, 0.59, 0]} size={[0.17, 1.15, 1.1]} color={WOOD} />
      ))}
      <Box at={[0, 1.38, -0.22]} size={[0.52, 0.06, 0.3]} color={INK} round />
      <Box at={[0, 1.6, -0.3]} size={[0.09, 0.4, 0.1]} color={INK} />
      <Box at={[0, 1.97, -0.3]} size={[1.12, 0.72, 0.1]} color={INK} round />
      <Box at={[0, 1.98, -0.24]} size={[0.98, 0.58, 0.025]} color="#aec8bf" />
      {Array.from({ length: 4 }, (_, row) => (
        <Box
          key={row}
          at={[-0.12 + (row % 2) * 0.1, 2.14 - row * 0.105, -0.22]}
          size={[row % 2 ? 0.36 : 0.56, 0.025, 0.015]}
          color={row % 2 ? "#678f8b" : "#f1ead4"}
        />
      ))}
      <Box at={[-0.1, 1.34, 0.31]} size={[0.72, 0.06, 0.27]} color="#d9cdb5" round />
      {[0, 1, 2].map((row) => (
        <Box
          key={row}
          at={[-0.1, 1.375, 0.23 + row * 0.07]}
          size={[0.6, 0.01, 0.025]}
          color="#a59e90"
        />
      ))}
      <Box at={[0.52, 1.35, 0.3]} size={[0.14, 0.08, 0.2]} color={accent} round />
      <Mug position={[0.99, 1.42, 0.25]} color={accent} />
      <Plant position={[-0.98, 1.32, -0.25]} scale={0.38} />
      <group position={[0, 0, 1.32]}>
        <Box at={[0, 0.63, 0]} size={[0.78, 0.16, 0.7]} color={accent} round />
        <Box at={[0, 1, 0.3]} size={[0.78, 0.7, 0.13]} color={accent} round />
        <Box at={[0, 0.33, 0]} size={[0.1, 0.6, 0.1]} color={INK} />
        <Box at={[0, 0.08, 0]} size={[0.78, 0.08, 0.1]} color={INK} />
        <Box at={[0, 0.08, 0]} size={[0.1, 0.08, 0.7]} color={INK} />
      </group>
    </group>
  );
}

function Books({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {["#bc7566", "#e6b94f", "#8ba59c", "#eee2b9", "#6e8e9a"].map((color, i) => (
        <group key={color} position={[i * 0.15, 0, 0]}>
          <Box
            at={[0, 0.24 + (i % 2) * 0.04, 0]}
            size={[0.12, 0.48 + (i % 2) * 0.08, 0.3]}
            color={color}
          />
          <Box at={[0, 0.35, 0.155]} size={[0.08, 0.03, 0.01]} color={CREAM} />
        </group>
      ))}
    </group>
  );
}

export function OfficeRoom({
  evening,
  width = 12,
  depth = 10,
}: {
  evening: boolean;
  width?: number;
  depth?: number;
}) {
  return (
    <group>
      <Box at={[0, -0.24, 0]} size={[width + 0.4, 0.46, depth + 0.4]} color="#a86453" round />
      <Box at={[0, 0, 0]} size={[width, 0.08, depth]} color="#cc9d78" />
      {Array.from({ length: Math.floor(width) }, (_, i) => (
        <Box
          key={i}
          at={[-width / 2 + 0.5 + i, 0.046, 0]}
          size={[0.015, 0.012, depth]}
          color="#bb8b68"
        />
      ))}
      {[-2.5, 0, 2.5].map((z) => (
        <Box key={z} at={[0, 0.048, z]} size={[width, 0.01, 0.012]} color="#bb8b68" />
      ))}
      <Box at={[0, 1.85, -depth / 2]} size={[width + 0.2, 3.7, 0.2]} color="#ecd2b7" />
      <Box at={[-width / 2, 1.85, 0]} size={[0.2, 3.7, depth]} color="#e0bba2" />
      <Box at={[0, 0.17, -depth / 2 + 0.15]} size={[width, 0.24, 0.1]} color={CREAM} />
      <Box at={[-width / 2 + 0.15, 0.17, 0]} size={[0.1, 0.24, depth]} color={CREAM} />
      <Box at={[0, 3.72, -depth / 2]} size={[width + 0.3, 0.13, 0.28]} color={CREAM} />
      <Box at={[-width / 2, 3.72, 0]} size={[0.28, 0.13, depth + 0.2]} color={CREAM} />

      <group position={[-1.5, 2.4, -depth / 2 + 0.18]}>
        <Box at={[0, 0, 0]} size={[3, 1.65, 0.13]} color={WOOD} />
        <Box at={[0, 0, 0.08]} size={[2.78, 1.43, 0.04]} color={evening ? "#7b8fba" : "#c0dadd"} />
        <mesh position={[0.77, 0.35, 0.115]}>
          <circleGeometry args={[0.23, 24]} />
          <meshBasicMaterial color={evening ? "#f2e7b2" : "#fff1c6"} />
        </mesh>
        <Box at={[0, 0, 0.14]} size={[0.07, 1.5, 0.07]} color={CREAM} />
        <Box at={[0, 0, 0.14]} size={[2.85, 0.07, 0.07]} color={CREAM} />
        <Box at={[0, -0.87, 0.18]} size={[3.2, 0.12, 0.4]} color={CREAM} round />
      </group>

      <group position={[3.1, 2.45, -depth / 2 + 0.2]}>
        <Box at={[0, 0, 0]} size={[1.8, 1.25, 0.14]} color={WOOD} />
        <Box at={[0, 0, 0.09]} size={[1.63, 1.08, 0.035]} color="#f0e7ce" />
        {(
          [
            [-0.45, 0.2],
            [0, -0.05],
            [0.42, 0.22],
          ] as const
        ).map(([x, y], i) => (
          <Box
            key={x}
            at={[x, y, 0.12]}
            size={[0.3, 0.28, 0.025]}
            color={["#e3b854", "#86a99b", "#d58e7a"][i] ?? CREAM}
          />
        ))}
      </group>
      <group position={[-width / 2 + 0.17, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <Box at={[0, 0, 0]} size={[1.3, 1.65, 0.12]} color={WOOD} />
        <Box at={[0, 0, 0.08]} size={[1.13, 1.48, 0.035]} color="#f3e4c6" />
        <mesh position={[0, 0.25, 0.11]}>
          <circleGeometry args={[0.3, 20]} />
          <meshStandardMaterial color="#daaa62" />
        </mesh>
        <Box at={[0, -0.39, 0.13]} size={[0.75, 0.22, 0.03]} color="#7d9d87" />
      </group>
    </group>
  );
}

export function OfficeFurniture({ item, evening }: { item: FurnitureItem; evening: boolean }) {
  switch (item.kind) {
    case "desk":
      return <Desk accent={item.color} />;
    case "couch":
      return (
        <group>
          <Box at={[0, 0.34, 0]} size={[2.8, 0.4, 1.1]} color="#a36251" round />
          <Box at={[0, 0.65, -0.42]} size={[2.8, 0.95, 0.3]} color={item.color} round />
          {[-0.65, 0.65].map((x) => (
            <Box key={x} at={[x, 0.62, 0.08]} size={[1.22, 0.25, 0.83]} color="#dfa27f" round />
          ))}
          {[-1.4, 1.4].map((x) => (
            <Box key={x} at={[x, 0.65, 0]} size={[0.24, 0.65, 1.15]} color={item.color} round />
          ))}
          <Box at={[-0.85, 0.94, -0.1]} size={[0.5, 0.45, 0.2]} color="#ead7a8" round />
          <Box at={[0.85, 0.94, -0.1]} size={[0.5, 0.45, 0.2]} color="#73998d" round />
        </group>
      );
    case "table":
      return (
        <group>
          <Box at={[0, 0.55, 0]} size={[1.25, 0.15, 1.7]} color={item.color} round />
          {[-0.43, 0.43].map((x) =>
            [-0.63, 0.63].map((z) => (
              <Box key={`${x}:${z}`} at={[x, 0.26, z]} size={[0.12, 0.52, 0.12]} color={WOOD} />
            )),
          )}
          <Box at={[0, 0.67, -0.35]} size={[0.65, 0.1, 0.48]} color="#74968e" />
          <Box at={[0, 0.74, -0.35]} size={[0.58, 0.05, 0.43]} color="#edd29e" />
          <Mug position={[0.22, 0.74, 0.4]} color="#cc8473" />
        </group>
      );
    case "shelf":
      return (
        <group>
          {[-0.65, 0.65].map((x) => (
            <Box key={x} at={[x, 1.05, 0]} size={[0.12, 2.1, 0.7]} color={item.color} />
          ))}
          {[0.15, 0.9, 1.65].map((y) => (
            <group key={y}>
              <Box at={[0, y, 0]} size={[1.5, 0.12, 0.75]} color={CREAM} />
              <Books position={[-0.45, y + 0.06, 0]} />
            </group>
          ))}
          <Plant position={[0.35, 1.72, 0]} scale={0.58} />
        </group>
      );
    case "plant":
      return <Plant position={[0, 0.06, 0]} color={item.color} />;
    case "lamp":
      return (
        <group>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.35, 0.12, 16]} />
            <meshStandardMaterial color={INK} />
          </mesh>
          <Box at={[0, 1.2, 0]} size={[0.06, 2.3, 0.06]} color={INK} />
          <mesh position={[0, 2.35, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.5, 0.5, 12, 1, true]} />
            <meshStandardMaterial
              color={item.color}
              side={2}
              emissive="#f0c180"
              emissiveIntensity={evening ? 0.5 : 0.12}
            />
          </mesh>
          <pointLight
            position={[0, 2.12, 0]}
            intensity={evening ? 7 : 2}
            color="#ffcf8e"
            distance={5}
            decay={2}
          />
        </group>
      );
    case "rug":
      return (
        <group>
          <Box at={[0, 0.065, 0]} size={[6.4, 0.035, 3.4]} color={item.color} round />
          <Box at={[0, 0.087, 0]} size={[5.95, 0.012, 2.95]} color={item.color} round />
        </group>
      );
  }
}
