import { useState, useEffect } from 'react';

const FALLBACK_SVG =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
      <rect width="600" height="600" fill="#efefea"/>
      <g fill="none" stroke="#a1a1aa" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" transform="translate(220 220)">
        <rect x="0" y="16" width="160" height="128" rx="14"/>
        <circle cx="50" cy="60" r="14"/>
        <path d="M16 128l44-42 32 30 28-24 24 36"/>
      </g>
      <text x="300" y="405" font-family="sans-serif" font-size="22" font-weight="600" fill="#71717a" text-anchor="middle">KarsaMart</text>
    </svg>`
  );

export default function SafeImage({ src, alt = '', className = '', style, loading = 'lazy' }) {
  const [currentSrc, setCurrentSrc] = useState(src || FALLBACK_SVG);

  useEffect(() => {
    setCurrentSrc(src || FALLBACK_SVG);
  }, [src]);

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      style={style}
      loading={loading}
      onError={() => {
        if (currentSrc !== FALLBACK_SVG) {
          setCurrentSrc(FALLBACK_SVG);
        }
      }}
    />
  );
}
