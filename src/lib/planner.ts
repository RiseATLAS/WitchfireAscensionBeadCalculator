import { ATTRIBUTE_KEYS, type AttributeKey, type AttributeValues, type Bead, type Requirement } from "../types.ts";

export type PlanAnalysis = {
  currentAttributes: AttributeValues;
  targetAttributes: Partial<Record<AttributeKey, number>>;
  requiredAllocation: AttributeValues;
  pointsUsed: number;
  pointsRemaining: number;
  pointsRequiredForTargets: number;
  targetOverBudget: number;
  missingForSelected: Requirement[];
  selectedUnlockedCount: number;
};

export function getAvailablePoints(startingLevel: number, currentLevel: number): number {
  return Math.max(0, currentLevel - startingLevel);
}

export function createAttributeValues(value = 0): AttributeValues {
  return ATTRIBUTE_KEYS.reduce((record, attribute) => {
    record[attribute] = value;
    return record;
  }, {} as AttributeValues);
}

export function cloneAttributeValues(values: AttributeValues): AttributeValues {
  return ATTRIBUTE_KEYS.reduce((record, attribute) => {
    record[attribute] = values[attribute];
    return record;
  }, {} as AttributeValues);
}

export function addAttributeValues(
  base: AttributeValues,
  allocation: AttributeValues,
): AttributeValues {
  return ATTRIBUTE_KEYS.reduce((record, attribute) => {
    record[attribute] = base[attribute] + allocation[attribute];
    return record;
  }, {} as AttributeValues);
}

export function sumAttributeValues(values: AttributeValues): number {
  return ATTRIBUTE_KEYS.reduce((total, attribute) => total + values[attribute], 0);
}

export function getTargetAttributes(beads: Bead[]): Partial<Record<AttributeKey, number>> {
  const targets: Partial<Record<AttributeKey, number>> = {};

  for (const bead of beads) {
    for (const requirement of bead.requirements) {
      targets[requirement.attribute] = Math.max(
        targets[requirement.attribute] ?? 0,
        requirement.value,
      );
    }
  }

  return targets;
}

export function getRequiredAllocation(
  base: AttributeValues,
  targets: Partial<Record<AttributeKey, number>>,
): AttributeValues {
  return ATTRIBUTE_KEYS.reduce((allocation, attribute) => {
    allocation[attribute] = Math.max(0, (targets[attribute] ?? base[attribute]) - base[attribute]);
    return allocation;
  }, {} as AttributeValues);
}

export function getMissingRequirements(
  attributes: AttributeValues,
  bead: Bead,
): Requirement[] {
  return bead.requirements
    .filter((requirement) => attributes[requirement.attribute] < requirement.value)
    .map((requirement) => ({
      attribute: requirement.attribute,
      value: requirement.value - attributes[requirement.attribute],
    }));
}

export function isBeadUnlocked(attributes: AttributeValues, bead: Bead): boolean {
  return getMissingRequirements(attributes, bead).length === 0;
}

export function analyzePlan(params: {
  baseAttributes: AttributeValues;
  allocation: AttributeValues;
  budget: number;
  selectedBeads: Bead[];
}): PlanAnalysis {
  const currentAttributes = addAttributeValues(params.baseAttributes, params.allocation);
  const targetAttributes = getTargetAttributes(params.selectedBeads);
  const requiredAllocation = getRequiredAllocation(params.baseAttributes, targetAttributes);
  const pointsUsed = sumAttributeValues(params.allocation);
  const pointsRequiredForTargets = sumAttributeValues(requiredAllocation);
  const missingForSelected = ATTRIBUTE_KEYS.flatMap((attribute) => {
    const target = targetAttributes[attribute];
    if (!target || currentAttributes[attribute] >= target) {
      return [];
    }

    return [{ attribute, value: target - currentAttributes[attribute] }];
  });

  return {
    currentAttributes,
    targetAttributes,
    requiredAllocation,
    pointsUsed,
    pointsRemaining: params.budget - pointsUsed,
    pointsRequiredForTargets,
    targetOverBudget: Math.max(0, pointsRequiredForTargets - params.budget),
    missingForSelected,
    selectedUnlockedCount: params.selectedBeads.filter((bead) =>
      isBeadUnlocked(currentAttributes, bead),
    ).length,
  };
}
