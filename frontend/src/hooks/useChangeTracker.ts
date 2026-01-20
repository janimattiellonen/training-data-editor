import { useState, useCallback, useMemo } from "react";
import type { TrainingExample } from "../types/training";
import type { ExampleChange } from "../services/api";

/**
 * Represents a single entity change for undo/redo
 */
export type EntityChangeRecord = {
  exampleIndex: number;
  entityIndex: number;
  oldLabel: string;
  newLabel: string;
  timestamp: number;
};

/**
 * Hook for tracking changes to training data with undo/redo support
 */
export function useChangeTracker(initialData: TrainingExample[]) {
  // Working copy of the data that can be modified
  const [workingData, setWorkingData] = useState<TrainingExample[]>(initialData);

  // History of changes for undo/redo
  const [undoStack, setUndoStack] = useState<EntityChangeRecord[]>([]);
  const [redoStack, setRedoStack] = useState<EntityChangeRecord[]>([]);

  // Track which examples have been modified (by index)
  const [modifiedIndices, setModifiedIndices] = useState<Set<number>>(new Set());

  /**
   * Reset working data when initial data changes (e.g., after save)
   */
  const resetToInitial = useCallback((newData: TrainingExample[]) => {
    setWorkingData(newData);
    setUndoStack([]);
    setRedoStack([]);
    setModifiedIndices(new Set());
  }, []);

  /**
   * Update an entity's label
   */
  const updateEntityLabel = useCallback(
    (exampleIndex: number, entityIndex: number, newLabel: string) => {
      setWorkingData((prev) => {
        const newData = [...prev];
        const example = { ...newData[exampleIndex] };
        const entities = [...example.entities];
        const entity = entities[entityIndex];

        const oldLabel = entity[2];

        // Don't update if label hasn't changed
        if (oldLabel === newLabel) {
          return prev;
        }

        // Update the entity with new label
        entities[entityIndex] = [entity[0], entity[1], newLabel];
        example.entities = entities;
        newData[exampleIndex] = example;

        // Record the change for undo
        const changeRecord: EntityChangeRecord = {
          exampleIndex,
          entityIndex,
          oldLabel,
          newLabel,
          timestamp: Date.now(),
        };

        setUndoStack((stack) => [...stack, changeRecord]);
        setRedoStack([]); // Clear redo stack on new change

        // Mark this example as modified
        setModifiedIndices((indices) => new Set([...indices, exampleIndex]));

        return newData;
      });
    },
    []
  );

  /**
   * Undo the last change
   */
  const undo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) {
        return stack;
      }

      const lastChange = stack[stack.length - 1];
      const newStack = stack.slice(0, -1);

      // Apply the reverse change
      setWorkingData((prev) => {
        const newData = [...prev];
        const example = { ...newData[lastChange.exampleIndex] };
        const entities = [...example.entities];
        const entity = entities[lastChange.entityIndex];

        entities[lastChange.entityIndex] = [entity[0], entity[1], lastChange.oldLabel];
        example.entities = entities;
        newData[lastChange.exampleIndex] = example;

        return newData;
      });

      // Add to redo stack
      setRedoStack((redo) => [...redo, lastChange]);

      // Recalculate modified indices
      const stillModified = new Set(newStack.map((change) => change.exampleIndex));
      setModifiedIndices(stillModified);

      return newStack;
    });
  }, []);

  /**
   * Redo the last undone change
   */
  const redo = useCallback(() => {
    setRedoStack((stack) => {
      if (stack.length === 0) {
        return stack;
      }

      const lastUndo = stack[stack.length - 1];
      const newStack = stack.slice(0, -1);

      // Reapply the change
      setWorkingData((prev) => {
        const newData = [...prev];
        const example = { ...newData[lastUndo.exampleIndex] };
        const entities = [...example.entities];
        const entity = entities[lastUndo.entityIndex];

        entities[lastUndo.entityIndex] = [entity[0], entity[1], lastUndo.newLabel];
        example.entities = entities;
        newData[lastUndo.exampleIndex] = example;

        return newData;
      });

      // Add back to undo stack
      setUndoStack((undo) => [...undo, lastUndo]);

      // Update modified indices
      setModifiedIndices((indices) => new Set([...indices, lastUndo.exampleIndex]));

      return newStack;
    });
  }, []);

  /**
   * Get all changes to be saved (only modified examples)
   */
  const getChangesToSave = useCallback((): ExampleChange[] => {
    return Array.from(modifiedIndices).map((exampleIndex) => ({
      exampleIndex,
      entities: workingData[exampleIndex].entities,
    }));
  }, [modifiedIndices, workingData]);

  /**
   * Check if there are unsaved changes
   */
  const hasUnsavedChanges = useMemo(() => modifiedIndices.size > 0, [modifiedIndices]);

  /**
   * Get count of modified examples
   */
  const modifiedCount = useMemo(() => modifiedIndices.size, [modifiedIndices]);

  /**
   * Check if a specific example has been modified
   */
  const isModified = useCallback(
    (exampleIndex: number) => modifiedIndices.has(exampleIndex),
    [modifiedIndices]
  );

  return {
    workingData,
    hasUnsavedChanges,
    modifiedCount,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    updateEntityLabel,
    undo,
    redo,
    getChangesToSave,
    resetToInitial,
    isModified,
  };
}
