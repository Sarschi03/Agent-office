import { describe, expect, it } from "vite-plus/test";

import { OFFICE_RESIDENTS } from "./officeCharacters";
import { officePatrolPose } from "./officePatrol";

describe("officePatrolPose", () => {
  it("moves residents away from their desks, pauses at destinations, and loops continuously", () => {
    const resident = OFFICE_RESIDENTS[0];
    const start = officePatrolPose(resident.id, 0);
    const moving = officePatrolPose(resident.id, 0.5);
    expect(moving.walking).toBe(true);
    expect(Math.hypot(moving.x - start.x, moving.z - start.z)).toBeCloseTo(0.275);
    const arrival = officePatrolPose(resident.id, 1);
    const resting = officePatrolPose(resident.id, 2);
    expect(resting.walking).toBe(false);
    expect([resting.x, resting.z]).toEqual([arrival.x, arrival.z]);
    for (const entry of OFFICE_RESIDENTS) {
      let previous = officePatrolPose(entry.id, 0);
      for (let step = 1; step <= 2400; step++) {
        const pose = officePatrolPose(entry.id, step / 10);
        expect(Math.hypot(pose.x - previous.x, pose.z - previous.z)).toBeLessThanOrEqual(0.056);
        previous = pose;
      }
    }
  });

  it("keeps the fixed patrols clear of furniture and each other", () => {
    for (let step = 0; step <= 2400; step++) {
      const poses = OFFICE_RESIDENTS.map((resident) => officePatrolPose(resident.id, step / 10));
      for (const pose of poses) {
        expect(pose.z).toBeGreaterThanOrEqual(0.8);
        expect(pose.x).toBeGreaterThan(-4);
        expect(pose.x).toBeLessThan(4);
        expect(pose.x < -0.5 && pose.z > 1.4).toBe(false);
        expect(pose.x > 2 && pose.z > 2.1).toBe(false);
        for (const other of poses) {
          if (other !== pose)
            expect(Math.hypot(pose.x - other.x, pose.z - other.z)).toBeGreaterThan(1);
        }
      }
    }
  });
});
