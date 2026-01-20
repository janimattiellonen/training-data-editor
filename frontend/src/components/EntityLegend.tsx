import { getEntityColor, isPdgaEntityType } from "../utils/colors";

interface EntityLegendProps {
  labels: string[];
  selectedLabels: Set<string>;
  onToggleLabel: (label: string) => void;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onSelectPdgaOnly: () => void;
}

/**
 * Legend showing all entity types with their colors
 * Also acts as a filter - click labels to toggle visibility
 */
export function EntityLegend({
  labels,
  selectedLabels,
  onToggleLabel,
  onSelectAll,
  onSelectNone,
  onSelectPdgaOnly,
}: EntityLegendProps) {
  // Separate PDGA and standard entity types
  const pdgaLabels = labels.filter(isPdgaEntityType).sort();
  const standardLabels = labels.filter((l) => !isPdgaEntityType(l)).sort();

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700">Entity Types</h3>
        <div className="flex gap-2">
          <button
            onClick={onSelectAll}
            className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-600"
          >
            All
          </button>
          <button
            onClick={onSelectPdgaOnly}
            className="text-xs px-2 py-1 rounded bg-blue-100 hover:bg-blue-200 text-blue-600"
          >
            PDGA Only
          </button>
          <button
            onClick={onSelectNone}
            className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-600"
          >
            None
          </button>
        </div>
      </div>

      {/* PDGA Entity Types */}
      {pdgaLabels.length > 0 && (
        <div className="mb-3">
          <div className="text-xs font-medium text-gray-500 mb-2">PDGA Entities</div>
          <div className="flex flex-wrap gap-2">
            {pdgaLabels.map((label) => {
              const colors = getEntityColor(label);
              const isSelected = selectedLabels.has(label);
              return (
                <button
                  key={label}
                  onClick={() => onToggleLabel(label)}
                  className={`
                    ${colors.bg} ${colors.text} ${colors.border}
                    px-2 py-1 rounded text-xs font-medium border
                    transition-opacity cursor-pointer
                    ${isSelected ? "opacity-100" : "opacity-40"}
                    hover:opacity-100
                  `}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Standard Entity Types */}
      {standardLabels.length > 0 && (
        <div>
          <div className="text-xs font-medium text-gray-500 mb-2">Standard Entities</div>
          <div className="flex flex-wrap gap-2">
            {standardLabels.map((label) => {
              const colors = getEntityColor(label);
              const isSelected = selectedLabels.has(label);
              return (
                <button
                  key={label}
                  onClick={() => onToggleLabel(label)}
                  className={`
                    ${colors.bg} ${colors.text} ${colors.border}
                    px-2 py-1 rounded text-xs font-medium border
                    transition-opacity cursor-pointer
                    ${isSelected ? "opacity-100" : "opacity-40"}
                    hover:opacity-100
                  `}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
