/** Lite mode / no-WebGL backdrop: the Line and the dot, drawn once in SVG. */
export default function LiteArt() {
  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <path
        d="M-40 640 C 220 560, 300 300, 560 330 S 900 640, 1080 470 S 1300 160, 1500 220"
        fill="none"
        stroke="#2A2D34"
        strokeOpacity="0.55"
        strokeWidth="1.4"
      />
      <path
        d="M-40 700 C 260 640, 420 420, 640 450 S 980 720, 1160 560 S 1340 300, 1500 330"
        fill="none"
        stroke="#8A909C"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      <circle cx="1080" cy="470" r="9" fill="#E3262E" />
    </svg>
  );
}
