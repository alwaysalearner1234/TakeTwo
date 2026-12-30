import { ArrowLeftRight } from 'lucide-react';

interface CafeStageProps {
  counterpartName: string;
  isSwitched: boolean;
  reduceMotion: boolean;
  onToggleSide: () => void;
  canSwitch: boolean;
}

/**
 * Interactive warm late-night café stage rendered as crisp inline SVG.
 * Shows two facing wooden chairs across a café table under a tungsten pendant lamp.
 * Smoothly shifts viewpoint when switching between Your Chair and the counterpart's chair.
 */
export function CafeStage({
  counterpartName,
  isSwitched,
  reduceMotion,
  onToggleSide,
  canSwitch,
}: CafeStageProps) {
  const transitionClass = reduceMotion
    ? ''
    : 'transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]';

  return (
    <div className="relative overflow-hidden rounded-xl bg-[#1A1714] border border-[#F2ECE1]/10">
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <svg
          viewBox="0 0 640 400"
          className="h-full w-full block"
          role="img"
          aria-label={`Late-night café table with two facing chairs: your chair and ${counterpartName}'s chair. Currently seated in ${isSwitched ? `${counterpartName}'s` : 'your'} chair.`}
        >
          <defs>
            {/* Warm ambient room wall gradient */}
            <linearGradient id="cafeWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1D1915" />
              <stop offset="62%" stopColor="#26201A" />
              <stop offset="100%" stopColor="#15120F" />
            </linearGradient>

            {/* Night window sky gradient */}
            <linearGradient id="nightWindow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#151B24" />
              <stop offset="55%" stopColor="#1E2630" />
              <stop offset="100%" stopColor="#2A2420" />
            </linearGradient>

            {/* Pendant tungsten cone glow */}
            <radialGradient id="lampGlow" cx="50%" cy="18%" r="58%">
              <stop offset="0%" stopColor="#E6B26B" stopOpacity="0.34" />
              <stop offset="45%" stopColor="#D99B52" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#D99B52" stopOpacity="0" />
            </radialGradient>

            {/* Warm pool on tabletop */}
            <radialGradient id="tablePool" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#E6B26B" stopOpacity="0.30" />
              <stop offset="70%" stopColor="#C98A42" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#1E1915" stopOpacity="0" />
            </radialGradient>

            {/* Wood table surface */}
            <linearGradient id="woodTop" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4A382B" />
              <stop offset="50%" stopColor="#3B2C22" />
              <stop offset="100%" stopColor="#2B2019" />
            </linearGradient>

            {/* Chair silhouette wood */}
            <linearGradient id="chairWood" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3E3026" />
              <stop offset="100%" stopColor="#211A15" />
            </linearGradient>

            <clipPath id="windowClip">
              <rect x="66" y="42" width="190" height="178" rx="4" />
            </clipPath>
            <clipPath id="windowClipRight">
              <rect x="384" y="42" width="190" height="178" rx="4" />
            </clipPath>
          </defs>

          {/* Background Wall */}
          <rect x="0" y="0" width="640" height="400" fill="url(#cafeWall)" />

          {/* Subtle wainscoting rail */}
          <rect x="0" y="238" width="640" height="2" fill="#322A23" />
          <rect x="0" y="240" width="640" height="160" fill="#181512" />

          {/* Panning inner scene group for smooth chair viewpoint shift */}
          <g
            className={transitionClass}
            style={{
              transformOrigin: '320px 260px',
              transform: isSwitched
                ? 'scale(1.04) translateX(-12px) scaleX(-1)'
                : 'scale(1) translateX(0px) scaleX(1)',
            }}
          >
            {/* Left Window */}
            <rect x="62" y="38" width="198" height="186" rx="5" fill="#120F0D" />
            <rect x="66" y="42" width="190" height="178" rx="4" fill="url(#nightWindow)" />
            <g clipPath="url(#windowClip)">
              {/* Distant warm streetlamp bokeh */}
              <circle cx="118" cy="158" r="18" fill="#D99B52" opacity="0.14" />
              <circle cx="118" cy="158" r="4" fill="#F0C689" opacity="0.5" />
              <circle cx="204" cy="172" r="12" fill="#D99B52" opacity="0.10" />
              <circle cx="204" cy="172" r="2.5" fill="#E8BA7D" opacity="0.4" />
              {/* Soft rain streaks */}
              {!reduceMotion && (
                <>
                  <line x1="92" y1="60" x2="88" y2="96" stroke="#C8D6E5" strokeWidth="1" className="animate-rain" />
                  <line x1="158" y1="78" x2="154" y2="112" stroke="#C8D6E5" strokeWidth="1" className="animate-rain" style={{ animationDelay: '1.2s' }} />
                  <line x1="220" y1="54" x2="216" y2="86" stroke="#C8D6E5" strokeWidth="1" className="animate-rain" style={{ animationDelay: '2.5s' }} />
                </>
              )}
              {/* Window panes */}
              <line x1="161" y1="42" x2="161" y2="220" stroke="#161310" strokeWidth="4" />
              <line x1="66" y1="138" x2="256" y2="138" stroke="#161310" strokeWidth="4" />
            </g>

            {/* Right Window */}
            <rect x="380" y="38" width="198" height="186" rx="5" fill="#120F0D" />
            <rect x="384" y="42" width="190" height="178" rx="4" fill="url(#nightWindow)" />
            <g clipPath="url(#windowClipRight)">
              <circle cx="448" cy="164" r="16" fill="#D99B52" opacity="0.12" />
              <circle cx="448" cy="164" r="3" fill="#F0C689" opacity="0.45" />
              <circle cx="526" cy="148" r="20" fill="#D99B52" opacity="0.09" />
              <circle cx="526" cy="148" r="3.5" fill="#E8BA7D" opacity="0.38" />
              {!reduceMotion && (
                <>
                  <line x1="420" y1="68" x2="416" y2="104" stroke="#C8D6E5" strokeWidth="1" className="animate-rain" style={{ animationDelay: '0.8s' }} />
                  <line x1="504" y1="52" x2="500" y2="88" stroke="#C8D6E5" strokeWidth="1" className="animate-rain" style={{ animationDelay: '2.1s' }} />
                </>
              )}
              <line x1="479" y1="42" x2="479" y2="220" stroke="#161310" strokeWidth="4" />
              <line x1="384" y1="138" x2="574" y2="138" stroke="#161310" strokeWidth="4" />
            </g>

            {/* Subtle framed print between windows */}
            <rect x="292" y="88" width="56" height="74" rx="2" fill="#211C18" stroke="#362E27" strokeWidth="2" />
            <circle cx="320" cy="122" r="12" fill="none" stroke="#8C7B68" strokeWidth="1" opacity="0.45" />
            <line x1="306" y1="142" x2="334" y2="142" stroke="#8C7B68" strokeWidth="1" opacity="0.35" />

            {/* Ambient Floor Shadow */}
            <ellipse cx="320" cy="378" rx="236" ry="18" fill="#0B0908" opacity="0.72" />

            {/* LEFT CHAIR (Your Chair in default view) */}
            <g opacity={isSwitched ? 0.72 : 1}>
              {/* Backrest */}
              <path
                d="M116 206 Q116 196 128 196 L142 196 Q150 196 150 206 L158 308 L138 310 Z"
                fill="url(#chairWood)"
                stroke="#4D3E32"
                strokeWidth="1"
              />
              {/* Seat */}
              <path d="M136 296 L206 296 Q214 296 214 306 L138 310 Z" fill="#35281F" />
              {/* Legs */}
              <line x1="144" y1="308" x2="134" y2="378" stroke="#241C16" strokeWidth="7" strokeLinecap="round" />
              <line x1="196" y1="306" x2="206" y2="378" stroke="#241C16" strokeWidth="6" strokeLinecap="round" />
              {/* Warm seat cushion highlight */}
              <rect x="148" y="292" width="56" height="5" rx="2.5" fill="#D99B52" opacity={isSwitched ? 0.2 : 0.65} />
            </g>

            {/* RIGHT CHAIR (Counterpart's Chair in default view) */}
            <g opacity={isSwitched ? 1 : 0.85}>
              {/* Backrest */}
              <path
                d="M524 206 Q524 196 512 196 L498 196 Q490 196 490 206 L482 308 L502 310 Z"
                fill="url(#chairWood)"
                stroke="#4D3E32"
                strokeWidth="1"
              />
              {/* Seat */}
              <path d="M504 296 L434 296 Q426 296 426 306 L502 310 Z" fill="#35281F" />
              {/* Legs */}
              <line x1="496" y1="308" x2="506" y2="378" stroke="#241C16" strokeWidth="7" strokeLinecap="round" />
              <line x1="444" y1="306" x2="434" y2="378" stroke="#241C16" strokeWidth="6" strokeLinecap="round" />
              {/* Warm seat cushion highlight */}
              <rect x="436" y="292" width="56" height="5" rx="2.5" fill="#7EA088" opacity={isSwitched ? 0.65 : 0.25} />
            </g>

            {/* Café Table */}
            <g>
              {/* Pedestal */}
              <rect x="310" y="268" width="20" height="106" fill="#211B17" />
              <ellipse cx="320" cy="374" rx="52" ry="9" fill="#2B231D" stroke="#3D3128" strokeWidth="1" />
              {/* Tabletop underside edge */}
              <rect x="196" y="266" width="248" height="10" rx="4" fill="#211812" />
              {/* Tabletop surface */}
              <ellipse cx="320" cy="264" rx="128" ry="18" fill="url(#woodTop)" stroke="#5A4535" strokeWidth="1" />
              {/* Lamp light pool on table */}
              <ellipse cx="320" cy="263" rx="108" ry="13" fill="url(#tablePool)" />

              {/* Left Ceramic Mug */}
              <g>
                <rect x="242" y="238" width="22" height="22" rx="4" fill="#E8DFD1" />
                <path d="M264 244 Q272 244 272 250 Q272 256 264 256" fill="none" stroke="#E8DFD1" strokeWidth="3" />
                <ellipse cx="253" cy="240" rx="9" ry="2.5" fill="#4E3524" />
                <path
                  d="M250 233 Q247 224 252 215"
                  fill="none"
                  stroke="#F2ECE1"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  className="animate-steam-1"
                />
              </g>

              {/* Right Ceramic Mug */}
              <g>
                <rect x="376" y="238" width="22" height="22" rx="4" fill="#C9BEB0" />
                <path d="M376 244 Q368 244 368 250 Q368 256 376 256" fill="none" stroke="#C9BEB0" strokeWidth="3" />
                <ellipse cx="387" cy="240" rx="9" ry="2.5" fill="#3F2D21" />
                <path
                  d="M388 233 Q391 223 386 214"
                  fill="none"
                  stroke="#F2ECE1"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  className="animate-steam-2"
                />
              </g>

              {/* Small notebook & pen on tabletop */}
              <polygon points="292,258 346,258 352,268 298,268" fill="#2A241F" stroke="#5D4F42" strokeWidth="0.7" />
              <line x1="308" y1="262" x2="338" y2="262" stroke="#D99B52" strokeWidth="1" opacity="0.65" />
            </g>

            {/* Warm pendant lamp light cone */}
            <polygon points="296,86 344,86 490,290 150,290" fill="url(#lampGlow)" className="animate-lamp" />

            {/* Hanging Pendant Lamp */}
            <line x1="320" y1="0" x2="320" y2="62" stroke="#0F0D0B" strokeWidth="3" />
            <path d="M286 84 Q320 50 354 84 Z" fill="#2B241E" stroke="#5A4837" strokeWidth="1" />
            <ellipse cx="320" cy="84" rx="34" ry="5" fill="#1F1915" />
            <ellipse cx="320" cy="84" rx="14" ry="4" fill="#F2C88B" opacity="0.92" />
          </g>

          {/* Subtle bottom vignette for clean label legibility */}
          <rect x="0" y="328" width="640" height="72" fill="url(#bottomVignette)" opacity="0.9" />
          <defs>
            <linearGradient id="bottomVignette" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#141210" stopOpacity="0" />
              <stop offset="100%" stopColor="#141210" stopOpacity="0.95" />
            </linearGradient>
          </defs>
        </svg>

        {/* Quiet corner caption indicating current chair perspective */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-4 pb-3 text-xs">
          <div className="flex flex-col">
            <span className="font-mono uppercase tracking-[0.12em] text-[#B8AEA0]/80 text-[10px]">
              Perspective
            </span>
            <span className="font-display text-sm text-[#F2ECE1]">
              {isSwitched ? `${counterpartName}'s chair` : 'Your chair'}
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-[#B8AEA0]">
            <span className={isSwitched ? 'text-[#B8AEA0]/60' : 'text-[#D99B52] font-medium'}>
              You
            </span>
            <span aria-hidden="true" className="text-[#F2ECE1]/20">
              /
            </span>
            <span className={isSwitched ? 'text-[#7EA088] font-medium' : 'text-[#B8AEA0]/60'}>
              {counterpartName}
            </span>
          </div>
        </div>
      </div>

      {/* Subtle footer action bar inside stage card */}
      <div className="flex items-center justify-between gap-3 border-t border-[#F2ECE1]/10 bg-[#181512] px-4 py-2.5">
        <span className="text-xs text-[#B8AEA0] truncate">
          {isSwitched
            ? `Hearing your line from ${counterpartName}'s seat`
            : `Across the table from ${counterpartName}`}
        </span>
        <button
          type="button"
          onClick={onToggleSide}
          disabled={!canSwitch}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#F2ECE1] bg-[#26211C] hover:bg-[#312B25] border border-[#F2ECE1]/12 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52]"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-[#D99B52]" aria-hidden="true" />
          {isSwitched ? 'Return to your chair' : 'Switch sides'}
        </button>
      </div>
    </div>
  );
}
