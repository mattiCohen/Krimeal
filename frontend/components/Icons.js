// אייקונים עדינים בגווני אפור-תכלת: קו כהה רך ומילוי תכלת בהיר
const base = (size) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  className: 'icon',
});
const FILL = 'var(--icon-fill)';

export const CartIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M3.5 5h2l1.6 9.2a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.2L20 8.2H6.4" fill={FILL} />
    <circle cx="9.5" cy="19" r="1.3" />
    <circle cx="16.5" cy="19" r="1.3" />
    <path d="M10 11.2h6" opacity=".55" />
  </svg>
);

export const BellIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.3 1.5H5.2z" fill={FILL} />
    <path d="M10.2 20a2 2 0 0 0 3.6 0" />
    <path d="M12 3.6v1.3" />
  </svg>
);

export const HeartIcon = ({ size = 22, filled = false }) => (
  <svg {...base(size)}>
    <path
      d="M12 19.8s-7-4.4-8.6-8.6C2.2 8 4.1 4.8 7.3 4.8c2 0 3.4 1.1 4.7 2.8 1.3-1.7 2.7-2.8 4.7-2.8 3.2 0 5.1 3.2 3.9 6.4-1.6 4.2-8.6 8.6-8.6 8.6z"
      fill={filled ? 'currentColor' : FILL}
    />
  </svg>
);

export const ChefIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M7 14.5c-2.2-.3-3.7-2-3.7-4.1A4.2 4.2 0 0 1 8 6.3a4.6 4.6 0 0 1 8 0 4.2 4.2 0 0 1 4.7 4.1c0 2.1-1.5 3.8-3.7 4.1V19H7z" fill={FILL} />
    <path d="M7 16.5h10" />
  </svg>
);

export const PrintIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M7 8V4h10v4" />
    <rect x="3.5" y="8" width="17" height="8" rx="2" fill={FILL} />
    <path d="M7 13h10v7H7z" fill="var(--white)" />
    <path d="M9.5 16h5" opacity=".55" />
  </svg>
);

export const ShareIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M4.5 19.5l1.2-3.6A7.7 7.7 0 1 1 8.5 18.6z" fill={FILL} />
    <path d="M9.2 9.6c.2 2.4 2.6 4.8 5 5l1.2-1.2-1.8-1-.9.8c-.8-.3-1.6-1.1-1.9-1.9l.8-.9-1-1.8z" strokeWidth="1.3" />
  </svg>
);

export const LinkIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />
  </svg>
);

export const ClockIcon = ({ size = 18 }) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="8.3" fill={FILL} />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

export const CheckIcon = ({ size = 18 }) => (
  <svg {...base(size)}>
    <path d="M5 12.5l4.2 4.2L19 7" strokeWidth="2" />
  </svg>
);

export const ChatIcon = ({ size = 18 }) => (
  <svg {...base(size)}>
    <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z" fill={FILL} />
  </svg>
);

export const SmileIcon = ({ size = 20 }) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="8.3" fill={FILL} />
    <path d="M8.6 13.6a4 4 0 0 0 6.8 0" />
    <path d="M9.3 9.6h.01M14.7 9.6h.01" strokeWidth="2.4" />
  </svg>
);

export const SpeakerIcon = ({ size = 20 }) => (
  <svg {...base(size)}>
    <path d="M4.5 9.5h3l4.5-3.8v12.6l-4.5-3.8h-3z" fill={FILL} />
    <path d="M15.5 9a4 4 0 0 1 0 6" />
    <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
  </svg>
);

// אייקונים נקיים בקו דק בלבד, לסרגל המתכון
const line = (size) => ({ ...base(size), strokeWidth: 1.6 });

export const BagIcon = ({ size = 22 }) => (
  <svg {...line(size)}>
    <circle cx="9" cy="20" r="1.2" />
    <circle cx="17.5" cy="20" r="1.2" />
    <path d="M2.5 3.5h2.3l2.4 11.2a1.8 1.8 0 0 0 1.8 1.4h8.4a1.8 1.8 0 0 0 1.7-1.3l1.7-6.8H6" />
  </svg>
);

export const WhatsAppIcon = ({ size = 22 }) => (
  <svg {...line(size)}>
    <path d="M3.5 20.5l1.3-4.3A8.4 8.4 0 1 1 8 19.3z" />
    <path d="M9.2 8.7c0 3.1 3 6.1 6.1 6.1l1.1-1.4-1.9-1-1 .7a4.3 4.3 0 0 1-2.6-2.6l.7-1-1-1.9z" strokeWidth="1.3" />
  </svg>
);

export const ChainIcon = ({ size = 22 }) => (
  <svg {...line(size)}>
    <path d="M10 13.5a4.5 4.5 0 0 0 6.4.2l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4L11.4 5.9" />
    <path d="M14 10.5a4.5 4.5 0 0 0-6.4-.2l-2.8 2.8a4.5 4.5 0 0 0 6.4 6.4l1.4-1.4" />
  </svg>
);

export const PrinterIcon = ({ size = 22 }) => (
  <svg {...line(size)}>
    <path d="M6.5 9V3.5h11V9" />
    <path d="M6.5 17.5H5A2.5 2.5 0 0 1 2.5 15v-3.5A2.5 2.5 0 0 1 5 9h14a2.5 2.5 0 0 1 2.5 2.5V15a2.5 2.5 0 0 1-2.5 2.5h-1.5" />
    <path d="M6.5 14h11v6.5h-11z" />
  </svg>
);
