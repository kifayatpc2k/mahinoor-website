type SecretInvitationProps = {
  onOpen: () => void;
  onDismiss: () => void;
};

export function SecretInvitation({ onOpen, onDismiss }: SecretInvitationProps) {
  return (
    <aside aria-live="polite" className="mahinoor-secret-note" data-testid="secret-invitation">
      <button
        aria-label="Dismiss the little secret invitation"
        className="mahinoor-secret-note__dismiss"
        onClick={onDismiss}
        type="button"
      >
        ×
      </button>
      <p className="mahinoor-secret-note__message">
        <span aria-hidden="true">🦋</span> Psst... one last little secret awaits you.
      </p>
      <button className="mahinoor-secret-note__open" onClick={onOpen} type="button">
        Open the little secret <span aria-hidden="true">→</span>
      </button>
    </aside>
  );
}