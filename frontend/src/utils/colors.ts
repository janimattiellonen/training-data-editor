/**
 * Color mapping for entity labels.
 * Each entity type has a background color and text color for good contrast.
 */
export interface EntityColor {
  bg: string;
  text: string;
  border: string;
}

/**
 * Color palette for PDGA-specific entity types
 */
export const ENTITY_COLORS: Record<string, EntityColor> = {
  // PDGA custom entity types
  RULE_REF: {
    bg: "bg-cyan-200",
    text: "text-cyan-900",
    border: "border-cyan-400",
  },
  PENALTY: {
    bg: "bg-red-200",
    text: "text-red-900",
    border: "border-red-400",
  },
  AREA: {
    bg: "bg-green-200",
    text: "text-green-900",
    border: "border-green-400",
  },
  THROW_TYPE: {
    bg: "bg-yellow-200",
    text: "text-yellow-900",
    border: "border-yellow-400",
  },
  ROLE: {
    bg: "bg-purple-200",
    text: "text-purple-900",
    border: "border-purple-400",
  },
  EQUIPMENT: {
    bg: "bg-blue-200",
    text: "text-blue-900",
    border: "border-blue-400",
  },
  MEASUREMENT: {
    bg: "bg-orange-200",
    text: "text-orange-900",
    border: "border-orange-400",
  },
  GAME_CONCEPT: {
    bg: "bg-pink-200",
    text: "text-pink-900",
    border: "border-pink-400",
  },

  // Standard spaCy entity types
  PERSON: {
    bg: "bg-indigo-200",
    text: "text-indigo-900",
    border: "border-indigo-400",
  },
  ORG: {
    bg: "bg-teal-200",
    text: "text-teal-900",
    border: "border-teal-400",
  },
  GPE: {
    bg: "bg-emerald-200",
    text: "text-emerald-900",
    border: "border-emerald-400",
  },
  LOC: {
    bg: "bg-lime-200",
    text: "text-lime-900",
    border: "border-lime-400",
  },
  DATE: {
    bg: "bg-amber-200",
    text: "text-amber-900",
    border: "border-amber-400",
  },
  TIME: {
    bg: "bg-amber-100",
    text: "text-amber-800",
    border: "border-amber-300",
  },
  QUANTITY: {
    bg: "bg-violet-200",
    text: "text-violet-900",
    border: "border-violet-400",
  },
  CARDINAL: {
    bg: "bg-fuchsia-200",
    text: "text-fuchsia-900",
    border: "border-fuchsia-400",
  },
  ORDINAL: {
    bg: "bg-rose-200",
    text: "text-rose-900",
    border: "border-rose-400",
  },
  MONEY: {
    bg: "bg-green-300",
    text: "text-green-900",
    border: "border-green-500",
  },
  PERCENT: {
    bg: "bg-sky-200",
    text: "text-sky-900",
    border: "border-sky-400",
  },
  EVENT: {
    bg: "bg-slate-200",
    text: "text-slate-900",
    border: "border-slate-400",
  },
  WORK_OF_ART: {
    bg: "bg-stone-200",
    text: "text-stone-900",
    border: "border-stone-400",
  },
  LAW: {
    bg: "bg-zinc-200",
    text: "text-zinc-900",
    border: "border-zinc-400",
  },
  LANGUAGE: {
    bg: "bg-neutral-200",
    text: "text-neutral-900",
    border: "border-neutral-400",
  },
  PRODUCT: {
    bg: "bg-red-100",
    text: "text-red-800",
    border: "border-red-300",
  },
  NORP: {
    bg: "bg-blue-100",
    text: "text-blue-800",
    border: "border-blue-300",
  },
  FAC: {
    bg: "bg-green-100",
    text: "text-green-800",
    border: "border-green-300",
  },
};

/**
 * Default colors for unknown entity types
 */
export const DEFAULT_ENTITY_COLOR: EntityColor = {
  bg: "bg-gray-200",
  text: "text-gray-900",
  border: "border-gray-400",
};

/**
 * Get colors for an entity label
 */
export function getEntityColor(label: string): EntityColor {
  return ENTITY_COLORS[label] || DEFAULT_ENTITY_COLOR;
}

/**
 * Get all unique entity labels from the color mapping
 */
export function getAllEntityLabels(): string[] {
  return Object.keys(ENTITY_COLORS);
}

/**
 * Check if a label is a PDGA-specific entity type
 */
export function isPdgaEntityType(label: string): boolean {
  const pdgaTypes = [
    "RULE_REF",
    "PENALTY",
    "AREA",
    "THROW_TYPE",
    "ROLE",
    "EQUIPMENT",
    "MEASUREMENT",
    "GAME_CONCEPT",
  ];
  return pdgaTypes.includes(label);
}
