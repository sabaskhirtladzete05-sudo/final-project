export function BrandMark({ compact = false }) {
  return (
    <span className="brand">
      <svg
        width="30"
        height="24"
        viewBox="0 0 30 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="0" y="6" width="4" height="12" rx="1" fill="#F26430" />
        <rect x="5" y="3" width="3" height="18" rx="1" fill="#F26430" />
        <path
          d="M8 12H11.5L13.5 7L16.5 17L18.5 12H22"
          stroke="#F26430"
          strokeWidth="2.4"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <rect x="22" y="3" width="3" height="18" rx="1" fill="#F26430" />
        <rect x="26" y="6" width="4" height="12" rx="1" fill="#F26430" />
      </svg>
      {!compact && (
        <span className="brand-wordmark">
          <span className="brand-name">FitPulse</span>
          <span className="brand-sub">Adaptive AI</span>
        </span>
      )}
    </span>
  );
}

export function TbcLogoLink() {
  return (
    <a
      href="https://www.tbcacademy.ge/"
      target="_blank"
      rel="noreferrer"
      className="tbc-link"
      aria-label="TBC Education"
    >
      <svg
        width="26"
        height="20"
        viewBox="0 0 26 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="1" y="2" width="24" height="16" rx="2" stroke="#00AEEF" strokeWidth="2" />
        <path d="M7 6.5H19M13 6.5V14.5" stroke="#00AEEF" strokeWidth="2.2" strokeLinecap="square" />
      </svg>
      <span
        style={{
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: '#e4e4e7',
        }}
      >
        TBC Education
      </span>
    </a>
  );
}
