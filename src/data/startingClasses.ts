import type { StartingClass } from "../types";

export const startingClasses: StartingClass[] = [
  {
    id: "butcher",
    name: "Butcher",
    subtitle: "Aggressive Gunslinger",
    startingLevel: 6,
    attributes: {
      Flesh: 14,
      Blood: 14,
      Mind: 13,
      Witchery: 6,
      Arsenal: 8,
      Faith: 10,
    },
  },
  {
    id: "hunter",
    name: "Hunter",
    subtitle: "Well Balanced Marksman",
    startingLevel: 6,
    attributes: {
      Flesh: 9,
      Blood: 16,
      Mind: 12,
      Witchery: 8,
      Arsenal: 11,
      Faith: 9,
    },
  },
  {
    id: "slayer",
    name: "Slayer",
    subtitle: "Aggressive Spellcaster",
    startingLevel: 6,
    attributes: {
      Flesh: 13,
      Blood: 12,
      Mind: 8,
      Witchery: 15,
      Arsenal: 7,
      Faith: 10,
    },
  },
  {
    id: "shadow",
    name: "Shadow",
    subtitle: "Well Balanced Strategist",
    startingLevel: 6,
    attributes: {
      Flesh: 8,
      Blood: 8,
      Mind: 11,
      Witchery: 13,
      Arsenal: 13,
      Faith: 12,
    },
  },
  {
    id: "saint",
    name: "Saint",
    subtitle: "Beginner Friendly",
    startingLevel: 1,
    attributes: {
      Flesh: 9,
      Blood: 9,
      Mind: 9,
      Witchery: 9,
      Arsenal: 9,
      Faith: 15,
    },
  },
  {
    id: "penitent",
    name: "Penitent",
    subtitle: "Not Beginner Friendly",
    startingLevel: 1,
    attributes: {
      Flesh: 9,
      Blood: 9,
      Mind: 9,
      Witchery: 9,
      Arsenal: 15,
      Faith: 9,
    },
  },
];

export const customStartingClass: StartingClass = {
  id: "custom",
  name: "Custom",
  subtitle: "Manual Base Attributes",
  startingLevel: 1,
  attributes: {
    Flesh: 9,
    Blood: 9,
    Mind: 9,
    Witchery: 9,
    Arsenal: 9,
    Faith: 9,
  },
};
