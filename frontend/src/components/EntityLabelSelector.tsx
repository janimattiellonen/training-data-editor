import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { getEntityColor, getAllEntityLabels, isPdgaEntityType } from "../utils/colors";

type Position = {
  top: number;
  left: number;
};

type EntityLabelSelectorProps = {
  currentLabel: string;
  onSelect: (label: string) => void;
  onClose: () => void;
  anchorPosition: Position;
  /** Optional callback to remove the label entirely (unlabel the entity) */
  onRemove?: () => void;
};

/**
 * Dropdown selector for changing an entity's label
 * Uses a Portal to render outside the DOM hierarchy for proper positioning
 */
// Popup dimensions (approximate max values)
const POPUP_WIDTH = 256; // w-64 = 16rem = 256px
const POPUP_MAX_HEIGHT = 320; // max-h-80 = 20rem = 320px
const VIEWPORT_PADDING = 8;

/**
 * Adjusts position to keep popup within viewport bounds
 */
function adjustPositionToViewport(
  position: Position,
  popupWidth = POPUP_WIDTH,
  popupHeight = POPUP_MAX_HEIGHT
): Position {
  const adjusted = { ...position };

  // Check right boundary - shift left if needed
  if (position.left + popupWidth > window.innerWidth - VIEWPORT_PADDING) {
    adjusted.left = Math.max(VIEWPORT_PADDING, window.innerWidth - popupWidth - VIEWPORT_PADDING);
  }

  // Check left boundary
  adjusted.left = Math.max(VIEWPORT_PADDING, adjusted.left);

  // Check bottom boundary - flip to above if not enough space below
  if (position.top + popupHeight > window.innerHeight - VIEWPORT_PADDING) {
    // Calculate how much space we have above the anchor
    // The anchor is at position.top - 4 (we added 4px offset when positioning)
    const anchorTop = position.top - 4;
    adjusted.top = Math.max(VIEWPORT_PADDING, anchorTop - popupHeight - 4);
  }

  return adjusted;
}

export function EntityLabelSelector({
  currentLabel,
  onSelect,
  onClose,
  anchorPosition,
  onRemove,
}: EntityLabelSelectorProps) {
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Calculate adjusted position to stay within viewport
  const adjustedPosition = adjustPositionToViewport(anchorPosition);

  const allLabels = getAllEntityLabels();

  // Filter labels based on search
  const filteredLabels = allLabels.filter((label) =>
    label.toLowerCase().includes(search.toLowerCase())
  );

  // Separate PDGA and standard labels
  const pdgaLabels = filteredLabels.filter(isPdgaEntityType);
  const standardLabels = filteredLabels.filter((l) => !isPdgaEntityType(l));

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onClose();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Handle keyboard navigation
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleLabelClick = (label: string) => {
    if (label !== currentLabel) {
      onSelect(label);
    }
    onClose();
  };

  const handleRemove = () => {
    if (onRemove) {
      onRemove();
    }
    onClose();
  };

  const dropdown = (
    <div
      ref={containerRef}
      data-entity-selector
      role="dialog"
      aria-modal="false"
      aria-label={currentLabel ? `Change entity label from ${currentLabel}` : "Select entity label"}
      style={{
        position: "fixed",
        top: adjustedPosition.top,
        left: adjustedPosition.left,
        zIndex: 9999,
      }}
      className="bg-white rounded-lg shadow-lg border border-gray-200 w-64 max-h-80 flex flex-col"
    >
      {/* Search input */}
      <div className="p-2 border-b border-gray-200 flex-shrink-0">
        <input
          ref={inputRef}
          type="text"
          placeholder="Search labels..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search entity labels"
          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="mt-1 text-xs text-gray-500">
          {filteredLabels.length} {filteredLabels.length === 1 ? "label" : "labels"} available
        </div>
      </div>

      {/* Labels list */}
      <div className="overflow-y-auto flex-1 min-h-0">
        {/* PDGA Labels */}
        {pdgaLabels.length > 0 && (
          <div className="p-2">
            <div className="text-xs font-medium text-gray-500 mb-1">PDGA Entities</div>
            <div className="flex flex-wrap gap-1">
              {pdgaLabels.map((label) => {
                const colors = getEntityColor(label);
                const isSelected = label === currentLabel;
                return (
                  <button
                    key={label}
                    onClick={() => handleLabelClick(label)}
                    className={`
                      ${colors.bg} ${colors.text} ${colors.border}
                      px-2 py-1 rounded text-xs font-medium border
                      hover:opacity-80 transition-opacity
                      ${isSelected ? "ring-2 ring-blue-500" : ""}
                    `}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Standard Labels */}
        {standardLabels.length > 0 && (
          <div className="p-2 border-t border-gray-100">
            <div className="text-xs font-medium text-gray-500 mb-1">Standard Entities</div>
            <div className="flex flex-wrap gap-1">
              {standardLabels.map((label) => {
                const colors = getEntityColor(label);
                const isSelected = label === currentLabel;
                return (
                  <button
                    key={label}
                    onClick={() => handleLabelClick(label)}
                    className={`
                      ${colors.bg} ${colors.text} ${colors.border}
                      px-2 py-1 rounded text-xs font-medium border
                      hover:opacity-80 transition-opacity
                      ${isSelected ? "ring-2 ring-blue-500" : ""}
                    `}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* No results */}
        {filteredLabels.length === 0 && (
          <div className="p-4 text-center text-sm text-gray-500">No labels found</div>
        )}
      </div>

      {/* Remove label button - only shown when onRemove is provided */}
      {onRemove && (
        <div className="p-2 border-t border-gray-200 flex-shrink-0">
          <button
            onClick={handleRemove}
            className="w-full px-3 py-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors"
          >
            Remove label
          </button>
        </div>
      )}
    </div>
  );

  return createPortal(dropdown, document.body);
}
