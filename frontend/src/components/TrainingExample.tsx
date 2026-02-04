import type { TrainingExample as TrainingExampleType } from "../types/training";
import { EntityHighlighter } from "./EntityHighlighter";
import { getEntityColor } from "../utils/colors";

type TrainingExampleProps = {
  example: TrainingExampleType;
  index: number;
  isModified?: boolean;
  editable?: boolean;
  onEntityLabelChange?: (entityIndex: number, newLabel: string) => void;
  onAddEntity?: (start: number, end: number, label: string) => void;
  onReplaceEntities?: (
    entityIndicesToRemove: number[],
    newStart: number,
    newEnd: number,
    newLabel: string
  ) => void;
  onRemoveEntity?: (entityIndex: number) => void;
};

/**
 * Renders a single training example with highlighted entities
 */
export function TrainingExample({
  example,
  index,
  isModified = false,
  editable = false,
  onEntityLabelChange,
  onAddEntity,
  onReplaceEntities,
  onRemoveEntity,
}: TrainingExampleProps) {
  // Get unique entity labels in this example
  const uniqueLabels = [...new Set(example.entities.map(([, , label]) => label))];

  return (
    <div
      className={`
        bg-white rounded-lg shadow-md border overflow-hidden
        ${isModified ? "border-amber-400 ring-2 ring-amber-200" : "border-gray-200"}
      `}
    >
      {/* Header */}
      <div
        className={`
          px-4 py-2 border-b flex items-center justify-between
          ${isModified ? "bg-amber-50 border-amber-200" : "bg-gray-50 border-gray-200"}
        `}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-600">Example #{index + 1}</span>
          {isModified && (
            <span className="px-2 py-0.5 bg-amber-200 text-amber-800 text-xs font-medium rounded">
              Modified
            </span>
          )}
        </div>
        <span className="text-xs text-gray-500">{example.entities.length} entities</span>
      </div>

      {/* Text with highlighted entities */}
      <div className="p-4">
        <EntityHighlighter
          text={example.text}
          entities={example.entities}
          editable={editable}
          onEntityLabelChange={onEntityLabelChange}
          onAddEntity={onAddEntity}
          onReplaceEntities={onReplaceEntities}
          onRemoveEntity={onRemoveEntity}
        />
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
