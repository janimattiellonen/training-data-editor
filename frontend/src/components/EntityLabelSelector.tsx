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
};

/**
 * Dropdown selector for changing an entity's label
 * Uses a Portal to render outside the DOM hierarchy for proper positioning
 */
export function EntityLabelSelector({
  currentLabel,
  onSelect,
  onClose,
  anchorPosition,
}: EntityLabelSelectorProps) {
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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

  const dropdown = (
    <div
      ref={containerRef}
      style={{
        position: "fixed",
        top: anchorPosition.top,
        left: anchorPosition.left,
        zIndex: 9999,
      }}
      className="bg-white rounded-lg shadow-lg border border-gray-200 w-64 max-h-80 overflow-hidden"
    >
      {/* Search input */}
      <div className="p-2 border-b border-gray-200">
        <input
          ref={inputRef}
          type="text"
          placeholder="Search labels..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Labels list */}
      <div className="overflow-y-auto max-h-60">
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
    </div>
  );

  return createPortal(dropdown, document.body);
}
