import type { OfficeResident } from "./officeCharacters";
import { furnitureBounds, type FurnitureItem } from "./officeLayout";

type Point = readonly [number, number];
const WALK_SPEED = 0.55;
const REST_SECONDS = 1.8;

function patrol(points: readonly [Point, ...Point[]]) {
  const segments = points.map((from, index) => {
    const to = points[(index + 1) % points.length] ?? from;
    return {
      from,
      to,
      seconds: Math.hypot(to[0] - from[0], to[1] - from[1]) / WALK_SPEED,
      heading: Math.atan2(to[0] - from[0], to[1] - from[1]),
    };
  });
  return {
    origin: points[0],
    segments,
    duration: segments.reduce((total, segment) => total + segment.seconds + REST_SECONDS, 0),
  };
}

// These lanes stay in the open aisle and lounge, clear of the fixed furniture and other residents.
const PATROLS = {
  fern: patrol([
    [-3.5, 0.8],
    [-3.5, 1.25],
    [-2.8, 1.25],
    [-2.8, 0.8],
  ]),
  miso: patrol([
    [0, 0.8],
    [0.4, 1.45],
    [0.6, 2.8],
    [1.1, 2.8],
    [1.1, 1.45],
  ]),
  pip: patrol([
    [3.5, 0.8],
    [3.7, 1.5],
    [2.8, 1.5],
    [2.8, 0.8],
  ]),
};

export function blocksOfficeWalkway(item: FurnitureItem) {
  if (item.kind === "rug") return false;
  const bounds = furnitureBounds(item);
  for (const route of Object.values(PATROLS)) {
    for (const { from, to } of route.segments) {
      let entry = 0;
      let exit = 1;
      for (const [start, end, min, max] of [
        [from[0], to[0], bounds.left - 0.4, bounds.right + 0.4],
        [from[1], to[1], bounds.back - 0.4, bounds.front + 0.4],
      ] as const) {
        const direction = end - start;
        if (direction === 0) {
          if (start < min || start > max) {
            entry = 2;
            break;
          }
        } else {
          const a = (min - start) / direction;
          const b = (max - start) / direction;
          entry = Math.max(entry, Math.min(a, b));
          exit = Math.min(exit, Math.max(a, b));
        }
      }
      if (entry <= exit) return true;
    }
  }
  return false;
}

export function officePatrolPose(id: OfficeResident["id"], elapsed: number) {
  const route = PATROLS[id as keyof typeof PATROLS] ?? PATROLS.fern;
  let remaining = Math.max(0, elapsed) % route.duration;
  for (const segment of route.segments) {
    if (remaining <= segment.seconds + REST_SECONDS) {
      const fraction = Math.min(1, remaining / segment.seconds);
      return {
        x: segment.from[0] + (segment.to[0] - segment.from[0]) * fraction,
        z: segment.from[1] + (segment.to[1] - segment.from[1]) * fraction,
        heading: segment.heading,
        walking: remaining < segment.seconds,
      };
    }
    remaining -= segment.seconds + REST_SECONDS;
  }
  return { x: route.origin[0], z: route.origin[1], heading: 0, walking: false };
}
