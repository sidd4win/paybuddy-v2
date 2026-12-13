export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <div className="logo">
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="pbg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop stopColor="#f3e6c0" />
            <stop offset="1" stopColor="#b89b5e" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="12" fill="url(#pbg)" />
        <path
          d="M13 29V11h8.2c3.6 0 5.8 2 5.8 5.2s-2.2 5.3-5.8 5.3H17"
          stroke="#1a1405"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27.5" cy="27.5" r="3" fill="#1a1405" />
      </svg>
      <span>PayBuddy</span>
      <small>v2</small>
    </div>
  );
}
