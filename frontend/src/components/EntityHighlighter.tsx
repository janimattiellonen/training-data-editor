import { useMemo, useState, useRef } from "react";
import type { EntityAnnotation } from "../types/training";
import { getEntityColor } from "../utils/colors";
import { EntityLabelSelector } from "./EntityLabelSelector";

type Position = {
  top: number;
  left: number;
};

/**
 * Extended text segment with entity index for editing
 */
type TextSegmentWithIndex = {
  text: string;
  label: string | null;
  start: number;
  end: number;
  entityIndex: number | null;
};

type EntityHighlighterProps = {
  text: string;
  entities: EntityAnnotation[];
  onEntityLabelChange?: (entityIndex: number, newLabel: string) => void;
  editable?: boolean;
};

/**
 * Convert text and entity annotations into segments for rendering
 */
function segmentText(text: string, entities: EntityAnnotation[]): TextSegmentWithIndex[] {
  if (entities.length === 0) {
    return [{ text, label: null, start: 0, end: text.length, entityIndex: null }];
  }

  // Create sorted entities with their original indices
  const indexedEntities = entities.map((entity, index) => ({ entity, index }));
  indexedEntities.sort((a, b) => a.entity[0] - b.entity[0]);

  const segments: TextSegmentWithIndex[] = [];
  let currentPos = 0;

  for (const { entity, index } of indexedEntities) {
    const [start, end, label] = entity;

    // Add non-entity text before this entity
    if (start > currentPos) {
      segments.push({
        text: text.slice(currentPos, start),
        label: null,
        start: currentPos,
        end: start,
        entityIndex: null,
      });
    }

    // Add the entity
    segments.push({
      text: text.slice(start, end),
      label,
      start,
      end,
      entityIndex: index,
    });

    currentPos = end;
  }

  // Add remaining text after last entity
  if (currentPos < text.length) {
    segments.push({
      text: text.slice(currentPos),
      label: null,
      start: currentPos,
      end: text.length,
      entityIndex: null,
    });
  }

  return segments;
}

type SegmentProps = {
  segment: TextSegmentWithIndex;
  editable: boolean;
  onLabelChange?: (newLabel: string) => void;
};

/**
 * Renders a single text segment with optional entity highlighting
 */
function Segment({ segment, editable, onLabelChange }: SegmentProps) {
  const [showSelector, setShowSelector] = useState(false);
  const [selectorPosition, setSelectorPosition] = useState<Position>({ top: 0, left: 0 });
  const spanRef = useRef<HTMLSpanElement>(null);

  if (!segment.label) {
    // Plain text - preserve whitespace and newlines
    return <span className="whitespace-pre-wrap">{segment.text}</span>;
  }

  const colors = getEntityColor(segment.label);
  const isEditable = editable && onLabelChange;

  const handleClick = () => {
    if (isEditable && spanRef.current) {
      const rect = spanRef.current.getBoundingClientRect();
      setSelectorPosition({
        top: rect.bottom + 4,
        left: rect.left,
      });
      setShowSelector(true);
    }
  };

  const handleSelect = (newLabel: string) => {
    if (onLabelChange) {
      onLabelChange(newLabel);
    }
    setShowSelector(false);
  };

  return (
    <span className="inline">
      <span
        ref={spanRef}
        onClick={handleClick}
        className={`
          ${colors.bg} ${colors.text} ${colors.border}
          px-1 py-0.5 rounded border
          font-medium text-sm
          inline
          ${isEditable ? "cursor-pointer hover:ring-2 hover:ring-blue-400" : "cursor-default"}
        `}
        title={
          isEditable
            ? `Click to change label (${segment.label})`
            : `${segment.label}: "${segment.text}" (${segment.start}-${segment.end})`
        }
      >
        {segment.text}
        <sup className="ml-0.5 text-xs opacity-70">{segment.label}</sup>
      </span>

      {showSelector && (
        <EntityLabelSelector
          currentLabel={segment.label}
          onSelect={handleSelect}
          onClose={() => setShowSelector(false)}
          anchorPosition={selectorPosition}
        />
      )}
    </span>
  );
}

/**
 * Component that highlights entities in text with colored backgrounds
 * Supports editing entity labels when editable=true and onEntityLabelChange is provided
 */
export function EntityHighlighter({
  text,
  entities,
  onEntityLabelChange,
  editable = false,
}: EntityHighlighterProps) {
  const segments = useMemo(() => segmentText(text, entities), [text, entities]);

  return (
    <div className="leading-relaxed">
      {segments.map((segment, index) => (
        <Segment
          key={`${segment.start}-${segment.end}-${index}`}
          segment={segment}
          editable={editable}
          onLabelChange={
            segment.entityIndex !== null && onEntityLabelChange
              ? (newLabel) => onEntityLabelChange(segment.entityIndex!, newLabel)
              : undefined
          }
        />
      ))}
    </div>
  );
}
