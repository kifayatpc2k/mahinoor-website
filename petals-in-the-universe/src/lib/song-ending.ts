export function createAudioEndedHandler(onEnded: () => void) {
  let hasHandledEnded = false;

  return (audio: Pick<HTMLMediaElement, "ended">) => {
    if (!audio.ended || hasHandledEnded) return;
    hasHandledEnded = true;
    onEnded();
  };
}