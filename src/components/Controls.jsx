import React from 'react';

const iconChars = {
  play: '▶',
  stop: '■',
  record: '●',
  mix: '☷',
  save: '↓',
  share: '↗',
  help: '?',
  close: '×',
  reset: '↺',
  clear: '✕',
  volume: '♪',
  moon: '☾',
  import: '↑',
  settings: '⚙',
};
export function Icon({ name }) {
  const shapes = {
    play: <path d="M7 4l13 8L7 20z" fill="currentColor" />,
    stop: <rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" />,
    record: <circle cx="12" cy="12" r="6.5" fill="currentColor" />,
    mix: (
      <>
        <path d="M5 3v18M12 3v18M19 3v18" />
        <rect x="2.5" y="7" width="5" height="4" rx="1" fill="currentColor" />
        <rect x="9.5" y="14" width="5" height="4" rx="1" fill="currentColor" />
        <rect x="16.5" y="5" width="5" height="4" rx="1" fill="currentColor" />
      </>
    ),
    save: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4" />
      </>
    ),
    share: (
      <>
        <path d="M12 15V3m-5 5 5-5 5 5M5 13v8h14v-8" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    moon: <path d="M20 15.4A9 9 0 0 1 8.6 4 9 9 0 1 0 20 15.4Z" fill="currentColor" />,
    reset: (
      <>
        <path d="M5 7a8 8 0 1 1-1 9M5 3v5h5" />
      </>
    ),
    trash: (
      <>
        <path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 3v7m4-7v7" />
      </>
    ),
    clear: (
      <>
        <path d="M15.5 3 9 10m3.3-2.8 4.5 4.2-5.8 7.1c-1.6 1.8-4.9 1.9-7.5.3 2-1.5 3-3.1 3.2-5.3l4.6-5.2m-5.4 7.1 5 4M19 3v5m-2.5-2.5h5" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9a2.5 2.5 0 1 1 3.8 2.1c-1.3.8-1.3 1.5-1.3 2.4m0 3h.01" />
      </>
    ),
  };
  return shapes[name] ? (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shapes[name]}
    </svg>
  ) : (
    <span aria-hidden="true">{iconChars[name] || '•'}</span>
  );
}
export function Range({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  onChange,
  format = (v) => Math.round(v * 100) + '%',
  small = false,
}) {
  return (
    <label className={'range-control ' + (small ? 'small' : '')}>
      <span>{label}</span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        style={{ '--progress': (100 * (value - min)) / (max - min) + '%' }}
      />
      <output>{format(value)}</output>
    </label>
  );
}
export function WaveIcon({ wave }) {
  return (
    <svg
      viewBox="0 0 42 21"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d={
          {
            sine: 'M1 10Q6 -4 11 10T21 10T31 10T41 10',
            triangle: 'M1 10L11 2L21 18L31 2L41 10',
            sawtooth: 'M1 18L14 2V18L27 2V18L40 2V18',
            square: 'M1 17V3H11V17H21V3H31V17H41',
          }[wave]
        }
      />
    </svg>
  );
}
export function Btn({ children, icon, primary = false, className = '', ...rest }) {
  return (
    <button className={'btn ' + (primary ? 'primary ' : '') + className} {...rest}>
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </button>
  );
}
