import type { TrainingExample as TrainingExampleType } from "../types/training";
import { EntityHighlighter } from "./EntityHighlighter";
import { getEntityColor } from "../utils/colors";

interface TrainingExampleProps {
  example: TrainingExampleType;
  index: number;
}

/**
 * Renders a single training example with highlighted entities
 */
export function TrainingExample({ example, index }: TrainingExampleProps) {
  // Get unique entity labels in this example
  const uniqueLabels = [...new Set(example.entities.map(([, , label]) => label))];

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex items-center justify-between">
        <span className="text-sm font-medium text-gray-600">Example #{index + 1}</span>
        <span className="text-xs text-gray-500">{example.entities.length} entities</span>
      </div>

      {/* Text with highlighted entities */}
      <div className="p-4">
        <EntityHighlighter text={example.text} entities={example.entities} />
      </div>

      {/* Entity summary */}
      {example.entities.length > 0 && (
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
          <div className="flex flex-wrap gap-2">
            {uniqueLabels.map((label) => {
              const colors = getEntityColor(label);
              const count = example.entities.filter(([, , l]) => l === label).length;
              return (
                <span
                  key={label}
                  className={`
                    ${colors.bg} ${colors.text} ${colors.border}
                    px-2 py-1 rounded-full text-xs font-medium border
                  `}
                >
                  {label} ({count})
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
