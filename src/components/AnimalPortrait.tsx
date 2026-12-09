import { useState } from 'react';
import type { AnimalSpecies } from '../types/shelter';

interface AnimalPortraitProps {
  name: string;
  species: AnimalSpecies;
  photoUrl?: string;
  illustrationKey?: string;
  className?: string;
  aspectClass?: string;
}

const PALETTES: Record<string, { bg: string; accent: string; secondary: string; ink: string }> = {
  husky: { bg: '#E6ECEA', accent: '#4B636E', secondary: '#CBD5D8', ink: '#1E2A2F' },
  'tuxedo-cat': { bg: '#ECEAE6', accent: '#27272A', secondary: '#D4D4D8', ink: '#18181B' },
  labrador: { bg: '#EFE9E1', accent: '#6B442A', secondary: '#C8A68A', ink: '#3B2314' },
  bird: { bg: '#E4F0EA', accent: '#1B5E3F', secondary: '#D96B27', ink: '#133C29' },
  cow: { bg: '#F0ECE3', accent: '#8C6239', secondary: '#D7C4A8', ink: '#422B17' },
  shiba: { bg: '#F2ECE4', accent: '#C47135', secondary: '#E8CFAF', ink: '#4B2810' },
  dachshund: { bg: '#EFE7E3', accent: '#7C3A21', secondary: '#C9977D', ink: '#3D1B0F' },
  horse: { bg: '#ECEAE3', accent: '#8A4F2B', secondary: '#D5B28C', ink: '#3F2211' },
  Dog: { bg: '#E8EFEA', accent: '#2D6A4F', secondary: '#B7D4C5', ink: '#1B4332' },
  Cat: { bg: '#F1EBE5', accent: '#C66B32', secondary: '#E7C8B3', ink: '#4D2610' },
  Rabbit: { bg: '#EFECE7', accent: '#8C6E54', secondary: '#D9CBBF', ink: '#3E2E22' },
  Bird: { bg: '#E4F0EA', accent: '#1B5E3F', secondary: '#D96B27', ink: '#133C29' },
  Cow: { bg: '#EFECE5', accent: '#6E5540', secondary: '#D5C7B6', ink: '#35261A' },
  Horse: { bg: '#EEEAE4', accent: '#7D4F32', secondary: '#D2B59D', ink: '#3B2314' },
  Other: { bg: '#E9ECEB', accent: '#3F5E52', secondary: '#C2D1CA', ink: '#1E3029' },
};

function SpeciesSilhouette({ species, color, secondary }: { species: AnimalSpecies; color: string; secondary: string }) {
  switch (species) {
    case 'Cat':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <circle cx="80" cy="66" r="34" fill={secondary} opacity="0.55" />
          <path d="M54 50 L48 24 L70 40 Z" fill={color} />
          <path d="M106 50 L112 24 L90 40 Z" fill={color} />
          <ellipse cx="80" cy="64" rx="28" ry="25" fill={color} />
          <ellipse cx="80" cy="72" rx="14" ry="12" fill="#FFFFFF" opacity="0.9" />
          <circle cx="69" cy="60" r="3.2" fill="#FFFFFF" />
          <circle cx="91" cy="60" r="3.2" fill="#FFFFFF" />
          <path d="M76 69 L84 69 L80 74 Z" fill="#D96B27" />
          <path d="M46 66 L64 68 M46 73 L64 73 M114 66 L96 68 M114 73 L96 73" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
    case 'Bird':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <circle cx="80" cy="62" r="36" fill={secondary} opacity="0.22" />
          <path d="M58 84 C58 50, 74 34, 92 38 C104 40, 108 54, 102 68 C97 82, 82 92, 62 94 Z" fill={color} />
          <path d="M102 46 L116 52 L103 58 Z" fill={secondary} />
          <path d="M64 68 C74 62, 86 64, 92 74 C82 82, 68 84, 58 84 Z" fill="#2D8A61" />
          <circle cx="91" cy="48" r="3.5" fill="#FFFFFF" />
          <circle cx="92" cy="48" r="1.8" fill="#111827" />
          <line x1="48" y1="95" x2="112" y2="95" stroke={color} strokeWidth="3.5" strokeLinecap="round" opacity="0.45" />
        </svg>
      );
    case 'Cow':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <circle cx="80" cy="64" r="36" fill={secondary} opacity="0.55" />
          <path d="M50 42 C40 38, 40 28, 48 26" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M110 42 C120 38, 120 28, 112 26" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
          <ellipse cx="47" cy="52" rx="12" ry="6" fill={color} transform="rotate(-18 47 52)" />
          <ellipse cx="113" cy="52" rx="12" ry="6" fill={color} transform="rotate(18 113 52)" />
          <rect x="54" y="38" width="52" height="50" rx="22" fill={color} />
          <ellipse cx="80" cy="76" rx="22" ry="15" fill="#F6E9DC" />
          <circle cx="69" cy="56" r="3.2" fill="#FFFFFF" />
          <circle cx="91" cy="56" r="3.2" fill="#FFFFFF" />
          <circle cx="72" cy="75" r="2.8" fill={color} opacity="0.7" />
          <circle cx="88" cy="75" r="2.8" fill={color} opacity="0.7" />
        </svg>
      );
    case 'Horse':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <circle cx="80" cy="64" r="36" fill={secondary} opacity="0.5" />
          <path d="M62 96 L64 46 L58 30 L72 38 L86 30 L88 46 L106 68 C108 74, 102 82, 94 82 L84 78 L86 96 Z" fill={color} />
          <path d="M62 46 C52 54, 52 72, 60 88" stroke={secondary} strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="83" cy="52" r="3.2" fill="#FFFFFF" />
          <circle cx="97" cy="72" r="2.2" fill="#FFFFFF" opacity="0.75" />
        </svg>
      );
    case 'Rabbit':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <circle cx="80" cy="68" r="34" fill={secondary} opacity="0.55" />
          <ellipse cx="56" cy="56" rx="9" ry="26" fill={color} transform="rotate(14 56 56)" />
          <ellipse cx="104" cy="56" rx="9" ry="26" fill={color} transform="rotate(-14 104 56)" />
          <circle cx="80" cy="66" r="24" fill={color} />
          <circle cx="71" cy="62" r="3" fill="#FFFFFF" />
          <circle cx="89" cy="62" r="3" fill="#FFFFFF" />
          <ellipse cx="80" cy="71" rx="5" ry="3.5" fill="#F5D0C5" />
        </svg>
      );
    default:
      // Dog / Other
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <circle cx="80" cy="64" r="35" fill={secondary} opacity="0.55" />
          <ellipse cx="51" cy="58" rx="11" ry="22" fill={color} transform="rotate(14 51 58)" />
          <ellipse cx="109" cy="58" rx="11" ry="22" fill={color} transform="rotate(-14 109 58)" />
          <rect x="54" y="38" width="52" height="50" rx="24" fill={color} />
          <ellipse cx="80" cy="72" rx="16" ry="13" fill="#FFFFFF" opacity="0.92" />
          <circle cx="69" cy="57" r="3.3" fill="#FFFFFF" />
          <circle cx="91" cy="57" r="3.3" fill="#FFFFFF" />
          <ellipse cx="80" cy="68" rx="6" ry="4.5" fill="#1F2937" />
          <path d="M74 75 Q80 80 86 75" stroke="#1F2937" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
  }
}

export function AnimalPortrait({
  name,
  species,
  photoUrl,
  illustrationKey,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: AnimalPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = PALETTES[illustrationKey || species] || PALETTES.Dog;

  if (photoUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-neutral-100 dark:bg-neutral-800 ${aspectClass} ${className}`}>
        <img
          src={photoUrl}
          alt={`${name} — ${species}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center ${aspectClass} ${className}`}
      style={{ backgroundColor: palette.bg }}
      aria-label={`${name} (${species}) portrait`}
    >
      <div className="w-3/4 max-w-[170px] h-3/4 flex items-center justify-center">
        <SpeciesSilhouette species={species} color={palette.accent} secondary={palette.secondary} />
      </div>
      <span
        className="absolute bottom-2.5 right-3 text-[11px] font-medium tracking-tight opacity-70"
        style={{ color: palette.ink }}
      >
        {species}
      </span>
    </div>
  );
}
