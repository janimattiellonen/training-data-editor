import { useMemo, useState, useRef, useCallback, useEffect } from "react";
import type { EntityAnnotation } from "../types/training";
import { getEntityColor } from "../utils/colors";
import { EntityLabelSelector } from "./EntityLabelSelector";

type Position = {
  top: number;
  left: number;
};

/**
 * Represents a text selection with character offsets and affected entities
 */
type SelectionInfo = {
  start: number;
  end: number;
  text: string;
  affectedEntityIndices: number[];
  position: Position;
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
  onAddEntity?: (start: number, end: number, label: string) => void;
  onReplaceEntities?: (
    entityIndicesToRemove: number[],
    newStart: number,
    newEnd: number,
    newLabel: string
  ) => void;
  onRemoveEntity?: (entityIndex: number) => void;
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
  onRemove?: () => void;
  /** Whether selection mode is active (disables click-to-edit for labeled segments) */
  selectionActive: boolean;
};

/**
 * Renders a single text segment with optional entity highlighting
 */
function Segment({ segment, editable, onLabelChange, onRemove, selectionActive }: SegmentProps) {
  const [showSelector, setShowSelector] = useState(false);
  const [selectorPosition, setSelectorPosition] = useState<Position>({ top: 0, left: 0 });
  const spanRef = useRef<HTMLSpanElement>(null);

  if (!segment.label) {
    // Plain text - preserve whitespace and newlines
    return (
      <span className="whitespace-pre-wrap" data-start={segment.start} data-end={segment.end}>
        {segment.text}
      </span>
    );
  }

  const colors = getEntityColor(segment.label);
  const isEditable = editable && onLabelChange && !selectionActive;

  const handleActivate = () => {
    if (isEditable && spanRef.current) {
      const rect = spanRef.current.getBoundingClientRect();
      setSelectorPosition({
        top: rect.bottom + 4,
        left: rect.left,
      });
      setShowSelector(true);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleActivate();
    }
  };

  const handleSelect = (newLabel: string) => {
    if (onLabelChange) {
      onLabelChange(newLabel);
    }
    setShowSelector(false);
    // Return focus to the segment after selection
    spanRef.current?.focus();
  };

  const handleClose = () => {
    setShowSelector(false);
    // Return focus to the segment when closing
    spanRef.current?.focus();
  };

  return (
    <span className="inline">
      <span
        ref={spanRef}
        onClick={handleActivate}
        onKeyDown={handleKeyDown}
        tabIndex={isEditable ? 0 : undefined}
        role={isEditable ? "button" : undefined}
        aria-label={
          isEditable
            ? `${segment.label} entity: ${segment.text}. Press Enter to change label.`
            : undefined
        }
        aria-haspopup={isEditable ? "dialog" : undefined}
        aria-expanded={isEditable ? showSelector : undefined}
        data-start={segment.start}
        data-end={segment.end}
        data-entity-index={segment.entityIndex}
        className={`
          ${colors.bg} ${colors.text} ${colors.border}
          px-1 py-0.5 rounded border
          font-medium text-sm
          inline
          ${isEditable ? "cursor-pointer hover:ring-2 hover:ring-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500" : "cursor-default"}
        `}
        title={
          isEditable
            ? `Press Enter or click to change label (${segment.label})`
            : `${segment.label}: "${segment.text}" (${segment.start}-${segment.end})`
        }
      >
        {segment.text}
        <sup className="ml-0.5 text-xs opacity-70" aria-hidden="true">
          {segment.label}
        </sup>
      </span>

      {showSelector && (
        <EntityLabelSelector
          currentLabel={segment.label}
          onSelect={handleSelect}
          onClose={handleClose}
          anchorPosition={selectorPosition}
          onRemove={onRemove}
        />
      )}
    </span>
  );
}

/**
 * Maps a DOM selection to character offsets within the text
 */
function getSelectionOffsets(
  containerRef: React.RefObject<HTMLDivElement | null>,
  text: string,
  entities: EntityAnnotation[]
): SelectionInfo | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !containerRef.current) {
    return null;
  }

  const range = selection.getRangeAt(0);

  // Check if selection is within our container
  if (!containerRef.current.contains(range.commonAncestorContainer)) {
    return null;
  }

  // Find the start and end spans with data attributes
  const findOffsetFromNode = (node: Node, offset: number): number | null => {
    // Walk up to find the span with data-start/data-end
    let current: Node | null = node;
    while (current && current !== containerRef.current) {
      if (current instanceof HTMLElement) {
        const start = current.getAttribute("data-start");
        const end = current.getAttribute("data-end");
        if (start !== null && end !== null) {
          const segmentStart = parseInt(start, 10);
          // The offset within the text node gives us the character position
          return segmentStart + offset;
        }
      }
      current = current.parentNode;
    }
    return null;
  };

  const startOffset = findOffsetFromNode(range.startContainer, range.startOffset);
  const endOffset = findOffsetFromNode(range.endContainer, range.endOffset);

  if (startOffset === null || endOffset === null) {
    return null;
  }

  // Normalize: ensure start < end
  const selStart = Math.min(startOffset, endOffset);
  const selEnd = Math.max(startOffset, endOffset);

  // Don't allow empty selections
  if (selStart === selEnd) {
    return null;
  }

  // Get the selected text
  const selectedText = text.slice(selStart, selEnd);

  // Find all entities that overlap with this selection
  const affectedEntityIndices: number[] = [];
  entities.forEach((entity, index) => {
    const [entityStart, entityEnd] = entity;
    // Check for any overlap
    if (entityStart < selEnd && entityEnd > selStart) {
      affectedEntityIndices.push(index);
    }
  });

  // Get position for the selector popup
  const rect = range.getBoundingClientRect();
  const position: Position = {
    top: rect.bottom + 4,
    left: rect.left,
  };

  return {
    start: selStart,
    end: selEnd,
    text: selectedText,
    affectedEntityIndices,
    position,
  };
}

/**
 * Component that highlights entities in text with colored backgrounds
 * Supports editing entity labels when editable=true and onEntityLabelChange is provided
 * Supports text selection to create new entities or extend/merge existing ones
 */
export function EntityHighlighter({
  text,
  entities,
  onEntityLabelChange,
  onAddEntity,
  onReplaceEntities,
  onRemoveEntity,
  editable = false,
}: EntityHighlighterProps) {
  const segments = useMemo(() => segmentText(text, entities), [text, entities]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Selection state for creating/extending entities
  const [selectionInfo, setSelectionInfo] = useState<SelectionInfo | null>(null);
  const [showSelectionSelector, setShowSelectionSelector] = useState(false);

  // Track the last focused element for focus restoration
  const lastFocusedElement = useRef<HTMLElement | null>(null);

  // Common selection handler used by both mouse and keyboard
  const checkAndShowSelection = useCallback(() => {
    if (!editable) {
      return;
    }

    const info = getSelectionOffsets(containerRef, text, entities);
    if (info && info.text.trim().length > 0) {
      lastFocusedElement.current = document.activeElement as HTMLElement;
      setSelectionInfo(info);
      setShowSelectionSelector(true);
    }
  }, [editable, text, entities]);

  // Handle text selection via mouse
  const handleMouseUp = useCallback(() => {
    // Small delay to let the selection finalize
    setTimeout(() => {
      checkAndShowSelection();
    }, 10);
  }, [checkAndShowSelection]);

  // Handle text selection via keyboard (Shift+Arrow keys)
  const handleKeyUp = useCallback(
    (event: React.KeyboardEvent) => {
      if (!editable) {
        return;
      }

      // Trigger selection check on Shift+Arrow keys
      if (
        event.shiftKey &&
        ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)
      ) {
        setTimeout(() => {
          checkAndShowSelection();
        }, 10);
      }
    },
    [editable, checkAndShowSelection]
  );

  // Clear selection when clicking elsewhere
  const handleClickOutside = useCallback(
    (event: MouseEvent) => {
      if (
        showSelectionSelector &&
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        // Don't close if clicking on the selector (it's a portal)
        const target = event.target as HTMLElement;
        if (!target.closest("[data-entity-selector]")) {
          setShowSelectionSelector(false);
          setSelectionInfo(null);
          window.getSelection()?.removeAllRanges();
        }
      }
    },
    [showSelectionSelector]
  );

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [handleClickOutside]);

  // Handle label selection for the text selection
  const handleSelectionLabelSelect = useCallback(
    (label: string) => {
      if (!selectionInfo) {
        return;
      }

      const { start, end, affectedEntityIndices } = selectionInfo;

      if (affectedEntityIndices.length === 0) {
        // Pure new entity - no existing entities affected
        if (onAddEntity) {
          onAddEntity(start, end, label);
        }
      } else {
        // Replace/merge existing entities with the new expanded selection
        if (onReplaceEntities) {
          onReplaceEntities(affectedEntityIndices, start, end, label);
        }
      }

      // Clear selection and restore focus
      setShowSelectionSelector(false);
      setSelectionInfo(null);
      window.getSelection()?.removeAllRanges();

      // Restore focus to the previously focused element or the container
      if (lastFocusedElement.current) {
        lastFocusedElement.current.focus();
      } else {
        containerRef.current?.focus();
      }
    },
    [selectionInfo, onAddEntity, onReplaceEntities]
  );

  const handleCloseSelector = useCallback(() => {
    setShowSelectionSelector(false);
    setSelectionInfo(null);
    window.getSelection()?.removeAllRanges();

    // Restore focus
    if (lastFocusedElement.current) {
      lastFocusedElement.current.focus();
    } else {
      containerRef.current?.focus();
    }
  }, []);

  // Determine current label for the selector (for highlighting)
  const currentLabelForSelection = useMemo(() => {
    if (!selectionInfo || selectionInfo.affectedEntityIndices.length === 0) {
      return "";
    }
    // Use the first affected entity's label as default
    const firstEntityIndex = selectionInfo.affectedEntityIndices[0];
    return entities[firstEntityIndex]?.[2] || "";
  }, [selectionInfo, entities]);

  // Generate screen reader announcement text
  const selectionAnnouncement = useMemo(() => {
    if (!selectionInfo) {
      return "";
    }
    const entityCount = selectionInfo.affectedEntityIndices.length;
    if (entityCount === 0) {
      return `Selected: "${selectionInfo.text}". Creating new entity. Choose a label.`;
    }
    return `Selected: "${selectionInfo.text}". Modifying ${entityCount} existing ${entityCount === 1 ? "entity" : "entities"}. Choose a label.`;
  }, [selectionInfo]);

  return (
    <div
      ref={containerRef}
      className="leading-relaxed select-text"
      onMouseUp={handleMouseUp}
      onKeyUp={handleKeyUp}
    >
      {segments.map((segment, index) => (
        <Segment
          key={`${segment.start}-${segment.end}-${index}`}
          segment={segment}
          editable={editable}
          selectionActive={showSelectionSelector}
          onLabelChange={
            segment.entityIndex !== null && onEntityLabelChange
              ? (newLabel) => onEntityLabelChange(segment.entityIndex!, newLabel)
              : undefined
          }
          onRemove={
            segment.entityIndex !== null && onRemoveEntity
              ? () => onRemoveEntity(segment.entityIndex!)
              : undefined
          }
        />
      ))}

      {/* Screen reader announcement for selection */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {showSelectionSelector && selectionAnnouncement}
      </div>

      {/* Selector for text selection (new entity or extend/merge) */}
      {showSelectionSelector && selectionInfo && (
        <EntityLabelSelector
          currentLabel={currentLabelForSelection}
          onSelect={handleSelectionLabelSelect}
          onClose={handleCloseSelector}
          anchorPosition={selectionInfo.position}
        />
      )}
    </div>
  );
}
