import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { parseFlowerStatistics } from "@/lib/flower-statistics";

type PhraseEntry = { lang: string; text: string };

const phraseEntries = JSON.parse(
  readFileSync(
    resolve(process.cwd(), "scene-source/love-words-flower/src/utils/languageData.json"),
    "utf8",
  ),
) as PhraseEntry[];

function normalizeExpression(text: string) {
  return text.normalize("NFC").toLowerCase().trim().replace(/\s+/g, " ");
}

describe("Love Words Flower statistics", () => {
  it("counts the complete source dataset without inventing word-level entries", () => {
    expect(phraseEntries).toHaveLength(117);
    expect(new Set(phraseEntries.map(({ text }) => normalizeExpression(text))).size).toBe(117);
    expect(new Set(phraseEntries.map(({ lang }) => lang)).size).toBe(117);
    expect(phraseEntries.every(({ lang, text }) => lang.length > 0 && text.length > 0)).toBe(true);
  });

  it("accepts actual source and render counts while keeping their meanings separate", () => {
    expect(parseFlowerStatistics({
      sourceEntryCount: 117,
      uniqueExpressionCount: 117,
      sourceLanguageLabelCount: 117,
      renderedEntryCount: 117,
      renderedLanguageLabelCount: 117,
      renderedSentenceCount: 22_669,
    })).toEqual({
      sourceEntryCount: 117,
      uniqueExpressionCount: 117,
      sourceLanguageLabelCount: 117,
      renderedEntryCount: 117,
      renderedLanguageLabelCount: 117,
      renderedSentenceCount: 22_669,
    });
  });

  it("rejects impossible or incomplete render statistics", () => {
    expect(parseFlowerStatistics({
      sourceEntryCount: 117,
      uniqueExpressionCount: 118,
      sourceLanguageLabelCount: 117,
      renderedEntryCount: 117,
      renderedLanguageLabelCount: 117,
      renderedSentenceCount: 22_669,
    })).toBeNull();
    expect(parseFlowerStatistics({ sourceEntryCount: 117 })).toBeNull();
  });
});