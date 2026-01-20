import { useState, useEffect, useMemo } from "react";
import type { TrainingExample as TrainingExampleType } from "./types/training";
import { TrainingExample } from "./components/TrainingExample";
import { EntityLegend } from "./components/EntityLegend";
import { isPdgaEntityType } from "./utils/colors";

function App() {
  const [data, setData] = useState<TrainingExampleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLabels, setSelectedLabels] = useState<Set<string>>(new Set());
  const [searchText, setSearchText] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 20;

  // Load training data
  useEffect(() => {
    fetch("/training_data.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load training data");
        return res.json();
      })
      .then((jsonData: TrainingExampleType[]) => {
        setData(jsonData);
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
  }, []);

  // Get all unique labels from data
  const allLabels = useMemo(() => {
    const labels = new Set<string>();
    data.forEach((example) => {
      example.entities.forEach(([, , label]) => labels.add(label));
    });
    return Array.from(labels);
  }, [data]);

  // Filter examples based on selected labels and search text
  const filteredData = useMemo(() => {
    return data.filter((example) => {
      // Check if any entity matches selected labels
      const hasSelectedLabel = example.entities.some(([, , label]) => selectedLabels.has(label));

      // Check if text matches search
      const matchesSearch =
        searchText === "" || example.text.toLowerCase().includes(searchText.toLowerCase());

      return hasSelectedLabel && matchesSearch;
    });
  }, [data, selectedLabels, searchText]);

  // Paginate filtered data
  const paginatedData = useMemo(() => {
    const start = page * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, page]);

  const totalPages = Math.ceil(filteredData.length / pageSize);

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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-600">Loading training data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-red-50 text-red-600 p-4 rounded-lg border border-red-200">
          <h2 className="font-semibold">Error loading data</h2>
          <p className="text-sm mt-1">{error}</p>
          <p className="text-xs mt-2 text-red-500">
            Make sure training_data.json is in the public folder
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Training Data Visualizer</h1>
              <p className="text-sm text-gray-500">
                {filteredData.length} of {data.length} examples
              </p>
            </div>

            {/* Search */}
            <div className="flex items-center gap-4">
              <input
                type="text"
                placeholder="Search text..."
                value={searchText}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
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

        {/* Examples */}
        {filteredData.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No examples match the current filters
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {paginatedData.map((example, index) => (
                <TrainingExample
                  key={`${page}-${index}`}
                  example={example}
                  index={page * pageSize + index}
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
      </main>
    </div>
  );
}

export default App;
