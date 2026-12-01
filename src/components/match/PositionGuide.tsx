/** 擺位引導框：疊在鏡頭預覽上。等級 1 = 上半身 + 膝蓋，等級 2、3 = 全身 + 椅子。 */
export function PositionGuide({ level }: { level: 1 | 2 | 3 }) {
  const standing = level >= 2;
  return (
    <svg
      viewBox="0 0 400 300"
      className="pointer-events-none absolute inset-0 h-full w-full"
      role="img"
      aria-label={standing ? "引導框：全身和椅子" : "引導框：上半身和膝蓋"}
    >
      <g fill="none" stroke="#ffffff" strokeWidth="4" strokeDasharray="10 8" opacity="0.95">
        {standing ? (
          <>
            {/* 人：頭、身體、雙腳 */}
            <circle cx="170" cy="48" r="26" />
            <path d="M170 74 L170 170 M120 100 L220 100 M170 170 L140 270 M170 170 L200 270" />
            {/* 椅子：椅背在人的右側，手扶得到 */}
            <rect x="250" y="130" width="90" height="14" rx="4" />
            <path d="M255 144 L255 270 M335 144 L335 270" />
            <rect x="250" y="190" width="90" height="12" rx="4" />
          </>
        ) : (
          <>
            {/* 上半身與膝蓋 */}
            <circle cx="200" cy="60" r="32" />
            <path d="M120 150 Q120 105 200 105 Q280 105 280 150 L280 190" />
            <path d="M120 150 L120 190" />
            <path d="M130 250 L270 250" />
            <ellipse cx="150" cy="250" rx="22" ry="14" />
            <ellipse cx="250" cy="250" rx="22" ry="14" />
          </>
        )}
      </g>
    </svg>
  );
}
