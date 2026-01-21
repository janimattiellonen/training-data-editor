import { useState, useEffect, useMemo, useCallback } from "react";
import type { TrainingExample as TrainingExampleType } from "../types/training";
import { TrainingExample } from "../components/TrainingExample";
import { EntityLegend } from "../components/EntityLegend";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { isPdgaEntityType } from "../utils/colors";
import { useChangeTracker } from "../hooks/useChangeTracker";
import { saveTrainingDataChanges, fetchTrainingData } from "../services/api";

export function EditorPage() {
  const [originalData, setOriginalData] = useState<TrainingExampleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [selectedLabels, setSelectedLabels] = useState<Set<string>>(new Set());
  const [searchText, setSearchText] = useState("");
  const [page, setPage] = useState(0);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const pageSize = 20;

  // Change tracker for editing
  const {
    workingData,
    hasUnsavedChanges,
    modifiedCount,
    canUndo,
    canRedo,
    updateEntityLabel,
    addEntity,
    removeEntity,
    replaceEntities,
    undo,
    redo,
    getChangesToSave,
    resetToInitial,
    isModified,
  } = useChangeTracker(originalData);

  // Load training data from backend
  useEffect(() => {
    fetchTrainingData()
      .then((jsonData) => {
        setOriginalData(jsonData);
        resetToInitial(jsonData);
        // Initialize with all labels selected
        const allLabels = new Set<string>();
        jsonData.forEach((example) => {
          example.entities.forEach(([, , label]) => allLabels.add(label));
        });
        setSelectedLabels(allLabels);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [resetToInitial]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Get all unique labels from working data
  const allLabels = useMemo(() => {
    const labels = new Set<string>();
    workingData.forEach((example) => {
      example.entities.forEach(([, , label]) => labels.add(label));
    });
    return Array.from(labels);
  }, [workingData]);

  // Filter examples and track original indices
  const filteredDataWithIndices = useMemo(() => {
    const result: { example: TrainingExampleType; originalIndex: number }[] = [];

    workingData.forEach((example, originalIndex) => {
      // Check if any entity matches selected labels
      const hasSelectedLabel = example.entities.some(([, , label]) => selectedLabels.has(label));

      // Check if text matches search
      const matchesSearch =
        searchText === "" || example.text.toLowerCase().includes(searchText.toLowerCase());

      if (hasSelectedLabel && matchesSearch) {
        result.push({ example, originalIndex });
      }
    });

    return result;
  }, [workingData, selectedLabels, searchText]);

  // Paginate filtered data
  const paginatedData = useMemo(() => {
    const start = page * pageSize;
    return filteredDataWithIndices.slice(start, start + pageSize);
  }, [filteredDataWithIndices, page]);

  const totalPages = Math.ceil(filteredDataWithIndices.length / pageSize);

  // Handle save
  const handleSave = useCallback(async () => {
    const changes = getChangesToSave();
    if (changes.length === 0) {
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      await saveTrainingDataChanges(changes);
      // Update original data with the saved changes
      setOriginalData(workingData);
      resetToInitial(workingData);
      setSaveSuccess(true);
      // Clear success message after 3 seconds
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSaving(false);
    }
  }, [getChangesToSave, workingData, resetToInitial]);

  // Handle entity label change
  const handleEntityLabelChange = useCallback(
    (exampleIndex: number, entityIndex: number, newLabel: string) => {
      updateEntityLabel(exampleIndex, entityIndex, newLabel);
    },
    [updateEntityLabel]
  );

  // Handle adding a new entity
  const handleAddEntity = useCallback(
    (exampleIndex: number, start: number, end: number, label: string) => {
      addEntity(exampleIndex, start, end, label);
    },
    [addEntity]
  );

  // Handle replacing/merging entities
  const handleReplaceEntities = useCallback(
    (
      exampleIndex: number,
      entityIndicesToRemove: number[],
      newStart: number,
      newEnd: number,
      newLabel: string
    ) => {
      replaceEntities(exampleIndex, entityIndicesToRemove, newStart, newEnd, newLabel);
    },
    [replaceEntities]
  );

  // Handle removing an entity (unlabeling)
  const handleRemoveEntity = useCallback(
    (exampleIndex: number, entityIndex: number) => {
      removeEntity(exampleIndex, entityIndex);
    },
    [removeEntity]
  );

  // Label toggle handlers
  const handleToggleLabel = (label: string) => {
    setSelectedLabels((prev) => {
      const next = new Set(prev);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return next;
    });
    setPage(0);
  };

  const handleSelectAll = () => {
    setSelectedLabels(new Set(allLabels));
    setPage(0);
  };

  const handleSelectNone = () => {
    setSelectedLabels(new Set());
    setPage(0);
  };

  const handleSelectPdgaOnly = () => {
    setSelectedLabels(new Set(allLabels.filter(isPdgaEntityType)));
    setPage(0);
  };

  const handleSearchChange = (value: string) => {
    setSearchText(value);
    setPage(0);
  };

  // Handle reset all changes
  const handleReset = useCallback(() => {
    resetToInitial(originalData);
    setShowResetDialog(false);
  }, [originalData, resetToInitial]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-600">Loading training data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="bg-red-50 text-red-600 p-4 rounded-lg border border-red-200">
          <h2 className="font-semibold">Error loading data</h2>
          <p className="text-sm mt-1">{error}</p>
          <p className="text-xs mt-2 text-red-500">Make sure the backend API is running</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Editor header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">
            {filteredDataWithIndices.length} of {workingData.length} examples
            {hasUnsavedChanges && (
              <span className="ml-2 text-amber-600">({modifiedCount} modified)</span>
            )}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {/* Undo/Redo/Reset */}
          <div className="flex items-center gap-1">
            <button
              onClick={undo}
              disabled={!canUndo}
              className="px-2 py-1 text-sm rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Undo (Ctrl+Z)"
            >
              Undo
            </button>
            <button
              onClick={redo}
              disabled={!canRedo}
              className="px-2 py-1 text-sm rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Redo (Ctrl+Y)"
            >
              Redo
            </button>
            <button
              onClick={() => setShowResetDialog(true)}
              disabled={!hasUnsavedChanges}
              className="px-2 py-1 text-sm rounded border border-red-300 bg-white text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Reset all changes"
            >
              Reset
            </button>
          </div>

          {/* Search */}
          <input
            type="text"
            placeholder="Search text..."
            value={searchText}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64"
          />

          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={!hasUnsavedChanges || saving}
            className={`
              px-4 py-2 rounded-lg text-sm font-medium
              ${
                hasUnsavedChanges
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-gray-200 text-gray-500 cursor-not-allowed"
              }
              disabled:opacity-50
            `}
          >
            {saving ? "Saving..." : `Save Changes${hasUnsavedChanges ? ` (${modifiedCount})` : ""}`}
          </button>
        </div>
      </div>

      {/* Save status messages */}
      {saveError && (
        <div className="mb-4 p-2 bg-red-50 text-red-600 text-sm rounded border border-red-200">
          {saveError}
        </div>
      )}
      {saveSuccess && (
        <div className="mb-4 p-2 bg-green-50 text-green-600 text-sm rounded border border-green-200">
          Changes saved successfully!
        </div>
      )}

      {/* Legend / Filter */}
      <div className="mb-6">
        <EntityLegend
          labels={allLabels}
          selectedLabels={selectedLabels}
          onToggleLabel={handleToggleLabel}
          onSelectAll={handleSelectAll}
          onSelectNone={handleSelectNone}
          onSelectPdgaOnly={handleSelectPdgaOnly}
        />
      </div>

      {/* Editing hint */}
      <div className="mb-4 p-3 bg-blue-50 text-blue-700 text-sm rounded-lg border border-blue-200">
        <strong>Tip:</strong> Click on any entity label to change its classification. Select text
        (including labeled and unlabeled parts) to create new entities or extend/merge existing
        ones.
      </div>

      {/* Examples */}
      {filteredDataWithIndices.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No examples match the current filters</div>
      ) : (
        <>
          <div className="space-y-4">
            {paginatedData.map(({ example, originalIndex }) => (
              <TrainingExample
                key={originalIndex}
                example={example}
                index={originalIndex}
                isModified={isModified(originalIndex)}
                editable={true}
                onEntityLabelChange={(entityIndex, newLabel) =>
                  handleEntityLabelChange(originalIndex, entityIndex, newLabel)
                }
                onAddEntity={(start, end, label) =>
                  handleAddEntity(originalIndex, start, end, label)
                }
                onReplaceEntities={(entityIndicesToRemove, newStart, newEnd, newLabel) =>
                  handleReplaceEntities(
                    originalIndex,
                    entityIndicesToRemove,
                    newStart,
                    newEnd,
                    newLabel
                  )
                }
                onRemoveEntity={(entityIndex) => handleRemoveEntity(originalIndex, entityIndex)}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-2 rounded bg-white border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600 px-4">
                Page {page + 1} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="px-3 py-2 rounded bg-white border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Reset confirmation dialog */}
      <ConfirmDialog
        isOpen={showResetDialog}
        title="Reset All Changes"
        message={`Are you sure you want to reset all changes? This will discard ${modifiedCount} modified example${modifiedCount !== 1 ? "s" : ""} and cannot be undone.`}
        confirmLabel="Reset"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleReset}
        onCancel={() => setShowResetDialog(false)}
      />
    </>
  );
}
