import { useState, useCallback, useMemo, useRef } from "react";
import type { TrainingExample, EntityAnnotation } from "../types/training";
import type { ExampleChange } from "../services/api";

/**
 * Represents a label change for undo/redo
 */
export type LabelChangeRecord = {
  type: "label";
  exampleIndex: number;
  entityIndex: number;
  entityStart: number; // Character position for reliable lookup
  oldLabel: string;
  newLabel: string;
  timestamp: number;
};

/**
 * Represents adding a new entity
 */
export type EntityAddRecord = {
  type: "add";
  exampleIndex: number;
  entity: EntityAnnotation;
  entityIndex: number; // Index where entity was inserted
  timestamp: number;
};

/**
 * Represents removing entities (possibly multiple when merging)
 */
export type EntityRemoveRecord = {
  type: "remove";
  exampleIndex: number;
  removedEntities: { entity: EntityAnnotation; originalIndex: number }[];
  timestamp: number;
};

/**
 * Represents replacing entities with a new one (for extend/merge operations)
 */
export type EntityReplaceRecord = {
  type: "replace";
  exampleIndex: number;
  removedEntities: { entity: EntityAnnotation; originalIndex: number }[];
  newEntity: EntityAnnotation;
  newEntityIndex: number;
  timestamp: number;
};

/**
 * Union type for all change records
 */
export type EntityChangeRecord =
  | LabelChangeRecord
  | EntityAddRecord
  | EntityRemoveRecord
  | EntityReplaceRecord;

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

  // Refs for synchronous access to stacks (avoids nested setState issues)
  const undoStackRef = useRef<EntityChangeRecord[]>([]);
  const redoStackRef = useRef<EntityChangeRecord[]>([]);
  undoStackRef.current = undoStack;
  redoStackRef.current = redoStack;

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
      // Capture change info for undo stack (set inside callback, used outside)
      let changeRecord: LabelChangeRecord | null = null;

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

        // Record the change for undo (captured, not called inside)
        changeRecord = {
          type: "label",
          exampleIndex,
          entityIndex,
          entityStart: entity[0], // Store character position for reliable lookup
          oldLabel,
          newLabel,
          timestamp: Date.now(),
        };

        return newData;
      });

      // Update stacks outside of setWorkingData to avoid nested setState
      if (changeRecord) {
        const newUndoStack = [...undoStackRef.current, changeRecord];
        undoStackRef.current = newUndoStack;
        redoStackRef.current = [];
        setUndoStack(newUndoStack);
        setRedoStack([]);
        setModifiedIndices((indices) => new Set([...indices, exampleIndex]));
      }
    },
    []
  );

  /**
   * Add a new entity annotation
   */
  const addEntity = useCallback(
    (exampleIndex: number, start: number, end: number, label: string) => {
      let changeRecord: EntityAddRecord | null = null;

      setWorkingData((prev) => {
        const newData = [...prev];
        const example = { ...newData[exampleIndex] };
        const entities = [...example.entities];

        const newEntity: EntityAnnotation = [start, end, label];

        // Insert entity maintaining sorted order by start position
        let insertIndex = entities.findIndex((e) => e[0] > start);
        if (insertIndex === -1) {
          insertIndex = entities.length;
        }
        entities.splice(insertIndex, 0, newEntity);

        example.entities = entities;
        newData[exampleIndex] = example;

        changeRecord = {
          type: "add",
          exampleIndex,
          entity: newEntity,
          entityIndex: insertIndex,
          timestamp: Date.now(),
        };

        return newData;
      });

      // Update stacks outside of setWorkingData to avoid nested setState
      if (changeRecord) {
        const newUndoStack = [...undoStackRef.current, changeRecord];
        undoStackRef.current = newUndoStack;
        redoStackRef.current = [];
        setUndoStack(newUndoStack);
        setRedoStack([]);
        setModifiedIndices((indices) => new Set([...indices, exampleIndex]));
      }
    },
    []
  );

  /**
   * Replace multiple entities with a single new entity (for extend/merge operations)
   * This handles: extending an existing entity, merging multiple entities, or both
   */
  const replaceEntities = useCallback(
    (
      exampleIndex: number,
      entityIndicesToRemove: number[],
      newStart: number,
      newEnd: number,
      newLabel: string
    ) => {
      let changeRecord: EntityReplaceRecord | null = null;

      setWorkingData((prev) => {
        const newData = [...prev];
        const example = { ...newData[exampleIndex] };
        const entities = [...example.entities];

        // Collect entities to remove (in reverse order for safe splicing)
        const sortedIndicesToRemove = [...entityIndicesToRemove].sort((a, b) => b - a);
        const removedEntities: { entity: EntityAnnotation; originalIndex: number }[] = [];

        for (const idx of sortedIndicesToRemove) {
          removedEntities.unshift({ entity: entities[idx], originalIndex: idx });
          entities.splice(idx, 1);
        }

        // Create and insert the new entity
        const newEntity: EntityAnnotation = [newStart, newEnd, newLabel];
        let insertIndex = entities.findIndex((e) => e[0] > newStart);
        if (insertIndex === -1) {
          insertIndex = entities.length;
        }
        entities.splice(insertIndex, 0, newEntity);

        example.entities = entities;
        newData[exampleIndex] = example;

        changeRecord = {
          type: "replace",
          exampleIndex,
          removedEntities,
          newEntity,
          newEntityIndex: insertIndex,
          timestamp: Date.now(),
        };

        return newData;
      });

      // Update stacks outside of setWorkingData to avoid nested setState
      if (changeRecord) {
        const newUndoStack = [...undoStackRef.current, changeRecord];
        undoStackRef.current = newUndoStack;
        redoStackRef.current = [];
        setUndoStack(newUndoStack);
        setRedoStack([]);
        setModifiedIndices((indices) => new Set([...indices, exampleIndex]));
      }
    },
    []
  );

  /**
   * Remove an entity (for unlabeling)
   */
  const removeEntity = useCallback((exampleIndex: number, entityIndex: number) => {
    let changeRecord: EntityRemoveRecord | null = null;

    setWorkingData((prev) => {
      const newData = [...prev];
      const example = { ...newData[exampleIndex] };
      const entities = [...example.entities];

      const removedEntity = entities[entityIndex];
      entities.splice(entityIndex, 1);

      example.entities = entities;
      newData[exampleIndex] = example;

      changeRecord = {
        type: "remove",
        exampleIndex,
        removedEntities: [{ entity: removedEntity, originalIndex: entityIndex }],
        timestamp: Date.now(),
      };

      return newData;
    });

    // Update stacks outside of setWorkingData to avoid nested setState
    if (changeRecord) {
      const newUndoStack = [...undoStackRef.current, changeRecord];
      undoStackRef.current = newUndoStack;
      redoStackRef.current = [];
      setUndoStack(newUndoStack);
      setRedoStack([]);
      setModifiedIndices((indices) => new Set([...indices, exampleIndex]));
    }
  }, []);

  /**
   * Undo the last change
   */
  const undo = useCallback(() => {
    const stack = undoStackRef.current;
    if (stack.length === 0) {
      return;
    }

    const lastChange = stack[stack.length - 1];
    const newStack = stack.slice(0, -1);

    // Apply the reverse change based on type
    setWorkingData((prev) => {
      const newData = [...prev];
      const example = { ...newData[lastChange.exampleIndex] };
      const entities = [...example.entities];

      switch (lastChange.type) {
        case "label": {
          // Find the entity by its character start position (reliable across operations)
          const idx = entities.findIndex((e) => e[0] === lastChange.entityStart);
          if (idx !== -1) {
            const entity = entities[idx];
            entities[idx] = [entity[0], entity[1], lastChange.oldLabel];
          }
          break;
        }
        case "add": {
          // Remove the added entity based on its character position
          const addedEntityStart = lastChange.entity[0];
          const removeIndex = entities.findIndex((e) => e[0] === addedEntityStart);
          if (removeIndex !== -1) {
            entities.splice(removeIndex, 1);
          }
          break;
        }
        case "remove": {
          // Re-add the removed entities based on their character position (not stored index)
          // This is necessary because indices shift when multiple entities are removed
          for (const { entity } of lastChange.removedEntities) {
            let insertIndex = entities.findIndex((e) => e[0] > entity[0]);
            if (insertIndex === -1) {
              insertIndex = entities.length;
            }
            entities.splice(insertIndex, 0, entity);
          }
          break;
        }
        case "replace": {
          // Remove the new entity based on its character position
          const newEntityStart = lastChange.newEntity[0];
          const removeIndex = entities.findIndex((e) => e[0] === newEntityStart);
          if (removeIndex !== -1) {
            entities.splice(removeIndex, 1);
          }
          // Restore the old entities based on their character positions
          for (const { entity } of lastChange.removedEntities) {
            let insertIndex = entities.findIndex((e) => e[0] > entity[0]);
            if (insertIndex === -1) {
              insertIndex = entities.length;
            }
            entities.splice(insertIndex, 0, entity);
          }
          break;
        }
      }

      example.entities = entities;
      newData[lastChange.exampleIndex] = example;
      return newData;
    });

    // Update stacks - update refs immediately to prevent race conditions
    // (refs are normally updated on render, but a fast second click could read stale values)
    const newRedoStack = [...redoStackRef.current, lastChange];
    undoStackRef.current = newStack;
    redoStackRef.current = newRedoStack;
    setUndoStack(newStack);
    setRedoStack(newRedoStack);

    // Recalculate modified indices
    const stillModified = new Set(newStack.map((change) => change.exampleIndex));
    setModifiedIndices(stillModified);
  }, []);

  /**
   * Redo the last undone change
   */
  const redo = useCallback(() => {
    const stack = redoStackRef.current;
    if (stack.length === 0) {
      return;
    }

    const lastUndo = stack[stack.length - 1];
    const newStack = stack.slice(0, -1);

    // Reapply the change based on type
    setWorkingData((prev) => {
      const newData = [...prev];
      const example = { ...newData[lastUndo.exampleIndex] };
      const entities = [...example.entities];

      switch (lastUndo.type) {
        case "label": {
          // Find the entity by its character start position
          const idx = entities.findIndex((e) => e[0] === lastUndo.entityStart);
          if (idx !== -1) {
            const entity = entities[idx];
            entities[idx] = [entity[0], entity[1], lastUndo.newLabel];
          }
          break;
        }
        case "add": {
          // Re-add the entity based on its character position
          const entityStart = lastUndo.entity[0];
          let insertIndex = entities.findIndex((e) => e[0] > entityStart);
          if (insertIndex === -1) {
            insertIndex = entities.length;
          }
          entities.splice(insertIndex, 0, lastUndo.entity);
          break;
        }
        case "remove": {
          // Remove the entities again based on their character positions
          for (const { entity } of lastUndo.removedEntities) {
            const removeIndex = entities.findIndex((e) => e[0] === entity[0]);
            if (removeIndex !== -1) {
              entities.splice(removeIndex, 1);
            }
          }
          break;
        }
        case "replace": {
          // Remove restored entities based on their character positions
          for (const { entity } of lastUndo.removedEntities) {
            const removeIndex = entities.findIndex((e) => e[0] === entity[0]);
            if (removeIndex !== -1) {
              entities.splice(removeIndex, 1);
            }
          }
          // Add the new entity back based on its character position
          let insertIndex = entities.findIndex((e) => e[0] > lastUndo.newEntity[0]);
          if (insertIndex === -1) {
            insertIndex = entities.length;
          }
          entities.splice(insertIndex, 0, lastUndo.newEntity);
          break;
        }
      }

      example.entities = entities;
      newData[lastUndo.exampleIndex] = example;
      return newData;
    });

    // Update stacks - update refs immediately to prevent race conditions
    const newUndoStack = [...undoStackRef.current, lastUndo];
    redoStackRef.current = newStack;
    undoStackRef.current = newUndoStack;
    setRedoStack(newStack);
    setUndoStack(newUndoStack);

    // Update modified indices
    setModifiedIndices((indices) => new Set([...indices, lastUndo.exampleIndex]));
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
    addEntity,
    removeEntity,
    replaceEntities,
    undo,
    redo,
    getChangesToSave,
    resetToInitial,
    isModified,
  };
}
