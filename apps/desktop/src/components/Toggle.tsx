interface ToggleProps {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}

export function Toggle({ checked, label, onChange }: ToggleProps) {
  return (
    <button
      aria-checked={checked}
      aria-label={label}
      className={checked ? 'toggle on' : 'toggle'}
      role="switch"
      type="button"
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}
