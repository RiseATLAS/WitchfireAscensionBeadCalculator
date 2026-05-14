import test from "node:test";
import assert from "node:assert/strict";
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
