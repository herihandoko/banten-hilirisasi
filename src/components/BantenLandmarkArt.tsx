/**
 * Ilustrasi vektor garis tipis (line-art) ikon arsitektur Provinsi Banten:
 * Masjid Agung Banten (atap tumpang 5 tingkat) & Menara Banten di atas kontur ombak pesisir.
 */
export function BantenLandmarkArt({ className = 'w-full h-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 145"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Flowing coastal hills & waves behind/front */}
      <path
        d="M0 116C48 92 104 94 156 108C204 121 242 104 280 88"
        stroke="#2DD4BF"
        strokeOpacity="0.28"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M0 124C52 101 112 104 166 116C212 126 248 112 280 99"
        stroke="#2DD4BF"
        strokeOpacity="0.34"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Masjid Agung Banten — left landmark (stacked pagoda-style tiered roofs) */}
      <g stroke="#2DD4BF" strokeOpacity="0.46" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round">
        {/* Finial / Mustaka */}
        <path d="M98 41V49" />
        <circle cx="98" cy="40" r="1.4" />
        {/* Tier 5 (top) */}
        <path d="M98 49L83 58H113L98 49Z" />
        {/* Tier 4 */}
        <path d="M87 58V63M109 58V63" />
        <path d="M85 63L71 72H125L111 63H85Z" />
        {/* Tier 3 */}
        <path d="M77 72V77M119 72V77" />
        <path d="M75 77L59 87H137L121 77H75Z" />
        {/* Tier 2 */}
        <path d="M68 87V92M128 87V92" />
        <path d="M65 92L46 104H150L131 92H65Z" />
        {/* Tier 1 (base hall & roof overhang) */}
        <path d="M56 104V125M140 104V125" />
        <path d="M56 113L38 122" />
        <path d="M140 113L156 121" />
        {/* Subtle vertical architectural ribs on hall */}
        <path d="M74 104V121M98 104V119M122 104V121" strokeOpacity="0.28" />
        {/* Arched main entrance */}
        <path d="M92 121V115C92 111.8 94.7 109.5 98 109.5C101.3 109.5 104 111.8 104 115V121" strokeOpacity="0.38" />
      </g>

      {/* Menara Banten — right landmark (octagonal lighthouse-style minaret) */}
      <g stroke="#2DD4BF" strokeOpacity="0.48" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round">
        {/* Spire finial */}
        <path d="M196 10V18" />
        {/* Upper dome & cupola */}
        <path d="M189 27C189 21.5 192.2 18 196 18C199.8 18 203 21.5 203 27" />
        <path d="M186 27H206" />
        {/* Upper lantern neck */}
        <path d="M188.5 27V39M203.5 27V39" />
        <path d="M196 30.5V35.5" strokeOpacity="0.38" />
        {/* Upper balcony cornice */}
        <path d="M181 39H211L208.5 44H183.5L181 39Z" />
        <path d="M185 44V49M207 44V49" />
        {/* Mid balcony ledge */}
        <path d="M182.5 49H209.5" />
        {/* Main tapered shaft */}
        <path d="M184.5 49L176.5 119" />
        <path d="M207.5 49L215.5 119" />
        {/* Subtle vertical face crease (octagonal illusion) */}
        <path d="M191 49L186.5 119" strokeOpacity="0.22" />
        <path d="M201 49L205.5 119" strokeOpacity="0.22" />
        {/* Horizontal masonry band lines */}
        <path d="M183.2 60H208.8" strokeOpacity="0.28" />
        <path d="M182 72H210" strokeOpacity="0.28" />
        <path d="M180.6 84H211.4" strokeOpacity="0.28" />
        <path d="M179.2 96H212.8" strokeOpacity="0.28" />
        <path d="M177.8 108H214.2" strokeOpacity="0.28" />
        {/* Narrow vertical ventilation windows */}
        <path d="M196 54V58" />
        <path d="M196 64V69" />
        <path d="M196 76V81" />
        <path d="M196 88V93" />
        <path d="M196 100V105" />
        {/* Arched doorway at base */}
        <path d="M190.5 119V113C190.5 110 192.9 108 196 108C199.1 108 201.5 110 201.5 113V119" />
        {/* Plinth base */}
        <path d="M172 119H220" strokeOpacity="0.38" />
      </g>

      {/* Foreground sweeping coastal ribbons */}
      <path
        d="M0 130C58 112 116 116 172 126C218 134 252 124 280 112"
        stroke="#2DD4BF"
        strokeOpacity="0.42"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M0 137C64 123 122 127 180 134C224 139 256 131 280 123"
        stroke="#2DD4BF"
        strokeOpacity="0.28"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M0 142C72 132 138 135 196 140C234 143 260 138 280 132"
        stroke="#2DD4BF"
        strokeOpacity="0.18"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}
