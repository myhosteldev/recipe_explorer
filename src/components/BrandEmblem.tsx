interface BrandEmblemProps {
  className?: string;
  variant?: 'color' | 'brass' | 'subtle';
  title?: string;
}

/**
 * Custom vector emblem depicting a hammered South Indian brass cooking vessel (uruli / handi),
 * fresh curry leaf sprig, and dried Guntur red chili.
 */
export function BrandEmblem({
  className = 'w-10 h-10',
  variant = 'color',
  title = 'Recipe Explorer brass vessel and spice emblem',
}: BrandEmblemProps) {
  const isSubtle = variant === 'subtle';
  const vesselFill =
    variant === 'subtle' ? 'currentColor' : variant === 'brass' ? '#D4A44A' : '#C89232';
  const vesselRim =
    variant === 'subtle' ? 'currentColor' : variant === 'brass' ? '#F5D084' : '#E7B95D';
  const vesselShade =
    variant === 'subtle' ? 'currentColor' : variant === 'brass' ? '#9C6D1E' : '#966316';
  const leafColor = variant === 'subtle' ? 'currentColor' : '#1E6B43';
  const chiliColor = variant === 'subtle' ? 'currentColor' : '#A92F14';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Subtle circular crest ring */}
      <circle
        cx="32"
        cy="32"
        r="29"
        stroke={vesselShade}
        strokeOpacity={isSubtle ? 0.35 : 0.28}
        strokeWidth="1.25"
        strokeDasharray="3 2.5"
      />

      {/* Curry leaf sprig tucked behind vessel rim (left) */}
      <path
        d="M19 30C15 24 14 17 18 11"
        stroke={leafColor}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity={isSubtle ? 0.65 : 1}
      />
      <path
        d="M17 24C12.5 23.5 10 20 11 16.5C14.5 17 16.8 20.2 17 24Z"
        fill={leafColor}
        fillOpacity={isSubtle ? 0.5 : 0.92}
      />
      <path
        d="M16 17.5C11.5 16.8 9.8 13.5 11.2 10.5C14.3 11.4 16 14.3 16 17.5Z"
        fill={leafColor}
        fillOpacity={isSubtle ? 0.45 : 0.85}
      />
      <path
        d="M17.8 20.2C21.8 18.2 23.4 14.8 21.5 11.8C18.5 13 17.2 16.3 17.8 20.2Z"
        fill={leafColor}
        fillOpacity={isSubtle ? 0.55 : 0.95}
      />

      {/* Guntur red chili tucked on right */}
      <path
        d="M44.5 20.5C47 16.5 50.5 15.5 52.5 17.5C50.5 21 48 25.2 43 29.5C40.5 31.6 38 31.2 38.2 28.6C38.5 26 42 24.2 44.5 20.5Z"
        fill={chiliColor}
        fillOpacity={isSubtle ? 0.6 : 0.95}
      />
      <path
        d="M51 16.8C52.5 14.6 54.4 14 55.6 14.6"
        stroke={leafColor}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity={isSubtle ? 0.65 : 1}
      />

      {/* Steam wisps */}
      <path
        d="M27.5 19.5C26.5 17 28.5 15.2 27.5 12.8"
        stroke={vesselShade}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity={isSubtle ? 0.45 : 0.65}
      />
      <path
        d="M34 18.5C33 15.8 35.2 14 34 11.5"
        stroke={chiliColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity={isSubtle ? 0.45 : 0.72}
      />

      {/* Side handles on brass uruli */}
      <path
        d="M15.5 34.5C11.5 34.5 10 38.5 13.5 40.5"
        stroke={vesselShade}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity={isSubtle ? 0.65 : 1}
      />
      <path
        d="M48.5 34.5C52.5 34.5 54 38.5 50.5 40.5"
        stroke={vesselShade}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity={isSubtle ? 0.65 : 1}
      />

      {/* Hammered brass cooking vessel body */}
      <path
        d="M14.5 32.5H49.5L47.5 41.8C46.3 47.4 40.2 51.5 32 51.5C23.8 51.5 17.7 47.4 16.5 41.8L14.5 32.5Z"
        fill={vesselFill}
        fillOpacity={isSubtle ? 0.35 : 0.96}
        stroke={vesselShade}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Vessel rim highlight */}
      <rect
        x="12.5"
        y="29.5"
        width="39"
        height="4.2"
        rx="2.1"
        fill={vesselRim}
        fillOpacity={isSubtle ? 0.55 : 1}
        stroke={vesselShade}
        strokeWidth="1.4"
      />

      {/* Hammered brass base ring & highlights */}
      <path
        d="M23 51.5H41"
        stroke={vesselShade}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M21 38.5C21.8 42.5 24.5 45.2 28.5 46.2"
        stroke="#FFFFFF"
        strokeOpacity={isSubtle ? 0.25 : 0.45}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
