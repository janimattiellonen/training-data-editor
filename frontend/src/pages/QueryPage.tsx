import { TextAnalyzer } from "../components/TextAnalyzer";

export function QueryPage() {
  return (
    <>
      <div className="mb-6">
        <p className="text-sm text-gray-500">
          Analyze Finnish disc golf text using the trained NER model to extract entities.
        </p>
      </div>

      <TextAnalyzer />
    </>
  );
}
