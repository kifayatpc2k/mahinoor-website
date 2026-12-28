import { describe, expect, it } from "vitest";

import { activeLyricAt, LYRIC_CUES } from "../lib/lyrics";

describe("MAHINOOR lyric cues", () => {
  it("preserves every supplied lyric exactly and in order", () => {
    expect(LYRIC_CUES.map((cue) => cue.text)).toEqual([
      "aafaton mein,\nraahaton sa..",
      "ye Mahinoor sa jahan mera.",
      "inn yaadon ki baarishon mein,",
      "hai gum kahan.. kahaan ye dil mera.",
      "in raaton ki mehfilon mein,",
      "musafiron sa haal-e-dil mera.",
      "bekhabar kyun,\nwo silsile the ...",
      "kya mai hi tha jo kho gaya yahan.",
      "keh do na, unn khwaabon mein .",
      "ky aintezaar hi raha mera...mera..",
      "haal e dil ye keh raha mera,",
      "kya intezaar hi raha mera.",
    ]);
  });

  it("selects lines from the recording clock, including after a seek", () => {
    expect(activeLyricAt(0, LYRIC_CUES)).toBeUndefined();
    expect(activeLyricAt(4, LYRIC_CUES)).toBe(0);
    expect(activeLyricAt(14.2, LYRIC_CUES)).toBe(2);
    expect(activeLyricAt(22, LYRIC_CUES)).toBe(3);
    expect(activeLyricAt(40, LYRIC_CUES)).toBe(5);
    expect(activeLyricAt(82, LYRIC_CUES)).toBe(11);
    expect(activeLyricAt(85.728, LYRIC_CUES)).toBe(11);
  });
});