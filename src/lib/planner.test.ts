import test from "node:test";
import assert from "node:assert/strict";
import { beads } from "../data/beads.ts";
import type { AttributeValues, Bead } from "../types.ts";
import {
  analyzePlan,
  createAttributeValues,
  getAvailablePoints,
  getRequiredAllocation,
  getTargetAttributes,
  isBeadUnlocked,
  sumAttributeValues,
} from "./planner.ts";

function attributes(value: number, overrides: Partial<AttributeValues> = {}): AttributeValues {
  return { ...createAttributeValues(value), ...overrides };
}

function bead(id: string, requirements: Bead["requirements"]): Bead {
  return {
    id,
    name: id,
    type: "Stat Bead",
    tier: "None",
    description: "",
    foundIn: [],
    source: "test",
    requirements,
  };
}

test("targets include single-stat and multi-stat bead requirements", () => {
  const targets = getTargetAttributes([
    bead("spell", [{ attribute: "Witchery", value: 15 }]),
    bead("dash", [
      { attribute: "Flesh", value: 15 },
      { attribute: "Blood", value: 30 },
    ]),
  ]);

  assert.equal(targets.Witchery, 15);
  assert.equal(targets.Flesh, 15);
  assert.equal(targets.Blood, 30);
});

test("overlapping bead requirements use max target instead of summing", () => {
  const targets = getTargetAttributes([
    bead("low", [{ attribute: "Faith", value: 20 }]),
    bead("high", [{ attribute: "Faith", value: 40 }]),
  ]);

  assert.equal(targets.Faith, 40);
});

test("beads without requirements are always unlocked", () => {
  assert.equal(isBeadUnlocked(attributes(1), bead("free", [])), true);
});

test("available points are derived from current level and starting level", () => {
  assert.equal(getAvailablePoints(6, 31), 25);
  assert.equal(getAvailablePoints(12, 9), 0);
});

test("autofill allocation respects starting attributes", () => {
  const base = attributes(10, { Blood: 12 });
  const required = getRequiredAllocation(base, {
    Flesh: 15,
    Blood: 12,
    Mind: 8,
  });

  assert.equal(required.Flesh, 5);
  assert.equal(required.Blood, 0);
  assert.equal(required.Mind, 0);
  assert.equal(sumAttributeValues(required), 5);
});

test("over-budget selections report total shortage and missing attributes", () => {
  const analysis = analyzePlan({
    baseAttributes: attributes(10),
    allocation: attributes(0),
    budget: 6,
    selectedBeads: [
      bead("hungry", [
        { attribute: "Flesh", value: 15 },
        { attribute: "Blood", value: 14 },
        { attribute: "Mind", value: 11 },
      ]),
    ],
  });

  assert.equal(analysis.pointsRequiredForTargets, 10);
  assert.equal(analysis.targetOverBudget, 4);
  assert.deepEqual(analysis.missingForSelected, [
    { attribute: "Flesh", value: 5 },
    { attribute: "Blood", value: 4 },
    { attribute: "Mind", value: 1 },
  ]);
});

function catalogBead(id: string): Bead {
  const result = beads.find((entry) => entry.id === id);
  assert.ok(result, `Missing catalog bead: ${id}`);
  return result;
}

test("Adrenaline requires both Flesh and Blood", () => {
  const adrenaline = catalogBead("adrenaline");
  assert.equal(isBeadUnlocked(attributes(10, { Flesh: 24, Blood: 20 }), adrenaline), false);
  assert.equal(isBeadUnlocked(attributes(10, { Flesh: 25, Blood: 19 }), adrenaline), false);
  assert.equal(isBeadUnlocked(attributes(10, { Flesh: 25, Blood: 20 }), adrenaline), true);
});

test("Resistance requires both Flesh and Blood", () => {
  const resistance = catalogBead("resistance");
  assert.equal(isBeadUnlocked(attributes(10, { Flesh: 30, Blood: 19 }), resistance), false);
  assert.equal(isBeadUnlocked(attributes(10, { Flesh: 29, Blood: 20 }), resistance), false);
  assert.equal(isBeadUnlocked(attributes(10, { Flesh: 30, Blood: 20 }), resistance), true);
});

test("point budgeting includes both thresholds without charging for the overlap twice", () => {
  const adrenaline = catalogBead("adrenaline");
  const resistance = catalogBead("resistance");
  function cost(selectedBeads: Bead[]): number {
    return analyzePlan({
      baseAttributes: attributes(10),
      allocation: attributes(0),
      budget: 30,
      selectedBeads,
    }).pointsRequiredForTargets;
  }

  assert.equal(cost([adrenaline]), 25);
  assert.equal(cost([resistance]), 30);
  assert.equal(cost([adrenaline, resistance]), 30);
});

test("new Marshland and Outskirts beads appear in the catalog without duplicate IDs", () => {
  assert.equal(new Set(beads.map((entry) => entry.id)).size, beads.length);
  for (const id of ["forager", "long-slide", "plunder", "unbroken-reload"]) {
    assert.ok(catalogBead(id).foundIn.includes("Marshland"));
  }
  assert.ok(catalogBead("sigil-slide").foundIn.includes("Outskirts"));
  assert.equal(isBeadUnlocked(attributes(17, { Mind: 18 }), catalogBead("forager")), false);
  assert.equal(isBeadUnlocked(attributes(17, { Mind: 18, Witchery: 18 }), catalogBead("forager")), true);
});
