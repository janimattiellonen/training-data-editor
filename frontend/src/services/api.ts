import type { TrainingExample, EntityAnnotation } from "../types/training";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

/**
 * Represents a change to a single training example's entities
 */
export type ExampleChange = {
  exampleIndex: number;
  entities: EntityAnnotation[];
};

/**
 * Request body for saving training data changes
 */
export type SaveChangesRequest = {
  changes: ExampleChange[];
};

/**
 * Response from the save changes endpoint
 */
export type SaveChangesResponse = {
  success: boolean;
  updatedCount: number;
  message?: string;
};

/**
 * API error with additional context
 */
export class ApiError extends Error {
  status: number;
  statusText: string;

  constructor(message: string, status: number, statusText: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.statusText = statusText;
  }
}

/**
 * Helper function to handle fetch responses
 */
async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new ApiError(errorText, response.status, response.statusText);
  }
  return response.json();
}

/**
 * Fetch training data from the API
 */
export async function fetchTrainingData(): Promise<TrainingExample[]> {
  const response = await fetch(`${API_URL}/training-data`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  return handleResponse<TrainingExample[]>(response);
}

/**
 * Save changes to training data
 */
export async function saveTrainingDataChanges(
  changes: ExampleChange[]
): Promise<SaveChangesResponse> {
  const response = await fetch(`${API_URL}/training-data`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ changes } satisfies SaveChangesRequest),
  });

  return handleResponse<SaveChangesResponse>(response);
}

/**
 * Fetch training data from local public folder (fallback for development)
 */
export async function fetchTrainingDataLocal(): Promise<TrainingExample[]> {
  const response = await fetch("/training_data.json");

  if (!response.ok) {
    throw new ApiError("Failed to load training data", response.status, response.statusText);
  }

  return response.json();
}

/**
 * Analyze text using the trained NER model
 */
export async function analyzeText(text: string): Promise<TrainingExample> {
  const response = await fetch(`${API_URL}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });

  return handleResponse<TrainingExample>(response);
}
