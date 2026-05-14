export const ATTRIBUTE_KEYS = [
  "Flesh",
  "Blood",
  "Mind",
  "Witchery",
  "Arsenal",
  "Faith",
] as const;

export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number];

export type AttributeValues = Record<AttributeKey, number>;

export type Requirement = {
  attribute: AttributeKey;
  value: number;
};

export type BeadType =
  | "Ability Bead"
  | "Booster Bead"
  | "Exploration Bead"
  | "Spell Bead"
  | "Stat Bead"
  | "Weapon Bead";

export type BeadTier = "None" | "I" | "II";

export type Bead = {
  id: string;
  name: string;
  type: BeadType;
  tier: BeadTier;
  description: string;
  requirements: Requirement[];
  foundIn: string[];
  source: string;
};

export type StartingClass = {
  id: string;
  name: string;
  subtitle: string;
  startingLevel: number;
  attributes: AttributeValues;
};

export type AscensionStat = {
  attribute: AttributeKey;
  strong: string[];
  weak: string[];
};
