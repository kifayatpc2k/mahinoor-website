export type FlowerStatistics = {
  sourceEntryCount: number;
  uniqueExpressionCount: number;
  sourceLanguageLabelCount: number;
  renderedEntryCount: number;
  renderedLanguageLabelCount: number;
  renderedSentenceCount: number;
};

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

export function parseFlowerStatistics(value: unknown): FlowerStatistics | null {
  if (typeof value !== "object" || value === null) return null;

  const record = value as Record<string, unknown>;
  const sourceEntryCount = record["sourceEntryCount"];
  const uniqueExpressionCount = record["uniqueExpressionCount"];
  const sourceLanguageLabelCount = record["sourceLanguageLabelCount"];
  const renderedEntryCount = record["renderedEntryCount"];
  const renderedLanguageLabelCount = record["renderedLanguageLabelCount"];
  const renderedSentenceCount = record["renderedSentenceCount"];

  if (
    !isPositiveInteger(sourceEntryCount) ||
    !isPositiveInteger(uniqueExpressionCount) ||
    !isPositiveInteger(sourceLanguageLabelCount) ||
    !isPositiveInteger(renderedEntryCount) ||
    !isPositiveInteger(renderedLanguageLabelCount) ||
    !isPositiveInteger(renderedSentenceCount)
  ) {
    return null;
  }

  if (
    uniqueExpressionCount > sourceEntryCount ||
    sourceLanguageLabelCount > sourceEntryCount ||
    renderedEntryCount > sourceEntryCount ||
    renderedLanguageLabelCount > sourceLanguageLabelCount ||
    renderedSentenceCount < renderedEntryCount
  ) {
    return null;
  }

  return {
    sourceEntryCount,
    uniqueExpressionCount,
    sourceLanguageLabelCount,
    renderedEntryCount,
    renderedLanguageLabelCount,
    renderedSentenceCount,
  };
}