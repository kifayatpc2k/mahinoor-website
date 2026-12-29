export interface LyricCue {
  startTime: number | null;
  endTime: number | null;
  text: string;
  emphasis: string;
  transition: "soft" | "rise";
}

export const LYRIC_CUES: LyricCue[] = [
  { startTime: 4, endTime: 7.6, text: "aafaton mein,\nraahaton sa..", emphasis: "raahaton sa", transition: "rise" },
  { startTime: 10, endTime: 12.5, text: "ye Mahinoor sa jahan mera.", emphasis: "Mahinoor", transition: "soft" },
  { startTime: 14.2, endTime: 17.9, text: "inn yaadon ki baarishon mein,", emphasis: "baarishon", transition: "rise" },
  { startTime: 20.5, endTime: 23.2, text: "hai gum kahan.. kahaan ye dil mera.", emphasis: "kahaan", transition: "soft" },
  { startTime: 24.5, endTime: 28.1, text: "in raaton ki mehfilon mein,", emphasis: "mehfilon", transition: "rise" },
  { startTime: 30.8, endTime: 33.4, text: "musafiron sa haal-e-dil mera.", emphasis: "haal-e-dil", transition: "soft" },
  { startTime: 44.8, endTime: 47.9, text: "bekhabar kyun,\nwo silsile the ...", emphasis: "silsile", transition: "rise" },
  { startTime: 50.5, endTime: 53, text: "kya mai hi tha jo kho gaya yahan.", emphasis: "kho gaya", transition: "soft" },
  { startTime: 54.5, endTime: 58, text: "keh do na, unn khwaabon mein .", emphasis: "khwaabon", transition: "rise" },
  { startTime: 60.6, endTime: 64, text: "ky aintezaar hi raha mera...mera..", emphasis: "aintezaar", transition: "soft" },
  // The word model heard a repeated refrain here; the supplied lyric is kept verbatim.
  { startTime: 71.3, endTime: 73.6, text: "haal e dil ye keh raha mera,", emphasis: "haal e dil", transition: "rise" },
  { startTime: 81.3, endTime: 84, text: "kya intezaar hi raha mera.", emphasis: "intezaar", transition: "soft" },
];

export function activeLyricAt(time: number, cues: LyricCue[]): number | undefined {
  let latestStartedIndex: number | undefined;
  for (let index = 0; index < cues.length; index += 1) {
    const cue = cues[index];
    if (cue?.startTime === null || cue?.startTime === undefined) continue;
    if (time < cue.startTime) break;
    latestStartedIndex = index;
    if (cue.endTime !== null && time <= cue.endTime) return index;
  }
  return latestStartedIndex;
}