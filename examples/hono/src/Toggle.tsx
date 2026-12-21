import { useState } from 'hono/jsx/dom';

export type ToggleProps = {
  label: string;
  defaultOn?: boolean;
  accent?: string;
  onToggle?: (on: boolean) => void;
};

/** A switch written with hono/jsx (hooks work the same as in React). */
export function Toggle({ label, defaultOn = false, accent = '#e36002', onToggle }: ToggleProps) {
  const [on, setOn] = useState(defaultOn);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on ? 'true' : 'false'}
      onClick={() => {
        setOn(!on);
        onToggle?.(!on);
      }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        padding: '6px 12px 6px 6px',
        border: '1px solid #e3e6ea',
        borderRadius: '999px',
        background: '#fff',
        font: '600 14px system-ui',
        cursor: 'pointer',
      }}
    >
      <span
        style={{
          width: '36px',
          height: '20px',
          borderRadius: '999px',
          background: on ? accent : '#d0d4da',
          position: 'relative',
          transition: 'background .15s',
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: '2px',
            left: on ? '18px' : '2px',
            width: '16px',
            height: '16px',
            borderRadius: '50%',
            background: '#fff',
            transition: 'left .15s',
          }}
        />
      </span>
      {label}
    </button>
  );
}
