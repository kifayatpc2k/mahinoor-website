import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { X } from "lucide-react";

import { TIDEGLASS_PIN, TIDEGLASS_SESSION_KEY } from "@/config/tideglassAccess";

type TideglassPinGateProps = {
  onSuccess: () => void;
  onClose?: () => void;
  standalone?: boolean;
};

type Feedback = "idle" | "error" | "success";

const PIN_LENGTH = 4;
const SUCCESS_ANIMATION_FALLBACK_MS = 1000;

export function TideglassPinGate({ onSuccess, onClose, standalone = false }: TideglassPinGateProps) {
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [feedback, setFeedback] = useState<Feedback>("idle");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const continuedRef = useRef(false);
  const successTimerRef = useRef<number | null>(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    inputRefs.current[0]?.focus();

    return () => {
      if (successTimerRef.current !== null) {
        window.clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
      const previousFocus = previousFocusRef.current;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  function applyPastedDigits(raw: string) {
    const pasted = raw.replace(/[^0-9]/g, "").slice(0, PIN_LENGTH);
    const next = ["", "", "", ""];
    for (let index = 0; index < pasted.length; index += 1) {
      const digit = pasted[index];
      if (digit !== undefined) next[index] = digit;
    }
    setDigits(next);
    setFeedback("idle");
    inputRefs.current[Math.min(pasted.length, PIN_LENGTH - 1)]?.focus();
  }

  function handleChange(index: number, raw: string) {
    const value = raw.replace(/[^0-9]/g, "");
    if (value.length > 1) {
      applyPastedDigits(value);
      return;
    }

    const next = [...digits];
    next[index] = value;
    setDigits(next);
    setFeedback("idle");
    if (value && index < PIN_LENGTH - 1) inputRefs.current[index + 1]?.focus();
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text");
    if (!/[0-9]/.test(pasted)) return;
    event.preventDefault();
    applyPastedDigits(pasted);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && onClose) {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key === "Tab") {
      const controls = panelRef.current?.querySelectorAll<HTMLElement>(
        'input:not([disabled]), button:not([disabled])',
      );
      const first = controls?.item(0);
      const last = controls?.item((controls.length ?? 0) - 1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    const activeIndex = inputRefs.current.findIndex((input) => input === document.activeElement);
    if (event.key === "Backspace" && activeIndex > 0 && digits[activeIndex] === "") {
      event.preventDefault();
      const previousIndex = activeIndex - 1;
      const next = [...digits];
      next[previousIndex] = "";
      setDigits(next);
      setFeedback("idle");
      inputRefs.current[previousIndex]?.focus();
    } else if (event.key === "ArrowLeft" && activeIndex > 0) {
      event.preventDefault();
      inputRefs.current[activeIndex - 1]?.focus();
    } else if (event.key === "ArrowRight" && activeIndex >= 0 && activeIndex < PIN_LENGTH - 1) {
      event.preventDefault();
      inputRefs.current[activeIndex + 1]?.focus();
    }
  }

  function completeSuccess() {
    if (continuedRef.current) return;
    continuedRef.current = true;
    if (successTimerRef.current !== null) {
      window.clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    onSuccess();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (digits.join("") !== TIDEGLASS_PIN) {
      setFeedback("error");
      return;
    }

    try {
      window.sessionStorage.setItem(TIDEGLASS_SESSION_KEY, "true");
    } catch {
      // The current page still unlocks if the browser blocks session storage.
    }
    setFeedback("success");
    successTimerRef.current = window.setTimeout(completeSuccess, SUCCESS_ANIMATION_FALLBACK_MS);
  }

  function handleSuccessAnimationEnd(event: React.AnimationEvent<HTMLDivElement>) {
    if (
      event.target !== event.currentTarget ||
      event.animationName !== "tideglass-pin-success" ||
      feedback !== "success" ||
      continuedRef.current
    ) {
      return;
    }
    completeSuccess();
  }

  return (
    <div className={`tideglass-pin-overlay${standalone ? " tideglass-pin-overlay--standalone" : ""}`}>
      <div
        aria-describedby="tideglass-pin-description"
        aria-labelledby="tideglass-pin-title"
        aria-modal="true"
        className="tideglass-pin-card"
        data-success={feedback === "success"}
        onAnimationEnd={handleSuccessAnimationEnd}
        onKeyDown={handleKeyDown}
        ref={panelRef}
        role="dialog"
        data-testid="tideglass-pin-card"
      >
        {onClose && (
          <button
            aria-label="Close PIN entry"
            className="tideglass-pin-close"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={17} />
          </button>
        )}
        <span aria-hidden="true" className="tideglass-pin-ornament">✦</span>
        <p className="tideglass-pin-kicker">A note, sealed with a little love</p>
        <h2 id="tideglass-pin-title">A little secret, just for you...</h2>
        <p id="tideglass-pin-description" className="tideglass-pin-description">
          Somewhere beyond the music, there&apos;s one last little world waiting.
        </p>

        <form className="tideglass-pin-form" onSubmit={handleSubmit}>
          <div className="tideglass-pin-inputs" role="group" aria-label="Enter the four-digit PIN">
            {digits.map((digit, index) => (
              <input
                aria-label={`PIN digit ${index + 1} of ${PIN_LENGTH}`}
                autoComplete={index === 0 ? "one-time-code" : "off"}
                autoFocus={index === 0}
                className="tideglass-pin-input"
                disabled={feedback === "success"}
                inputMode="numeric"
                key={index}
                maxLength={PIN_LENGTH}
                onChange={(event) => handleChange(index, event.currentTarget.value)}
                onPaste={handlePaste}
                pattern="[0-9]*"
                ref={(element) => {
                  inputRefs.current[index] = element;
                }}
                type="password"
                value={digit}
              />
            ))}
          </div>

          <p
            aria-live="polite"
            className="tideglass-pin-feedback"
            data-state={feedback}
            role="status"
          >
            {feedback === "error"
              ? "Not quite... try our little number again. ♡"
              : feedback === "success"
                ? "You found the secret. Come along... ♡"
                : " "}
          </p>
          <button
            className="tideglass-pin-submit"
            disabled={digits.join("").length !== PIN_LENGTH || feedback === "success"}
            type="submit"
          >
            Reveal the little secret <span aria-hidden="true">→</span>
          </button>
        </form>
        <span aria-hidden="true" className="tideglass-pin-footer">with all my love ♡</span>
      </div>
    </div>
  );
}