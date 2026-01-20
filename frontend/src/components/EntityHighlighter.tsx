import { useMemo } from "react";
import type { EntityAnnotation, TextSegment } from "../types/training";
import { getEntityColor } from "../utils/colors";

interface EntityHighlighterProps {
  text: string;
  entities: EntityAnnotation[];
}

/**
 * Convert text and entity annotations into segments for rendering
 */
function segmentText(text: string, entities: EntityAnnotation[]): TextSegment[] {
  if (entities.length === 0) {
    return [{ text, label: null, start: 0, end: text.length }];
  }

  // Sort entities by start position
  const sortedEntities = [...entities].sort((a, b) => a[0] - b[0]);

  const segments: TextSegment[] = [];
  let currentPos = 0;

  for (const [start, end, label] of sortedEntities) {
    // Add non-entity text before this entity
    if (start > currentPos) {
      segments.push({
        text: text.slice(currentPos, start),
        label: null,
        start: currentPos,
        end: start,
      });
    }

    // Add the entity
    segments.push({
      text: text.slice(start, end),
      label,
      start,
      end,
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
    });
  }

  return segments;
}

/**
 * Renders a single text segment with optional entity highlighting
 */
function Segment({ segment }: { segment: TextSegment }) {
  if (!segment.label) {
    // Plain text - preserve whitespace and newlines
    return <span className="whitespace-pre-wrap">{segment.text}</span>;
  }

  const colors = getEntityColor(segment.label);

  return (
    <span
      className={`
        ${colors.bg} ${colors.text} ${colors.border}
        px-1 py-0.5 rounded border
        font-medium text-sm
        inline-block
        cursor-default
      `}
      title={`${segment.label}: "${segment.text}" (${segment.start}-${segment.end})`}
    >
      {segment.text}
      <sup className="ml-0.5 text-xs opacity-70">{segment.label}</sup>
    </span>
  );
}

/**
 * Component that highlights entities in text with colored backgrounds
 */
export function EntityHighlighter({ text, entities }: EntityHighlighterProps) {
  const segments = useMemo(() => segmentText(text, entities), [text, entities]);

  return (
    <div className="leading-relaxed">
      {segments.map((segment, index) => (
        <Segment key={`${segment.start}-${segment.end}-${index}`} segment={segment} />
      ))}
    </div>
  );
}
