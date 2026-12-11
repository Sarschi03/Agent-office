export const OFFICE_ANIMATIONS = [
  "roaming",
  "idle",
  "walking",
  "sitting",
  "typing",
  "thinking",
  "waiting",
  "celebrating",
  "error",
  "dancing",
] as const;

export type OfficeAnimation = (typeof OFFICE_ANIMATIONS)[number];

export const OFFICE_RESIDENTS = [
  {
    id: "fern",
    name: "Fern",
    role: "The thoughtful builder",
    description: "A quiet corner, a warm cup, and one good idea at a time.",
    shirt: "#518f79",
    trousers: "#394c58",
    skin: "#e7ac83",
    hair: "#4a302a",
    hairstyle: "curly",
    accessory: "glasses",
    desk: 1,
    position: [-3.5, 0, 0.8],
  },
  {
    id: "miso",
    name: "Miso",
    role: "The curious tinkerer",
    description: "Collects tiny discoveries. And probably too many houseplants.",
    shirt: "#e7b953",
    trousers: "#66547a",
    skin: "#bd7f60",
    hair: "#262b3b",
    hairstyle: "bun",
    accessory: "headphones",
    desk: 2,
    position: [0, 0, 0.8],
  },
  {
    id: "pip",
    name: "Pip",
    role: "The bright spark",
    description: "Big headphones, small steps, and a little celebration for every win.",
    shirt: "#cb7d74",
    trousers: "#485d75",
    skin: "#f3c6a1",
    hair: "#bb6f3f",
    hairstyle: "swept",
    accessory: "badge",
    desk: 3,
    position: [3.5, 0, 0.8],
  },
] as const;

export type OfficeResident = Omit<
  (typeof OFFICE_RESIDENTS)[number],
  "id" | "name" | "position" | "desk"
> & {
  id: string;
  name: string;
  position: readonly [number, number, number];
  desk: number;
  patrolId?: (typeof OFFICE_RESIDENTS)[number]["id"];
};

export const ANIMATION_LABELS: Record<OfficeAnimation, string> = {
  roaming: "Wandering",
  idle: "Idle",
  walking: "Walking",
  sitting: "Sitting",
  typing: "Typing",
  thinking: "Thinking",
  waiting: "Waiting for input",
  celebrating: "Celebrating",
  error: "Encountering an error",
  dancing: "Dancing",
};
