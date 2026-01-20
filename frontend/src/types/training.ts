/**
 * A single entity annotation: [start_char, end_char, label]
 */
export type EntityAnnotation = [number, number, string];

/**
 * A training example with text and entity annotations
 */
export interface TrainingExample {
  text: string;
  entities: EntityAnnotation[];
}

/**
 * Entity label types from PDGA patterns
 */
export type EntityLabel =
  | "RULE_REF"
  | "PENALTY"
  | "AREA"
  | "THROW_TYPE"
  | "ROLE"
  | "EQUIPMENT"
  | "MEASUREMENT"
  | "GAME_CONCEPT"
  // Standard spaCy entity types that may appear
  | "PERSON"
  | "ORG"
  | "GPE"
  | "LOC"
  | "DATE"
  | "TIME"
  | "MONEY"
  | "QUANTITY"
  | "ORDINAL"
  | "CARDINAL"
  | "PERCENT"
  | "EVENT"
  | "WORK_OF_ART"
  | "LAW"
  | "LANGUAGE"
  | "PRODUCT"
  | "NORP"
  | "FAC";

/**
 * A text segment with optional entity label
 */
export interface TextSegment {
  text: string;
  label: string | null;
  start: number;
  end: number;
}
