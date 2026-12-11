/* oxlint-disable shadcn/no-raw-colors -- Three.js materials use scene colors, not CSS theme values. */
import { Billboard, Html, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import { MathUtils, type Group } from "three";

import type { OfficeAnimation, OfficeResident } from "./officeCharacters";
import { officePatrolPose } from "./officePatrol";
import type { CharacterAppearance } from "./officeAppearance";
import { furnitureBounds, type FurnitureItem } from "./officeLayout";

function Block({
  position,
  size,
  color,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
}) {
  return (
    <RoundedBox
      args={size}
      position={position}
      radius={Math.min(0.04, ...size.map((value) => value / 4))}
      smoothness={2}
      bevelSegments={1}
      castShadow
    >
      <meshStandardMaterial color={color} roughness={0.85} />
    </RoundedBox>
  );
}

export function OfficeCharacter({
  resident,
  appearance,
  station,
  animation,
  selected,
  motion,
  onSelect,
  layout = [],
  attention = false,
  actionMenu = null,
}: {
  resident: OfficeResident;
  appearance: CharacterAppearance;
  station: { x: number; z: number; heading: number } | null;
  animation: OfficeAnimation;
  selected: boolean;
  motion: boolean;
  onSelect: () => void;
  layout?: readonly FurnitureItem[];
  attention?: boolean;
  actionMenu?: ReactNode;
}) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);
  const time = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    if (motion) time.current += dt;
    const t = time.current + resident.desk * 1.8;
    const legacyPose = officePatrolPose(resident.id, time.current);
    const pose = resident.patrolId
      ? {
          x: resident.position[0] + Math.sin(time.current * 0.8) * 0.5,
          z: resident.position[2] + Math.sin(time.current * 0.4) * 0.08,
          heading: Math.atan2(Math.cos(time.current * 0.8), Math.cos(time.current * 0.4) * 0.08),
          walking: time.current % 20 < 14,
        }
      : legacyPose;
    const roaming = animation === "roaming" || animation === "walking";
    const dancing = animation === "dancing";
    const walk = roaming && pose.walking;
    const wave = Math.sin(t * (walk ? 9 : 3));
    const seated = animation === "sitting" || animation === "typing";
    const typing = animation === "typing";
    const celebrate = animation === "celebrating";
    const thinking = animation === "thinking";
    const waiting = animation === "waiting";
    const error = animation === "error";
    const blend = motion ? 1 - Math.exp(-dt * 10) : 1;

    if (root.current) {
      const x = MathUtils.lerp(
        root.current.position.x,
        roaming && pose.walking ? pose.x : seated && station ? station.x : resident.position[0],
        blend,
      );
      const z = MathUtils.lerp(
        root.current.position.z,
        roaming && pose.walking ? pose.z : seated && station ? station.z : resident.position[2],
        blend,
      );
      const blocked =
        roaming &&
        layout.some((item) => {
          if (item.kind === "rug") return false;
          const bounds = furnitureBounds(item);
          const inside = (px: number, pz: number) =>
            px > bounds.left - 0.35 &&
            px < bounds.right + 0.35 &&
            pz > bounds.back - 0.35 &&
            pz < bounds.front + 0.35;
          return (
            inside(x, z) && !inside(root.current?.position.x ?? x, root.current?.position.z ?? z)
          );
        });
      if (!blocked) root.current.position.set(x, 0, z);
      const heading = roaming ? pose.heading : seated && station ? station.heading : 0;
      const turn = Math.atan2(
        Math.sin(heading - root.current.rotation.y),
        Math.cos(heading - root.current.rotation.y),
      );
      root.current.rotation.y += turn * blend;
    }

    if (body.current) {
      body.current.position.y = MathUtils.lerp(
        body.current.position.y,
        seated
          ? 0.12
          : celebrate
            ? Math.abs(Math.sin(t * 5)) * 0.22
            : dancing
              ? Math.abs(Math.sin(t * 6)) * 0.1
              : Math.sin(t * 2) * 0.025,
        blend,
      );
      body.current.position.x = MathUtils.lerp(body.current.position.x, 0, blend);
      body.current.position.z = MathUtils.lerp(body.current.position.z, 0, blend);
      body.current.rotation.z = MathUtils.lerp(
        body.current.rotation.z,
        error ? Math.sin(t * 12) * 0.06 : dancing ? Math.sin(t * 6) * 0.12 : 0,
        blend,
      );
      body.current.rotation.y = MathUtils.lerp(
        body.current.rotation.y,
        roaming ? 0 : seated ? Math.PI : dancing ? Math.sin(t * 3) * 0.35 : 0.22,
        blend,
      );
    }
    if (head.current) {
      head.current.rotation.z = MathUtils.lerp(
        head.current.rotation.z,
        thinking ? -0.17 : waiting ? Math.sin(t * 1.5) * 0.1 : wave * 0.025,
        blend,
      );
      head.current.rotation.x = MathUtils.lerp(
        head.current.rotation.x,
        error ? 0.24 : typing ? 0.12 : 0,
        blend,
      );
      head.current.scale.y = Math.sin(t * 0.7) > 0.997 ? 0.97 : 1;
    }
    for (const [arm, side] of [
      [leftArm.current, -1],
      [rightArm.current, 1],
    ] as const) {
      if (!arm) continue;
      const raise = celebrate
        ? 2.55 + wave * 0.15
        : dancing
          ? 0.6 + Math.sin(t * 6 + side) * 0.4
          : waiting && side === 1
            ? 2 + wave * 0.2
            : 0.08;
      arm.rotation.z = MathUtils.lerp(arm.rotation.z, -side * raise, blend);
      arm.rotation.x = MathUtils.lerp(
        arm.rotation.x,
        dancing
          ? Math.sin(t * 6 + side) * 0.6
          : typing
            ? -1.1 + Math.sin(t * 16 + side) * 0.1
            : thinking && side === 1
              ? -1.8
              : walk
                ? wave * side * 0.6
                : 0,
        blend,
      );
    }
    for (const [leg, side] of [
      [leftLeg.current, -1],
      [rightLeg.current, 1],
    ] as const) {
      if (leg)
        leg.rotation.x = MathUtils.lerp(
          leg.rotation.x,
          seated ? -1.35 : walk ? -wave * side * 0.6 : dancing ? Math.sin(t * 6 + side) * 0.25 : 0,
          blend,
        );
    }
  });

  return (
    <group
      ref={root}
      position={[...resident.position]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
    >
      {actionMenu ? (
        <Html center position={[0, 3.35, 0]} zIndexRange={[30, 10]}>
          {actionMenu}
        </Html>
      ) : null}
      {attention ? (
        <Billboard position={[0, 2.95, 0]}>
          <RoundedBox args={[0.52, 0.45, 0.12]} radius={0.07} smoothness={2} bevelSegments={1}>
            <meshStandardMaterial color={animation === "error" ? "#e9a39a" : "#ffedb1"} />
          </RoundedBox>
          <mesh position={[0, -0.23, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.13, 0.13, 0.08]} />
            <meshStandardMaterial color={animation === "error" ? "#e9a39a" : "#ffedb1"} />
          </mesh>
          <Block position={[0, 0.05, 0.075]} size={[0.055, 0.16, 0.025]} color="#554b42" />
          <Block position={[0, -0.095, 0.075]} size={[0.055, 0.055, 0.025]} color="#554b42" />
        </Billboard>
      ) : null}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[0.48, selected ? 0.56 : 0.5, 40]} />
        <meshBasicMaterial
          color={selected ? "#f5d388" : "#d4c5ac"}
          transparent
          opacity={selected ? 1 : 0.4}
        />
      </mesh>
      <group ref={body}>
        <Block position={[0, 0.94, 0]} size={[0.62, 0.62, 0.38]} color={appearance.shirt} />
        {appearance.outfit === "hoodie" ? (
          <group>
            <Block position={[0, 0.85, 0.21]} size={[0.38, 0.15, 0.05]} color={appearance.accent} />
            <mesh position={[0, 1.23, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.23, 0.075, 6, 16]} />
              <meshStandardMaterial color={appearance.shirt} />
            </mesh>
            {[-0.09, 0.09].map((x) => (
              <Block
                key={x}
                position={[x, 1.12, 0.22]}
                size={[0.02, 0.2, 0.02]}
                color={appearance.accent}
              />
            ))}
          </group>
        ) : appearance.outfit === "overalls" ? (
          <group>
            <Block
              position={[0, 0.85, 0.21]}
              size={[0.46, 0.4, 0.05]}
              color={appearance.trousers}
            />
            {[-0.18, 0.18].map((x) => (
              <group key={x}>
                <Block
                  position={[x, 1.12, 0.21]}
                  size={[0.08, 0.3, 0.04]}
                  color={appearance.trousers}
                />
                <Block
                  position={[x, 1.03, 0.245]}
                  size={[0.055, 0.055, 0.02]}
                  color={appearance.accent}
                />
              </group>
            ))}
          </group>
        ) : null}
        {appearance.accessories.includes("scarf") ? (
          <group>
            <Block position={[0, 1.28, 0]} size={[0.62, 0.14, 0.43]} color={appearance.accent} />
            <Block
              position={[0.16, 1.1, 0.24]}
              size={[0.16, 0.35, 0.06]}
              color={appearance.accent}
            />
          </group>
        ) : null}
        {appearance.species !== "human" ? (
          <mesh position={[0, 0.75, -0.35]} castShadow>
            <sphereGeometry args={[appearance.species === "bunny" ? 0.16 : 0.1, 10, 8]} />
            <meshStandardMaterial color={appearance.skin} />
          </mesh>
        ) : null}
        {appearance.species === "cat" ? (
          <group>
            <mesh position={[0, 0.9, -0.48]} castShadow>
              <sphereGeometry args={[0.11, 8, 6]} />
              <meshStandardMaterial color={appearance.skin} />
            </mesh>
            <mesh position={[0, 1.04, -0.55]} castShadow>
              <sphereGeometry args={[0.12, 8, 6]} />
              <meshStandardMaterial color={appearance.skin} />
            </mesh>
          </group>
        ) : null}
        <Block position={[0, 1.26, 0]} size={[0.2, 0.13, 0.22]} color={appearance.skin} />
        <Block position={[0, 0.63, 0]} size={[0.54, 0.16, 0.34]} color={appearance.trousers} />
        {([-1, 1] as const).map((side) => (
          <group key={side}>
            <group ref={side === -1 ? leftArm : rightArm} position={[side * 0.4, 1.15, 0]}>
              <Block position={[0, -0.13, 0]} size={[0.2, 0.34, 0.29]} color={appearance.shirt} />
              <Block position={[0, -0.38, 0.02]} size={[0.18, 0.22, 0.2]} color={appearance.skin} />
            </group>
            <group ref={side === -1 ? leftLeg : rightLeg} position={[side * 0.17, 0.6, 0]}>
              <Block
                position={[0, -0.21, 0]}
                size={[0.23, 0.43, 0.25]}
                color={appearance.trousers}
              />
              <Block position={[0, -0.49, 0.07]} size={[0.28, 0.16, 0.4]} color="#eee6d8" />
              <Block position={[0, -0.565, 0.07]} size={[0.29, 0.05, 0.41]} color="#a19a91" />
            </group>
          </group>
        ))}
        <group ref={head} position={[0, 1.64, 0]}>
          <Block position={[0, 0, 0]} size={[0.72, 0.66, 0.6]} color={appearance.skin} />
          {appearance.species === "human" && appearance.hairstyle !== "none" ? (
            <group>
              <Block
                position={[0, 0.31, -0.035]}
                size={[0.77, 0.22, 0.65]}
                color={appearance.hair}
              />
              <Block position={[0, 0.05, -0.29]} size={[0.74, 0.5, 0.12]} color={appearance.hair} />
            </group>
          ) : null}
          {([-1, 1] as const).map((side) => (
            <group key={side}>
              {appearance.species === "human" ? (
                <Block
                  position={[side * 0.37, -0.03, 0]}
                  size={[0.13, 0.2, 0.2]}
                  color={appearance.skin}
                />
              ) : appearance.species === "cat" ? (
                <group position={[side * 0.25, 0.44, 0]} rotation={[0, 0, -side * 0.15]}>
                  <mesh castShadow>
                    <coneGeometry args={[0.2, 0.4, 3]} />
                    <meshStandardMaterial color={appearance.skin} />
                  </mesh>
                  <mesh position={[0, 0, 0.09]}>
                    <coneGeometry args={[0.11, 0.25, 3]} />
                    <meshStandardMaterial color="#dca5a4" />
                  </mesh>
                </group>
              ) : (
                <group position={[side * 0.2, 0.63, 0]} rotation={[0, 0, -side * 0.12]}>
                  <Block position={[0, 0, 0]} size={[0.2, 0.75, 0.22]} color={appearance.skin} />
                  <Block position={[0, 0, 0.115]} size={[0.1, 0.55, 0.025]} color="#dca5a4" />
                </group>
              )}
              <Block
                position={[side * 0.16, 0, 0.31]}
                size={[0.065, 0.095, 0.035]}
                color="#302c34"
              />
              <Block
                position={[side * 0.16, 0.025, 0.335]}
                size={[0.021, 0.025, 0.012]}
                color="#fff8e8"
              />
              <Block
                position={[side * 0.25, -0.1, 0.307]}
                size={[0.11, 0.05, 0.018]}
                color="#d78f7e"
              />
              {appearance.accessories.includes("glasses") ? (
                <mesh position={[side * 0.16, 0, 0.34]}>
                  <torusGeometry args={[0.115, 0.018, 5, 16]} />
                  <meshStandardMaterial color={appearance.accent} />
                </mesh>
              ) : null}
              {appearance.accessories.includes("headphones") ? (
                <Block
                  position={[side * 0.43, 0.04, 0]}
                  size={[0.16, 0.28, 0.28]}
                  color={appearance.accent}
                />
              ) : null}
            </group>
          ))}
          <Block position={[0, -0.13, 0.318]} size={[0.1, 0.025, 0.02]} color="#754c47" />
          {appearance.species !== "human" ? (
            <group>
              {[-0.09, 0.09].map((x) => (
                <mesh key={x} position={[x, -0.12, 0.32]}>
                  <sphereGeometry args={[0.12, 10, 8]} />
                  <meshStandardMaterial color="#f6e5d6" />
                </mesh>
              ))}
              <Block position={[0, -0.055, 0.42]} size={[0.075, 0.06, 0.035]} color="#ba7e83" />
              {[-1, 1].map((side) => (
                <group key={side}>
                  <Block
                    position={[side * 0.29, -0.07, 0.35]}
                    size={[0.22, 0.012, 0.012]}
                    color={appearance.hair}
                  />
                  <Block
                    position={[side * 0.29, -0.14, 0.35]}
                    size={[0.22, 0.012, 0.012]}
                    color={appearance.hair}
                  />
                </group>
              ))}
              {appearance.species === "bunny" ? (
                <Block position={[0, -0.23, 0.36]} size={[0.12, 0.1, 0.035]} color="#fff9ec" />
              ) : null}
            </group>
          ) : null}
          {appearance.species === "human" && appearance.hairstyle === "curly" ? (
            [-0.25, 0, 0.25].map((x) => (
              <mesh key={x} position={[x, 0.32, 0.2]} castShadow>
                <sphereGeometry args={[0.19, 8, 6]} />
                <meshStandardMaterial color={appearance.hair} />
              </mesh>
            ))
          ) : appearance.species === "human" && appearance.hairstyle === "bun" ? (
            <Block position={[0.12, 0.52, -0.1]} size={[0.36, 0.3, 0.34]} color={appearance.hair} />
          ) : appearance.species === "human" && appearance.hairstyle === "swept" ? (
            <group rotation={[0, 0, -0.18]}>
              <Block
                position={[-0.15, 0.24, 0.29]}
                size={[0.46, 0.26, 0.12]}
                color={appearance.hair}
              />
            </group>
          ) : null}
          {appearance.accessories.includes("headphones") ? (
            <mesh position={[0, 0.05, 0]}>
              <torusGeometry args={[0.43, 0.045, 6, 16, Math.PI]} />
              <meshStandardMaterial color={appearance.accent} />
            </mesh>
          ) : null}
          {appearance.accessories.includes("hat") ? (
            <group>
              <Block
                position={[0, 0.4, 0.02]}
                size={[0.86, 0.065, 0.73]}
                color={appearance.accent}
              />
              <Block
                position={[0, 0.54, -0.02]}
                size={[0.57, 0.26, 0.52]}
                color={appearance.accent}
              />
            </group>
          ) : null}
        </group>
        {appearance.accessories.includes("badge") ? (
          <Block position={[0.19, 1.02, 0.2]} size={[0.1, 0.14, 0.025]} color={appearance.accent} />
        ) : null}
      </group>
    </group>
  );
}
