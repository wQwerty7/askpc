export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg aria-hidden="true" height={size} viewBox="0 0 48 48" width={size}>
      <rect fill="#131316" height="46" rx="12" stroke="#2c2c31" width="46" x="1" y="1" />
      <path
        d="M16 10h11l6 6v15"
        fill="none"
        stroke="#f5f5f4"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.6"
      />
      <path d="M27 10v6h6" fill="none" stroke="#f5f5f4" strokeLinejoin="round" strokeWidth="2.6" />
      <path d="M19.5 21h7M19.5 26h5" stroke="#8b8b93" strokeLinecap="round" strokeWidth="2.4" />
      <circle cx="29" cy="31" fill="#131316" r="7.5" stroke="#f4f4f5" strokeWidth="2.8" />
      <path d="m34.5 36.5 4.5 4.5" stroke="#f4f4f5" strokeLinecap="round" strokeWidth="3" />
      <path d="M25.8 31h6.4" stroke="#f5f5f4" strokeLinecap="round" strokeWidth="2.2" />
    </svg>
  );
}
