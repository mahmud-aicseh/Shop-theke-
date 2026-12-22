import {useState} from 'react';
import {IllustrationId} from '../types';

interface ProductVisualProps {
  name: string;
  image?: string;
  illustrationId?: IllustrationId;
  className?: string;
  aspectClass?: string;
}

function StudioIllustration({id}: {id: IllustrationId}) {
  switch (id) {
    case 'desk-lamp':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="lampGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EAE6D8" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#F2F2F0" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="#F2F2F0" />
          {/* Pedestal shadow */}
          <ellipse cx="145" cy="242" rx="58" ry="8" fill="#E1DFDA" />
          {/* Warm beam */}
          <polygon points="222,126 300,242 185,242" fill="url(#lampGlow)" />
          {/* Oak base */}
          <rect
            x="104"
            y="224"
            width="82"
            height="18"
            rx="4"
            fill="#C7B293"
            stroke="#141413"
            strokeWidth="1.5"
          />
          {/* Vertical stem */}
          <line
            x1="136"
            y1="224"
            x2="136"
            y2="92"
            stroke="#141413"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Hinge joint */}
          <circle
            cx="136"
            cy="92"
            r="6"
            fill="#F2F2F0"
            stroke="#141413"
            strokeWidth="1.75"
          />
          {/* Cantilever arm */}
          <line
            x1="112"
            y1="86"
            x2="252"
            y2="112"
            stroke="#141413"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Counterweight */}
          <rect
            x="102"
            y="78"
            width="18"
            height="14"
            rx="2"
            fill="#2E2F30"
          />
          {/* Lamp shade */}
          <path
            d="M226 110 L282 118 L292 132 L216 124 Z"
            fill="#D8D8D4"
            stroke="#141413"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <line
            x1="224"
            y1="126"
            x2="284"
            y2="132"
            stroke="#B48C48"
            strokeWidth="2"
          />
        </svg>
      );

    case 'studio-keyboard':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
        >
          <rect width="400" height="300" fill="#F2F2F0" />
          {/* Desk shadow */}
          <rect x="66" y="196" width="276" height="16" rx="4" fill="#E1DFDA" />
          {/* Aluminum chassis */}
          <rect
            x="60"
            y="102"
            width="280"
            height="98"
            rx="8"
            fill="#D9D9D5"
            stroke="#141413"
            strokeWidth="1.75"
          />
          <rect
            x="68"
            y="110"
            width="264"
            height="82"
            rx="4"
            fill="#2B2C2E"
          />
          {/* Keycap rows */}
          {[0, 1, 2, 3].map((row) =>
            Array.from({length: 13}).map((_, col) => {
              const x = 74 + col * 19.5;
              const y = 115 + row * 16.5;
              const isAccent = row === 0 && col === 0;
              return (
                <rect
                  key={`${row}-${col}`}
                  x={x}
                  y={y}
                  width="16"
                  height="13"
                  rx="2"
                  fill={isAccent ? '#2C4A3E' : '#EAE7E0'}
                />
              );
            }),
          )}
          {/* Bottom row & spacebar */}
          <rect x="74" y="181" width="22" height="11" rx="2" fill="#D4D1C9" />
          <rect x="100" y="181" width="22" height="11" rx="2" fill="#D4D1C9" />
          <rect x="126" y="181" width="112" height="11" rx="2" fill="#EAE7E0" />
          <rect x="242" y="181" width="22" height="11" rx="2" fill="#D4D1C9" />
          <rect x="268" y="181" width="20" height="11" rx="2" fill="#D4D1C9" />
          <rect x="292" y="181" width="34" height="11" rx="2" fill="#D4D1C9" />
          {/* Rotary encoder knob */}
          <circle cx="322" cy="122" r="7" fill="#C4C5C2" stroke="#141413" strokeWidth="1" />
        </svg>
      );

    case 'parfum-flacon':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
        >
          <rect width="400" height="300" fill="#F2F2F0" />
          {/* Stone plinth */}
          <rect x="115" y="226" width="170" height="22" fill="#E3E0D8" />
          <line x1="115" y1="226" x2="285" y2="226" stroke="#D1CEC5" strokeWidth="1" />
          {/* Flacon body */}
          <rect
            x="152"
            y="108"
            width="96"
            height="118"
            rx="4"
            fill="#E7E6E0"
            stroke="#141413"
            strokeWidth="1.5"
          />
          {/* Inner liquid tint */}
          <rect
            x="159"
            y="124"
            width="82"
            height="92"
            rx="2"
            fill="#D8D2C2"
          />
          {/* Minimalist label */}
          <rect
            x="166"
            y="138"
            width="68"
            height="64"
            fill="#FAFAFA"
            stroke="#DCDAD3"
            strokeWidth="1"
          />
          <line x1="178" y1="154" x2="222" y2="154" stroke="#141413" strokeWidth="1.5" />
          <line x1="184" y1="166" x2="216" y2="166" stroke="#7A7974" strokeWidth="1" />
          <line x1="188" y1="186" x2="212" y2="186" stroke="#7A7974" strokeWidth="1" />
          {/* Neck */}
          <rect x="188" y="96" width="24" height="12" fill="#C7C7C2" stroke="#141413" strokeWidth="1.25" />
          {/* Cap */}
          <rect
            x="176"
            y="62"
            width="48"
            height="34"
            rx="2"
            fill="#222220"
          />
        </svg>
      );

    case 'cotton-overshirt':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
        >
          <rect width="400" height="300" fill="#F2F2F0" />
          {/* Soft drop shadow */}
          <path
            d="M142 62 L175 54 L225 54 L258 62 L308 102 L292 146 L264 128 L264 242 L136 242 L136 128 L108 146 L92 102 Z"
            fill="#E0DFDA"
            transform="translate(5, 6)"
          />
          {/* Overshirt silhouette */}
          <path
            d="M142 62 L175 54 L225 54 L258 62 L308 102 L292 146 L264 128 L264 242 L136 242 L136 128 L108 146 L92 102 Z"
            fill="#2C4A3E"
            stroke="#141413"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Collar */}
          <path
            d="M175 54 L200 78 L225 54"
            fill="none"
            stroke="#141413"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Placket */}
          <line x1="200" y1="78" x2="200" y2="242" stroke="#1B3027" strokeWidth="1.5" />
          {/* Corozo buttons */}
          {[96, 128, 160, 192, 224].map((y) => (
            <circle key={y} cx="200" cy={y} r="2.6" fill="#C9BFA9" />
          ))}
          {/* Chest pockets */}
          <rect
            x="150"
            y="112"
            width="34"
            height="42"
            rx="1"
            fill="none"
            stroke="#1B3027"
            strokeWidth="1.5"
          />
          <rect
            x="216"
            y="112"
            width="34"
            height="42"
            rx="1"
            fill="none"
            stroke="#1B3027"
            strokeWidth="1.5"
          />
        </svg>
      );

    case 'brass-pen':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
        >
          <rect width="400" height="300" fill="#F2F2F0" />
          {/* Pen rest */}
          <rect x="70" y="192" width="260" height="10" rx="2" fill="#E1DFDA" />
          <g transform="rotate(-14 200 150)">
            {/* Barrel */}
            <rect
              x="92"
              y="140"
              width="148"
              height="18"
              rx="2"
              fill="#C7A96B"
              stroke="#141413"
              strokeWidth="1.5"
            />
            <line x1="92" y1="146" x2="240" y2="146" stroke="#DFC793" strokeWidth="1.5" />
            {/* Grip section */}
            <rect
              x="240"
              y="142"
              width="28"
              height="14"
              fill="#2B2B29"
              stroke="#141413"
              strokeWidth="1.25"
            />
            {/* Nib */}
            <polygon
              points="268,144 304,149 268,154"
              fill="#D4D6D8"
              stroke="#141413"
              strokeWidth="1.25"
            />
            <line x1="278" y1="149" x2="302" y2="149" stroke="#141413" strokeWidth="1" />
            <circle cx="278" cy="149" r="1.5" fill="#141413" />
            {/* Cap resting beside */}
            <rect
              x="110"
              y="178"
              width="98"
              height="20"
              rx="2"
              fill="#B89B5E"
              stroke="#141413"
              strokeWidth="1.5"
            />
            {/* Clip */}
            <rect x="122" y="174" width="56" height="4" rx="1" fill="#141413" />
          </g>
        </svg>
      );
  }
}

export function ProductVisual({
  name,
  image,
  illustrationId,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: ProductVisualProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#F2F2F0] ${aspectClass} ${className}`}
    >
      {image && !failed ? (
        <img
          src={image}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
        />
      ) : illustrationId ? (
        <div className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.02]">
          <StudioIllustration id={illustrationId} />
        </div>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#F2F2F0] p-6 text-center">
          <div className="mb-2 h-8 w-8 border border-[#141413]/20" />
          <span className="text-xs font-medium tracking-wide text-[#575753]">
            {name}
          </span>
        </div>
      )}
    </div>
  );
}
