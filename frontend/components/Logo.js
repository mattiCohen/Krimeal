export function Emblem({ width = 130, light = false }) {
  const height = Math.round((width * 118) / 150);
  return (
    <svg width={width} height={height} viewBox="0 0 150 118" aria-hidden="true">
      <path
        d="M75 30 C66 23 61 18 65 12 C68 8 73 9 75 13 C77 9 82 8 85 12 C89 18 84 23 75 30 Z"
        fill="#9EC1DA"
      />
      <path d="M20 92 A55 55 0 0 1 130 92 Z" fill={light ? '#9AAFC0' : '#7D93A8'} />
      <path
        d="M38 80 A40 40 0 0 1 66 46"
        fill="none"
        stroke={light ? '#DCE5EC' : '#C9D7E2'}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <rect x="6" y="94" width="138" height="9" rx="4.5" fill={light ? '#F3F1EC' : '#4A5F73'} />
      <rect x="40" y="108" width="70" height="4" rx="2" fill={light ? '#9AAFC0' : '#B7C8D6'} />
    </svg>
  );
}

export function Wordmark({ className = '', as: Tag = 'span' }) {
  return (
    <Tag className={`wordmark ${className}`}>
      <span className="sr-only">KRIMEAL</span>
      <span className="wm-kri" aria-hidden="true">KRI</span>
      <span className="wm-m" aria-hidden="true">M</span>
      <span className="wm-eal" aria-hidden="true">EAL</span>
    </Tag>
  );
}
