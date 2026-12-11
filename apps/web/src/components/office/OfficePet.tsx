import { useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { type Group, MathUtils } from "three";
import * as Schema from "effect/Schema";

import { furnitureBounds, type FurnitureItem } from "./officeLayout";
import type { OfficeSize } from "./officeAgents";

const PetSchema = Schema.Struct({
  id: Schema.String,
  species: Schema.Literals(["cat", "dog", "bunny"]),
  color: Schema.String,
});
export const OfficePetsSchema = Schema.Array(PetSchema).check(Schema.isMaxLength(6));
export type OfficePetSettings = typeof PetSchema.Type;

function Piece({
  at,
  size,
  color,
}: {
  at: [number, number, number];
  size: [number, number, number];
  color: string;
}) {
  return (
    <RoundedBox
      position={at}
      args={size}
      radius={Math.min(0.05, ...size.map((part) => part / 4))}
      smoothness={2}
      bevelSegments={1}
      castShadow
    >
      <meshStandardMaterial color={color} roughness={0.9} />
    </RoundedBox>
  );
}

export function OfficePet({
  pet,
  index,
  room,
  layout,
  motion,
}: {
  pet: OfficePetSettings;
  index: number;
  room: OfficeSize;
  layout: readonly FurnitureItem[];
  motion: boolean;
}) {
  const root = useRef<Group>(null);
  const head = useRef<Group>(null);
  const tail = useRef<Group>(null);
  const clock = useRef(index * 4);
  const legs = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!motion || !root.current) return;
    const dt = Math.min(delta, 0.1);
    clock.current += dt;
    const t = clock.current;
    const grooming = t % 24 > 18;
    const homeZ = room.depth / 2 - 1.3;
    const x = Math.sin(t * 0.23 + index) * Math.min(room.width / 2 - 1.4, 3.3);
    const z = homeZ + Math.sin(t * 0.47 + index) * 0.35;
    const nextX = MathUtils.lerp(root.current.position.x, x, 1 - Math.exp(-dt * 2));
    const nextZ = MathUtils.lerp(root.current.position.z, z, 1 - Math.exp(-dt * 2));
    const clear = !layout.some((item) => {
      if (item.kind === "rug") return false;
      const bounds = furnitureBounds(item);
      return (
        nextX > bounds.left - 0.32 &&
        nextX < bounds.right + 0.32 &&
        nextZ > bounds.back - 0.32 &&
        nextZ < bounds.front + 0.32
      );
    });
    if (!grooming && clear) {
      const heading = Math.atan2(nextX - root.current.position.x, nextZ - root.current.position.z);
      const turn = Math.atan2(
        Math.sin(heading - root.current.rotation.y),
        Math.cos(heading - root.current.rotation.y),
      );
      root.current.rotation.y += turn * Math.min(1, dt * 6);
      root.current.position.set(nextX, Math.abs(Math.sin(t * 8)) * 0.025, nextZ);
    }
    root.current.rotation.z = grooming ? Math.sin(t * 4) * 0.08 : 0;
    if (head.current) {
      head.current.rotation.y = MathUtils.lerp(head.current.rotation.y, grooming ? 2.3 : 0, dt * 6);
      head.current.rotation.x = grooming ? 0.55 + Math.sin(t * 9) * 0.12 : 0;
      head.current.position.z = grooming ? -0.12 : 0.32;
      head.current.position.y = grooming ? 0.38 : 0.56;
    }
    if (tail.current)
      tail.current.rotation.z = Math.sin(t * (pet.species === "dog" ? 10 : 3)) * 0.3;
    if (legs.current)
      legs.current.rotation.x = grooming ? -0.25 : clear ? Math.sin(t * 8) * 0.12 : 0;
  });
  return (
    <group ref={root} position={[index - 1, 0, room.depth / 2 - 1.3]}>
      <Piece at={[0, 0.38, 0]} size={[0.44, 0.38, 0.7]} color={pet.color} />
      <group ref={legs}>
        {([-1, 1] as const).map((side) =>
          [-0.22, 0.22].map((z) => (
            <Piece
              key={`${side}:${z}`}
              at={[side * 0.15, 0.13, z]}
              size={[0.13, 0.26, 0.17]}
              color={pet.color}
            />
          )),
        )}
      </group>
      <group ref={head} position={[0, 0.56, 0.32]}>
        <Piece at={[0, 0, 0]} size={[0.46, 0.4, 0.38]} color={pet.color} />
        {([-1, 1] as const).map((side) => (
          <group key={side}>
            {pet.species === "cat" ? (
              <mesh position={[side * 0.15, 0.27, 0]}>
                <coneGeometry args={[0.12, 0.23, 3]} />
                <meshStandardMaterial color={pet.color} />
              </mesh>
            ) : (
              <Piece
                at={[side * 0.18, pet.species === "bunny" ? 0.36 : -0.03, 0]}
                size={pet.species === "bunny" ? [0.12, 0.48, 0.12] : [0.14, 0.37, 0.14]}
                color={pet.species === "dog" ? "#855f49" : pet.color}
              />
            )}
            <Piece at={[side * 0.1, 0.03, 0.2]} size={[0.035, 0.055, 0.025]} color="#303744" />
          </group>
        ))}
        <Piece
          at={[0, -0.07, pet.species === "dog" ? 0.25 : 0.21]}
          size={[0.18, 0.13, 0.15]}
          color="#f2e4d0"
        />
        <Piece
          at={[0, -0.03, pet.species === "dog" ? 0.33 : 0.29]}
          size={[0.06, 0.045, 0.03]}
          color="#ab7b80"
        />
        <Piece at={[0, -0.13, 0.29]} size={[0.045, 0.06, 0.02]} color="#d897a6" />
      </group>
      <group ref={tail} position={[0, 0.47, -0.34]}>
        {pet.species === "bunny" ? (
          <mesh>
            <sphereGeometry args={[0.13, 8, 6]} />
            <meshStandardMaterial color={pet.color} />
          </mesh>
        ) : (
          <Piece at={[0, 0.16, -0.09]} size={[0.1, 0.35, 0.12]} color={pet.color} />
        )}
      </group>
    </group>
  );
}
