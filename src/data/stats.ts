import type { AscensionStat } from "../types";

export const ascensionStats: AscensionStat[] = [
  {
    attribute: "Flesh",
    strong: ["Health", "Elemental Resistance", "Melee Recharge"],
    weak: ["Vigor", "Divine Intervention"],
  },
  {
    attribute: "Blood",
    strong: ["Stamina", "Mobility", "Vigor"],
    weak: ["Melee Recharge", "Weapon Handling"],
  },
  {
    attribute: "Mind",
    strong: ["Scavenging", "Healing", "Madness Loss Resistance"],
    weak: ["Ammo Reserves", "Providence"],
  },
  {
    attribute: "Witchery",
    strong: ["Spell Recharge", "Elemental Duration", "Metanoia"],
    weak: ["Elemental Resistance", "Madness Loss Resistance"],
  },
  {
    attribute: "Arsenal",
    strong: ["Weapon Handling", "Ammo Reserves", "Weapon Range"],
    weak: ["Stamina", "Vigor", "Blessed Aim"],
  },
  {
    attribute: "Faith",
    strong: ["Providence", "Divine Intervention", "Blessed Aim"],
    weak: ["Healing", "Spell Recharge"],
  },
];
