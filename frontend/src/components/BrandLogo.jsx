// BARBEL logo mark: transparent PNG (cut from images/logo.png) with a soft glow from CSS.
export default function BrandLogo({ size = 36, className = '' }) {
  return <img className={`brand-logo ${className}`.trim()} src="/images/logo-mark.png" alt="" aria-hidden="true"
    width={size} height={size} decoding="async" draggable="false" />;
}
