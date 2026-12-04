export default function BrandMark({ size = 26 }) {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <rect x="2" y="2" width="20" height="20" rx="5" fill="#111C33" />
        <rect x="6.5" y="7" width="6.5" height="4.5" rx="1.25" fill="#84CC16" />
        <rect x="6.5" y="13" width="11" height="4" rx="1.25" fill="#FAF8F5" />
      </svg>
    </span>
  );
}
