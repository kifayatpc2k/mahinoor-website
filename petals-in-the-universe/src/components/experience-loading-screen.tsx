type ExperienceLoadingScreenProps = {
  theme: "mahinoor" | "tideglass";
  visible: boolean;
};

const LOADING_COPY = {
  mahinoor: "Gathering a few little melodies...",
  tideglass: "Preparing your little ocean...",
} as const;

export function ExperienceLoadingScreen({ theme, visible }: ExperienceLoadingScreenProps) {
  return (
    <div
      aria-hidden={!visible}
      className={`experience-loader experience-loader--${theme}`}
      data-testid={`${theme}-loading-screen`}
      data-visible={visible}
      inert={!visible}
      role="status"
    >
      <div className="experience-loader__atmosphere" aria-hidden="true">
        <span className="experience-loader__petal experience-loader__petal--one" />
        <span className="experience-loader__petal experience-loader__petal--two" />
        <span className="experience-loader__petal experience-loader__petal--three" />
        <span className="experience-loader__petal experience-loader__petal--four" />
        <span className="experience-loader__spark experience-loader__spark--one" />
        <span className="experience-loader__spark experience-loader__spark--two" />
        <span className="experience-loader__music-note">♪</span>
      </div>
      <div className="experience-loader__copy">
        <span className="experience-loader__mark" aria-hidden="true">✦</span>
        <p>{LOADING_COPY[theme]}</p>
        <span className="experience-loader__rule" aria-hidden="true" />
      </div>
    </div>
  );
}