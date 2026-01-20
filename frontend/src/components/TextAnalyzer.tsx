import { useState } from "react";
import type { TrainingExample } from "../types/training";
import { EntityHighlighter } from "./EntityHighlighter";
import { analyzeText } from "../services/api";

export function TextAnalyzer() {
  const [inputText, setInputText] = useState("");
  const [result, setResult] = useState<TrainingExample | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!inputText.trim()) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await analyzeText(inputText);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleClear = () => {
    setInputText("");
    setResult(null);
    setError(null);
  };

  return (
    <div className="space-y-6">
      {/* Input section */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
        <label htmlFor="analyze-input" className="block text-sm font-medium text-gray-700 mb-2">
          Enter text to analyze
        </label>
        <textarea
          id="analyze-input"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter Finnish disc golf text to analyze for entities..."
          className="w-full h-40 p-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
        />
        <div className="mt-3 flex items-center justify-between">
          <p className="text-xs text-gray-500">Press Ctrl+Enter (or Cmd+Enter) to analyze</p>
          <div className="flex gap-2">
            <button
              onClick={handleClear}
              disabled={!inputText && !result}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Clear
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || !inputText.trim()}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Analyzing..." : "Analyze"}
            </button>
          </div>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-200">
          <p className="font-medium">Error</p>
          <p className="text-sm mt-1">{error}</p>
        </div>
      )}

      {/* Results section */}
      {result && (
        <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-700">Analysis Results</h3>
            <span className="text-xs text-gray-500">
              {result.entities.length} {result.entities.length === 1 ? "entity" : "entities"} found
            </span>
          </div>

          {result.entities.length === 0 ? (
            <p className="text-gray-500 text-sm">No entities detected in the text.</p>
          ) : (
            <div className="p-4 bg-gray-50 rounded-lg">
              <EntityHighlighter text={result.text} entities={result.entities} />
            </div>
          )}

          {/* Entity list */}
          {result.entities.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                Detected Entities
              </h4>
              <div className="flex flex-wrap gap-2">
                {result.entities.map(([start, end, label], index) => (
                  <span
                    key={`${start}-${end}-${index}`}
                    className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded"
                  >
                    <span className="font-medium">{label}:</span>
                    <span className="ml-1">{result.text.slice(start, end)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
