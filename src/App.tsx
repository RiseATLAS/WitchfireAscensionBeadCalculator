import {
  CheckCircle2,
  CircleDot,
  Filter,
  Gem,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Target,
  Wand2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { beads } from "./data/beads";
import { DATA_LAST_CHECKED, DATA_SOURCES } from "./data/sources";
import { ascensionStats } from "./data/stats";
import { customStartingClass, startingClasses } from "./data/startingClasses";
import { ATTRIBUTE_KEYS, type AttributeKey, type AttributeValues, type Bead } from "./types";
import {
  analyzePlan,
  cloneAttributeValues,
  createAttributeValues,
  getAvailablePoints,
  getMissingRequirements,
  isBeadUnlocked,
} from "./lib/planner";

type StatusFilter = "all" | "selected" | "unlocked" | "locked";

type PlannerSettings = {
  selectedClassId: string;
  startingLevel: number;
  currentLevel: number;
  baseAttributes: AttributeValues;
  allocation: AttributeValues;
  selectedBeadIds: string[];
  query: string;
  typeFilter: string;
  attributeFilter: "all" | AttributeKey;
  locationFilter: string;
  statusFilter: StatusFilter;
};

const selectedStorageKey = "witchfire.selectedBeads";
const settingsStorageKey = "witchfire.plannerSettings";
const defaultAvailablePoints = 25;
const defaultClass = startingClasses.find((startingClass) => startingClass.id === "saint") ?? startingClasses[0];
const beadTypes = Array.from(new Set(beads.map((bead) => bead.type))).sort();
const locations = Array.from(new Set(beads.flatMap((bead) => bead.foundIn))).sort();
const statsByAttribute = new Map(ascensionStats.map((stat) => [stat.attribute, stat]));
const validBeadIds = new Set(beads.map((bead) => bead.id));
const validBeadTypes = new Set<string>(beadTypes);
const validClassIds = new Set([...startingClasses.map((startingClass) => startingClass.id), customStartingClass.id]);
const validAttributeFilters = new Set<"all" | AttributeKey>(["all", ...ATTRIBUTE_KEYS]);
const validStatusFilters = new Set<StatusFilter>(["all", "selected", "unlocked", "locked"]);

const defaultSettings: PlannerSettings = {
  selectedClassId: defaultClass.id,
  startingLevel: defaultClass.startingLevel,
  currentLevel: defaultClass.startingLevel + defaultAvailablePoints,
  baseAttributes: cloneAttributeValues(defaultClass.attributes),
  allocation: createAttributeValues(0),
  selectedBeadIds: [],
  query: "",
  typeFilter: "all",
  attributeFilter: "all",
  locationFilter: "all",
  statusFilter: "all",
};

function sanitizeAttributeValues(value: unknown, fallback: AttributeValues): AttributeValues {
  if (!value || typeof value !== "object") {
    return cloneAttributeValues(fallback);
  }

  const record = value as Partial<Record<AttributeKey, unknown>>;
  return ATTRIBUTE_KEYS.reduce((attributes, attribute) => {
    const rawValue = record[attribute];
    attributes[attribute] =
      typeof rawValue === "number" && Number.isFinite(rawValue) ? Math.max(0, rawValue) : fallback[attribute];
    return attributes;
  }, {} as AttributeValues);
}

function sanitizeSelectedBeadIds(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string" && validBeadIds.has(id)) : [];
}

function readSavedSettings(): PlannerSettings {
  if (typeof window === "undefined") {
    return defaultSettings;
  }

  try {
    const parsed = JSON.parse(window.localStorage.getItem(settingsStorageKey) ?? "null") as Partial<PlannerSettings> | null;
    if (!parsed) {
      return { ...defaultSettings, selectedBeadIds: Array.from(readSelectedBeads()) };
    }

    const startingLevel =
      typeof parsed.startingLevel === "number" && Number.isFinite(parsed.startingLevel)
        ? Math.max(1, parsed.startingLevel)
        : defaultSettings.startingLevel;
    const currentLevel =
      typeof parsed.currentLevel === "number" && Number.isFinite(parsed.currentLevel)
        ? Math.max(startingLevel, parsed.currentLevel)
        : Math.max(startingLevel, defaultSettings.currentLevel);

    return {
      selectedClassId:
        typeof parsed.selectedClassId === "string" && validClassIds.has(parsed.selectedClassId)
          ? parsed.selectedClassId
          : defaultSettings.selectedClassId,
      startingLevel,
      currentLevel,
      baseAttributes: sanitizeAttributeValues(parsed.baseAttributes, defaultSettings.baseAttributes),
      allocation: sanitizeAttributeValues(parsed.allocation, defaultSettings.allocation),
      selectedBeadIds: sanitizeSelectedBeadIds(parsed.selectedBeadIds),
      query: typeof parsed.query === "string" ? parsed.query : defaultSettings.query,
      typeFilter:
        typeof parsed.typeFilter === "string" && (parsed.typeFilter === "all" || validBeadTypes.has(parsed.typeFilter))
          ? parsed.typeFilter
          : defaultSettings.typeFilter,
      attributeFilter:
        parsed.attributeFilter && validAttributeFilters.has(parsed.attributeFilter)
          ? parsed.attributeFilter
          : defaultSettings.attributeFilter,
      locationFilter:
        typeof parsed.locationFilter === "string" &&
        (parsed.locationFilter === "all" || locations.includes(parsed.locationFilter))
          ? parsed.locationFilter
          : defaultSettings.locationFilter,
      statusFilter:
        parsed.statusFilter && validStatusFilters.has(parsed.statusFilter)
          ? parsed.statusFilter
          : defaultSettings.statusFilter,
    };
  } catch {
    return { ...defaultSettings, selectedBeadIds: Array.from(readSelectedBeads()) };
  }
}

function readSelectedBeads(): Set<string> {
  if (typeof window === "undefined") {
    return new Set();
  }

  try {
    const stored = JSON.parse(window.localStorage.getItem(selectedStorageKey) ?? "[]");
    return new Set(sanitizeSelectedBeadIds(stored));
  } catch {
    return new Set();
  }
}

function toNumber(value: string, fallback: number): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function requirementText(bead: Bead): string {
  return bead.requirements.length
    ? bead.requirements.map((requirement) => `${requirement.attribute} ${requirement.value}`).join(", ")
    : "No requirement";
}

function formatTargetSources(names: string[]): string {
  if (names.length === 0) {
    return "selected beads";
  }

  if (names.length === 1) {
    return names[0];
  }

  return `${names[0]} +${names.length - 1}`;
}

type BeadCardProps = {
  bead: Bead;
  currentAttributes: AttributeValues;
  selected: boolean;
  onToggle: (id: string) => void;
  compact?: boolean;
};

function BeadCard({ bead, currentAttributes, selected, onToggle, compact = false }: BeadCardProps) {
  const unlocked = isBeadUnlocked(currentAttributes, bead);
  const missing = getMissingRequirements(currentAttributes, bead);

  return (
    <article
      className={`bead-card ${compact ? "compact" : ""} ${selected ? "selected" : ""} ${
        unlocked ? "unlocked" : "locked"
      }`}
    >
      <button
        className="bead-select"
        type="button"
        aria-pressed={selected}
        onClick={() => onToggle(bead.id)}
      >
        {selected ? <CheckCircle2 size={18} aria-hidden="true" /> : <CircleDot size={18} aria-hidden="true" />}
        <span>{selected ? "Selected" : "Target"}</span>
      </button>

      <div className="bead-title-row">
        <h3>{bead.name}</h3>
        <span className="type-pill">{bead.type.replace(" Bead", "")}</span>
      </div>

      <p className="bead-effect">{bead.description}</p>

      <div className="requirement-row" aria-label={`${bead.name} requirements`}>
        {bead.requirements.length === 0 ? (
          <span className="requirement unlocked">
            <CheckCircle2 size={14} aria-hidden="true" />
            None
          </span>
        ) : (
          bead.requirements.map((requirement) => {
            const met = currentAttributes[requirement.attribute] >= requirement.value;
            return (
              <span className={`requirement ${met ? "unlocked" : "locked"}`} key={requirement.attribute}>
                {met ? <CheckCircle2 size={14} aria-hidden="true" /> : <Lock size={14} aria-hidden="true" />}
                {requirement.attribute} {requirement.value}
              </span>
            );
          })
        )}
      </div>

      <footer>
        <span>{bead.foundIn.join(" / ")}</span>
        {missing.length > 0 ? (
          <strong>{missing.map((requirement) => `+${requirement.value} ${requirement.attribute}`).join(", ")}</strong>
        ) : (
          <strong>Unlocked</strong>
        )}
      </footer>
    </article>
  );
}

export function App() {
  const [savedSettings] = useState(readSavedSettings);
  const [selectedClassId, setSelectedClassId] = useState(savedSettings.selectedClassId);
  const [startingLevel, setStartingLevel] = useState(savedSettings.startingLevel);
  const [currentLevel, setCurrentLevel] = useState(savedSettings.currentLevel);
  const [baseAttributes, setBaseAttributes] = useState(() => cloneAttributeValues(savedSettings.baseAttributes));
  const [allocation, setAllocation] = useState(() => cloneAttributeValues(savedSettings.allocation));
  const [selectedBeadIds, setSelectedBeadIds] = useState(() => new Set(savedSettings.selectedBeadIds));
  const [query, setQuery] = useState(savedSettings.query);
  const [typeFilter, setTypeFilter] = useState(savedSettings.typeFilter);
  const [attributeFilter, setAttributeFilter] = useState<"all" | AttributeKey>(savedSettings.attributeFilter);
  const [locationFilter, setLocationFilter] = useState(savedSettings.locationFilter);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(savedSettings.statusFilter);

  useEffect(() => {
    const selectedBeads = Array.from(selectedBeadIds);
    window.localStorage.setItem(selectedStorageKey, JSON.stringify(selectedBeads));
    window.localStorage.setItem(
      settingsStorageKey,
      JSON.stringify({
        selectedClassId,
        startingLevel,
        currentLevel,
        baseAttributes,
        allocation,
        selectedBeadIds: selectedBeads,
        query,
        typeFilter,
        attributeFilter,
        locationFilter,
        statusFilter,
      } satisfies PlannerSettings),
    );
  }, [
    allocation,
    attributeFilter,
    baseAttributes,
    currentLevel,
    locationFilter,
    query,
    selectedBeadIds,
    selectedClassId,
    startingLevel,
    statusFilter,
    typeFilter,
  ]);

  const selectedBeads = useMemo(
    () => beads.filter((bead) => selectedBeadIds.has(bead.id)),
    [selectedBeadIds],
  );
  const availablePoints = getAvailablePoints(startingLevel, currentLevel);

  const analysis = useMemo(
    () =>
      analyzePlan({
        baseAttributes,
        allocation,
        budget: availablePoints,
        selectedBeads,
      }),
    [allocation, availablePoints, baseAttributes, selectedBeads],
  );

  const filteredBeads = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return beads.filter((bead) => {
      const unlocked = isBeadUnlocked(analysis.currentAttributes, bead);
      const selected = selectedBeadIds.has(bead.id);
      const matchesQuery =
        !normalizedQuery ||
        [
          bead.name,
          bead.type,
          bead.description,
          requirementText(bead),
          bead.foundIn.join(" "),
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);
      const matchesType = typeFilter === "all" || bead.type === typeFilter;
      const matchesAttribute =
        attributeFilter === "all" ||
        bead.requirements.some((requirement) => requirement.attribute === attributeFilter);
      const matchesLocation = locationFilter === "all" || bead.foundIn.includes(locationFilter);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "selected" && selected) ||
        (statusFilter === "unlocked" && unlocked) ||
        (statusFilter === "locked" && !unlocked);

      return matchesQuery && matchesType && matchesAttribute && matchesLocation && matchesStatus;
    });
  }, [
    analysis.currentAttributes,
    attributeFilter,
    locationFilter,
    query,
    selectedBeadIds,
    statusFilter,
    typeFilter,
  ]);

  function applyStartingClass(id: string) {
    setSelectedClassId(id);
    if (id === customStartingClass.id) {
      return;
    }

    const nextClass = startingClasses.find((startingClass) => startingClass.id === id);
    if (!nextClass) {
      return;
    }

    setStartingLevel(nextClass.startingLevel);
    setCurrentLevel((level) => Math.max(level, nextClass.startingLevel));
    setBaseAttributes(cloneAttributeValues(nextClass.attributes));
    setAllocation(createAttributeValues(0));
  }

  function updateStartingLevel(value: number) {
    const nextStartingLevel = Math.max(1, value);
    setSelectedClassId(customStartingClass.id);
    setStartingLevel(nextStartingLevel);
    setCurrentLevel((level) => Math.max(level, nextStartingLevel));
  }

  function setBaseAttribute(attribute: AttributeKey, value: number) {
    setSelectedClassId(customStartingClass.id);
    setBaseAttributes((current) => ({
      ...current,
      [attribute]: Math.max(0, value),
    }));
  }

  function setAllocatedAttribute(attribute: AttributeKey, value: number) {
    setAllocation((current) => ({
      ...current,
      [attribute]: Math.max(0, value),
    }));
  }

  function toggleBead(id: string) {
    setSelectedBeadIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function clearFilters() {
    setQuery("");
    setTypeFilter("all");
    setAttributeFilter("all");
    setLocationFilter("all");
    setStatusFilter("all");
  }

  const remainingClass = analysis.pointsRemaining < 0 ? "danger" : analysis.pointsRemaining === 0 ? "warn" : "";
  const selectedSummary =
    selectedBeads.length === 0
      ? "No beads selected"
      : `${analysis.selectedUnlockedCount}/${selectedBeads.length} selected unlocked`;

  return (
    <main className="app-shell">
      <section className="app-header" aria-labelledby="app-title">
        <div>
          <p className="eyebrow">Rosary planner</p>
          <h1 id="app-title">Witchfire Ascension Bead Calculator</h1>
        </div>
        <div className="source-pill">
          <Gem size={16} aria-hidden="true" />
          <span>{beads.length} beads</span>
          <span>Checked {DATA_LAST_CHECKED}</span>
        </div>
      </section>

      <section className="layout-grid">
        <aside className="planner-panel" aria-label="Ascension planner">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Preyer state</p>
              <h2>Planner</h2>
            </div>
            <SlidersHorizontal size={20} aria-hidden="true" />
          </div>

          <div className="control-grid">
            <label>
              <span>Starting class</span>
              <select value={selectedClassId} onChange={(event) => applyStartingClass(event.target.value)}>
                {startingClasses.map((startingClass) => (
                  <option key={startingClass.id} value={startingClass.id}>
                    {startingClass.name} - {startingClass.subtitle}
                  </option>
                ))}
                <option value={customStartingClass.id}>Custom</option>
              </select>
            </label>

            <label>
              <span>Starting level</span>
              <input
                min="1"
                type="number"
                value={startingLevel}
                onChange={(event) => {
                  updateStartingLevel(toNumber(event.target.value, 1));
                }}
              />
            </label>

            <label>
              <span>Current level</span>
              <input
                min={startingLevel}
                type="number"
                value={currentLevel}
                onChange={(event) =>
                  setCurrentLevel(Math.max(startingLevel, toNumber(event.target.value, startingLevel)))
                }
              />
              <small className="derived-points">{availablePoints} assignable points</small>
            </label>
          </div>

          <div className="summary-grid" aria-label="Point summary">
            <div>
              <span>Assigned</span>
              <strong>{analysis.pointsUsed}</strong>
            </div>
            <div className={remainingClass}>
              <span>Remaining</span>
              <strong>{analysis.pointsRemaining}</strong>
            </div>
            <div>
              <span>Need</span>
              <strong>{analysis.pointsRequiredForTargets}</strong>
            </div>
            <div className={analysis.targetOverBudget > 0 ? "danger" : ""}>
              <span>Short</span>
              <strong>{analysis.targetOverBudget}</strong>
            </div>
          </div>

          <div className="planner-actions">
            <div className="tooltip-wrap">
              <button
                aria-describedby="autofill-tooltip"
                className="primary"
                type="button"
                onClick={() => setAllocation(analysis.requiredAllocation)}
              >
                <Target size={16} aria-hidden="true" />
                Autofill targets
              </button>
              <div className="tooltip-card" id="autofill-tooltip" role="tooltip">
                Autofill looks only at selected rosaries. It finds the highest required value for each attribute,
                then replaces your assigned points with the minimum points needed from your current base stats.
                It will not add extra points beyond those requirements; if the selected requirements exceed your
                level-based point budget, the shortage stays visible in the summary.
              </div>
            </div>
            <button type="button" onClick={() => setAllocation(createAttributeValues(0))}>
              <RotateCcw size={16} aria-hidden="true" />
              Reset points
            </button>
            <button type="button" onClick={() => setSelectedBeadIds(new Set())}>
              <X size={16} aria-hidden="true" />
              Clear beads
            </button>
          </div>

          {analysis.missingForSelected.length > 0 && (
            <div className="notice danger">
              <strong>Selected bead gaps</strong>
              <span>
                {analysis.missingForSelected
                  .map((requirement) => `${requirement.attribute} +${requirement.value}`)
                  .join(", ")}
              </span>
            </div>
          )}

          <div className="attribute-list">
            {ATTRIBUTE_KEYS.map((attribute) => {
              const target = analysis.targetAttributes[attribute];
              const stat = statsByAttribute.get(attribute);
              const targetSources = target
                ? selectedBeads
                    .filter((bead) =>
                      bead.requirements.some(
                        (requirement) => requirement.attribute === attribute && requirement.value === target,
                      ),
                    )
                    .map((bead) => bead.name)
                : [];

              return (
                <div className="attribute-row" key={attribute}>
                  <div className="attribute-copy">
                    <strong>{attribute}</strong>
                    <span>{stat?.strong.join(", ")}</span>
                  </div>

                  <label className="compact-input">
                    <span>Base</span>
                    <input
                      min="0"
                      type="number"
                      value={baseAttributes[attribute]}
                      onChange={(event) =>
                        setBaseAttribute(attribute, toNumber(event.target.value, baseAttributes[attribute]))
                      }
                    />
                  </label>

                  <div className="stepper" aria-label={`${attribute} assigned points`}>
                    <button
                      type="button"
                      aria-label={`Remove one ${attribute} point`}
                      onClick={() => setAllocatedAttribute(attribute, allocation[attribute] - 1)}
                    >
                      <Minus size={14} aria-hidden="true" />
                    </button>
                    <input
                      min="0"
                      type="number"
                      value={allocation[attribute]}
                      onChange={(event) =>
                        setAllocatedAttribute(attribute, toNumber(event.target.value, allocation[attribute]))
                      }
                    />
                    <button
                      type="button"
                      aria-label={`Add one ${attribute} point`}
                      onClick={() => setAllocatedAttribute(attribute, allocation[attribute] + 1)}
                    >
                      <Plus size={14} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="attribute-total">
                    <span>{analysis.currentAttributes[attribute]}</span>
                    {target ? (
                      <small className="target-source" title={targetSources.join(", ")}>
                        <span>Target {target}</span>
                        <em>{formatTargetSources(targetSources)}</em>
                      </small>
                    ) : (
                      <small>No target</small>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        <section className="bead-panel" aria-label="Rosary beads">
          <div className="panel-header bead-header">
            <div>
              <p className="eyebrow">{selectedSummary}</p>
              <h2>Rosary beads</h2>
            </div>
            <Sparkles size={20} aria-hidden="true" />
          </div>

          {selectedBeads.length > 0 && (
            <section className="selected-rosaries" aria-label="Selected rosaries">
              <div className="selected-rosaries-title">
                <span>
                  <Wand2 size={14} aria-hidden="true" />
                  Selected rosaries
                </span>
                <strong>{selectedBeads.length}</strong>
              </div>
              <div className="selected-rosary-grid">
                {selectedBeads.map((bead) => (
                  <BeadCard
                    compact
                    bead={bead}
                    currentAttributes={analysis.currentAttributes}
                    key={bead.id}
                    onToggle={toggleBead}
                    selected={selectedBeadIds.has(bead.id)}
                  />
                ))}
              </div>
            </section>
          )}

          <div className="filter-bar">
            <label className="search-box">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search beads, requirements, locations"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>

            <label>
              <Filter size={14} aria-hidden="true" />
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                <option value="all">All types</option>
                {beadTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <select
                value={attributeFilter}
                onChange={(event) => setAttributeFilter(event.target.value as "all" | AttributeKey)}
              >
                <option value="all">All attributes</option>
                {ATTRIBUTE_KEYS.map((attribute) => (
                  <option key={attribute} value={attribute}>
                    {attribute}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)}>
                <option value="all">All locations</option>
                {locations.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              >
                <option value="all">All status</option>
                <option value="selected">Selected</option>
                <option value="unlocked">Unlocked</option>
                <option value="locked">Locked</option>
              </select>
            </label>

            <button type="button" onClick={clearFilters}>
              <X size={15} aria-hidden="true" />
              Clear filters
            </button>
          </div>

          <div className="result-count">
            Showing {filteredBeads.length} of {beads.length}
          </div>

          <div className="bead-grid">
            {filteredBeads.map((bead) => {
              const selected = selectedBeadIds.has(bead.id);

              return (
                <BeadCard
                  bead={bead}
                  currentAttributes={analysis.currentAttributes}
                  key={bead.id}
                  onToggle={toggleBead}
                  selected={selected}
                />
              );
            })}
          </div>
        </section>
      </section>

      <footer className="app-footer">
        {DATA_SOURCES.map((sourceEntry) => (
          <a key={sourceEntry.url} href={sourceEntry.url} target="_blank" rel="noreferrer">
            {sourceEntry.label}
          </a>
        ))}
      </footer>
    </main>
  );
}
