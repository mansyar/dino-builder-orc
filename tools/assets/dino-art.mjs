// Dino Book portraits (SVG, 132x96 each). Drawn for the Clay Dino Builder (src/ui/dinoArt.ts),
// copied here so the art tool does not need the old checkout.
// Cute flat SVG portraits of every creature in the Dino Book (same toy palette as the 3D models).


const NAVY = "#2c5d8f";
const NAVY_DEEP = "#1f456c";
const NAVY_TRIM = "#3b7cb8";
const CYAN = "#3cb8dc";
const CYAN_LIGHT = "#8fd9f0";
const CYAN_DARK = "#2a8db0";
const BELLY = "#e9e1b3";
const HORN = "#d6de7c";
const HORN_EDGE = "#a9b453";
const HORN_TIP = "#ebefb0";
const RED = "#eb524b";
const RED_DARK = "#c63a35";
const PINK = "#f46d8f";
const WHITE = "#fbfaf5";
const INK = "#17222e";

function eye(cx, cy, r, look = 0.32) {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${WHITE}"/><circle cx="${cx + r * look}" cy="${cy}" r="${r * 0.58}" fill="${INK}"/><circle cx="${cx + r * look + 1}" cy="${cy - r * 0.32}" r="${r * 0.22}" fill="${WHITE}"/>`;
}

const TRIKE = `<svg viewBox="0 0 132 96" width="100%" height="100%">
<rect x="38" y="64" width="11" height="24" rx="5" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<rect x="80" y="64" width="11" height="24" rx="5" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<rect x="50" y="66" width="11" height="22" rx="5" fill="${CYAN_DARK}"/>
<rect x="68" y="66" width="11" height="22" rx="5" fill="${CYAN_DARK}"/>
<polygon points="26,58 4,66 26,71" fill="${NAVY}"/>
<ellipse cx="58" cy="58" rx="36" ry="22" fill="${NAVY}"/>
<ellipse cx="62" cy="71" rx="26" ry="8" fill="${BELLY}" opacity="0.9"/>
<circle cx="42" cy="45" r="4" fill="${NAVY_TRIM}"/><circle cx="54" cy="42" r="4.5" fill="${CYAN}"/><circle cx="67" cy="45" r="4" fill="${NAVY_TRIM}"/>
<ellipse cx="92" cy="38" rx="24" ry="22" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="2"/>
<ellipse cx="92" cy="40" rx="16" ry="14" fill="${CYAN}"/>
<circle cx="75" cy="22" r="4" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.5"/>
<circle cx="87" cy="15" r="4" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.5"/>
<circle cx="100" cy="16" r="4" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.5"/>
<circle cx="111" cy="25" r="4" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.5"/>
<polygon points="82,26 72,6 90,20" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.6"/>
<polygon points="97,22 98,2 107,18" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.6"/>
<ellipse cx="100" cy="56" rx="19" ry="15" fill="${NAVY}"/>
<polygon points="108,56 126,61 108,67" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.6"/>
<polygon points="109,48 121,43 114,53" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.4"/>
${eye(103, 52, 4.6)}
<ellipse cx="111" cy="63" rx="4" ry="2.4" fill="${PINK}" opacity="0.85"/>
</svg>`;

const TREX = `<svg viewBox="0 0 132 96" width="100%" height="100%">
<polygon points="34,62 4,72 32,76" fill="${NAVY}"/>
<ellipse cx="42" cy="70" rx="13" ry="15" fill="${CYAN_DARK}"/>
<rect x="34" y="80" width="20" height="7" rx="3" fill="${CYAN_DARK}"/>
<ellipse cx="54" cy="60" rx="25" ry="22" fill="${NAVY}" transform="rotate(-10 54 60)"/>
<ellipse cx="62" cy="68" rx="15" ry="11" fill="${BELLY}" opacity="0.92"/>
<ellipse cx="58" cy="64" rx="13" ry="13" fill="${CYAN}"/>
<path d="M44 76 L68 76 L72 88 L40 88 Z" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2" stroke-linejoin="round"/>
<polygon points="42,87 46,81 50,87" fill="${HORN_TIP}"/><polygon points="52,88 56,82 60,88" fill="${HORN_TIP}"/><polygon points="62,88 66,82 70,87" fill="${HORN_TIP}"/>
<polygon points="64,54 76,58 68,64" fill="${NAVY_TRIM}"/>
<ellipse cx="90" cy="38" rx="23" ry="17" fill="${NAVY}"/>
<ellipse cx="98" cy="51" rx="17" ry="7" fill="${BELLY}"/>
<polygon points="82,45 86,51 90,45" fill="${WHITE}"/><polygon points="92,45 96,51 100,45" fill="${WHITE}"/><polygon points="102,45 106,51 110,45" fill="${WHITE}"/>
<path d="M80 26 L94 30 L88 34 Z" fill="${NAVY_DEEP}"/>
${eye(94, 34, 4.8)}
<circle cx="107" cy="33" r="1.7" fill="${INK}"/>
<ellipse cx="101" cy="45" rx="3.6" ry="2.2" fill="${PINK}" opacity="0.85"/>
</svg>`;

const BRACHIO = `<svg viewBox="0 0 132 96" width="100%" height="100%">
<polygon points="30,60 6,68 30,72" fill="${NAVY}"/>
<rect x="28" y="72" width="9" height="18" rx="4" fill="${CYAN_DARK}"/>
<rect x="64" y="72" width="9" height="18" rx="4" fill="${CYAN_DARK}"/>
<ellipse cx="50" cy="60" rx="30" ry="19" fill="${NAVY}"/>
<ellipse cx="52" cy="70" rx="20" ry="7" fill="${BELLY}" opacity="0.9"/>
<rect x="40" y="72" width="9" height="19" rx="4" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<rect x="56" y="72" width="9" height="19" rx="4" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<path d="M72 52 C 84 44 90 30 98 20" fill="none" stroke="${NAVY}" stroke-width="15" stroke-linecap="round"/>
<circle cx="43" cy="51" r="3.4" fill="${CYAN}" opacity="0.85"/><circle cx="54" cy="48" r="3.8" fill="${CYAN}" opacity="0.85"/>
<ellipse cx="102" cy="18" rx="12" ry="8" fill="${NAVY}"/>
<ellipse cx="113" cy="20" rx="6" ry="5.4" fill="${NAVY}"/>
<ellipse cx="100" cy="10" rx="5.5" ry="3.6" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.4"/>
<circle cx="116" cy="17" r="1.4" fill="${INK}"/>
${eye(104, 16, 3.6)}
<ellipse cx="108" cy="23" rx="3" ry="1.9" fill="${PINK}" opacity="0.8"/>
</svg>`;

const STEGO = `<svg viewBox="0 0 132 96" width="100%" height="100%">
<rect x="36" y="68" width="10" height="24" rx="5" fill="${CYAN_DARK}"/>
<rect x="72" y="68" width="10" height="24" rx="5" fill="${CYAN_DARK}"/>
<rect x="46" y="68" width="10" height="24" rx="5" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<rect x="62" y="68" width="10" height="24" rx="5" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<polygon points="28,64 6,70 22,76" fill="${NAVY}"/>
<polygon points="20,64 6,50 18,60" fill="${RED}" stroke="${RED_DARK}" stroke-width="1.5"/>
<polygon points="14,68 0,62 12,70" fill="${RED}" stroke="${RED_DARK}" stroke-width="1.5"/>
<ellipse cx="56" cy="64" rx="38" ry="17" fill="${NAVY}"/>
<ellipse cx="56" cy="52" rx="24" ry="17" fill="${NAVY}"/>
<ellipse cx="60" cy="74" rx="25" ry="7" fill="${BELLY}" opacity="0.9"/>
<path d="M30 54 C 26 42 30 32 34 28 C 40 36 42 46 40 54 Z" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.8"/>
<path d="M44 46 C 40 32 44 20 48 15 C 56 25 58 38 56 46 Z" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.8"/>
<path d="M58 44 C 56 28 60 14 64 8 C 72 20 74 34 72 44 Z" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.8"/>
<path d="M74 46 C 74 32 78 22 82 18 C 88 28 90 38 88 48 Z" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.8"/>
<path d="M90 56 C 92 46 96 40 100 38 C 104 46 104 54 102 58 Z" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.8"/>
<path d="M34 46 C 33 40 35 35 37 33 C 40 37 40 42 39 46 Z" fill="${BELLY}" opacity="0.9"/>
<path d="M48 38 C 47 30 49 25 51 22 C 55 28 56 34 55 38 Z" fill="${BELLY}" opacity="0.9"/>
<path d="M62 36 C 62 27 64 21 66 18 C 70 24 71 31 70 36 Z" fill="${BELLY}" opacity="0.9"/>
<path d="M78 39 C 79 33 81 29 84 26 C 87 32 87 37 86 41 Z" fill="${BELLY}" opacity="0.9"/>
<ellipse cx="102" cy="68" rx="16" ry="10" fill="${NAVY}"/>
<ellipse cx="114" cy="71" rx="7" ry="5.4" fill="${NAVY}"/>
${eye(104, 64, 4)}
<ellipse cx="110" cy="73" rx="3.4" ry="2" fill="${PINK}" opacity="0.85"/>
</svg>`;

const PTERO = `<svg viewBox="0 0 132 96" width="100%" height="100%">
<path d="M60 50 C 46 34 28 24 6 22 C 20 38 36 50 54 58 Z" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M72 50 C 86 30 104 20 126 18 C 112 36 98 50 80 58 Z" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M54 56 C 40 44 26 34 14 28 C 28 40 42 50 60 54 Z" fill="${CYAN_LIGHT}" opacity="0.85"/>
<path d="M80 56 C 94 42 108 32 118 26 C 104 38 92 50 76 54 Z" fill="${CYAN_LIGHT}" opacity="0.85"/>
<path d="M60 50 L 28 30 M66 46 L 40 26 M72 46 L 102 24 M78 50 L 110 30" stroke="${CYAN_DARK}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
<polygon points="62,66 46,74 64,72" fill="${NAVY_DEEP}"/>
<ellipse cx="66" cy="56" rx="11" ry="14" fill="${NAVY}"/>
<ellipse cx="66" cy="60" rx="6" ry="8" fill="${BELLY}" opacity="0.9"/>
<ellipse cx="64" cy="72" rx="3.6" ry="6" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="1.8" transform="rotate(14 64 72)"/>
<ellipse cx="73" cy="72" rx="3.6" ry="6" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="1.8" transform="rotate(-10 73 72)"/>
<polygon points="58,30 40,12 64,22" fill="${RED}" stroke="${RED_DARK}" stroke-width="1.8" stroke-linejoin="round"/>
<circle cx="67" cy="34" r="10" fill="${NAVY}"/>
<polygon points="74,34 114,38 74,44" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.8" stroke-linejoin="round"/>
<polygon points="74,44 100,43 76,48" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.4" stroke-linejoin="round"/>
${eye(68, 32, 4)}
<ellipse cx="72" cy="42" rx="3" ry="1.9" fill="${PINK}" opacity="0.85"/>
</svg>`;

const SARC = `<svg viewBox="0 0 132 96" width="100%" height="100%">
<polygon points="34,64 4,68 16,74 34,74" fill="${NAVY}"/>
<rect x="34" y="72" width="10" height="14" rx="4" fill="${CYAN_DARK}"/>
<rect x="70" y="72" width="10" height="14" rx="4" fill="${CYAN_DARK}"/>
<rect x="46" y="72" width="20" height="15" rx="6" fill="${NAVY}"/>
<ellipse cx="56" cy="72" rx="22" ry="6" fill="${BELLY}" opacity="0.9"/>
<rect x="40" y="72" width="10" height="16" rx="4" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<rect x="62" y="72" width="10" height="16" rx="4" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<rect x="78" y="72" width="9" height="14" rx="4" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<polygon points="36,60 40,52 46,59" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.6"/>
<polygon points="48,58 53,49 59,57" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.6"/>
<polygon points="61,58 66,50 72,58" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.6"/>
<polygon points="74,60 79,53 84,60" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.6"/>
<rect x="28" y="58" width="58" height="19" rx="9.5" fill="${NAVY}"/>
<rect x="80" y="61" width="44" height="10" rx="5" fill="${NAVY}"/>
<rect x="78" y="69" width="42" height="7" rx="3.5" fill="${BELLY}" stroke="${NAVY_DEEP}" stroke-width="1.4"/>
<polygon points="84,68 87,73 90,68" fill="${WHITE}"/><polygon points="93,68 96,73 99,68" fill="${WHITE}"/><polygon points="102,68 105,73 108,68" fill="${WHITE}"/><polygon points="111,68 114,73 117,68" fill="${WHITE}"/>
<circle cx="120" cy="62" r="2.6" fill="${NAVY_TRIM}"/>
<circle cx="70" cy="55" r="7" fill="${NAVY}"/>
${eye(70, 53, 3.8)}
<ellipse cx="76" cy="66" rx="4" ry="2.2" fill="${PINK}" opacity="0.8"/>
</svg>`;

const MEGA = `<svg viewBox="0 0 132 96" width="100%" height="100%">
<polygon points="30,52 4,12 24,46" fill="${NAVY_DEEP}"/>
<polygon points="30,60 8,86 26,64" fill="${NAVY_DEEP}"/>
<polygon points="30,54 14,26 27,50" fill="${NAVY_TRIM}"/>
<polygon points="31,60 16,76 27,62" fill="${NAVY_TRIM}"/>
<path d="M56 38 C 60 24 64 12 70 4 C 78 18 80 30 76 42 Z" fill="${NAVY_DEEP}"/>
<path d="M62 36 C 65 26 67 18 70 12 C 74 22 75 30 73 38 Z" fill="${NAVY_TRIM}" opacity="0.7"/>
<ellipse cx="66" cy="54" rx="37" ry="20" fill="${NAVY}"/>
<ellipse cx="68" cy="63" rx="31" ry="11" fill="${BELLY}"/>
<polygon points="46,64 70,82 84,70 68,66" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2" stroke-linejoin="round"/>
<path d="M50 44 L 49 56 M55 43 L 54 57 M60 43 L 59 56" stroke="${NAVY_DEEP}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
${eye(90, 47, 4.2)}
<path d="M84 58 Q 97 64 106 56" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<polygon points="90,61 93,67 96,62" fill="${WHITE}"/><polygon points="98,62 101,68 104,61" fill="${WHITE}"/>
<ellipse cx="104" cy="50" rx="2" ry="1.4" fill="${NAVY_DEEP}"/>
</svg>`;

const ANKY = `<svg viewBox="0 0 132 96" width="100%" height="100%">
<rect x="40" y="66" width="11" height="22" rx="5" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<rect x="56" y="68" width="11" height="20" rx="5" fill="${CYAN_DARK}"/>
<rect x="70" y="68" width="11" height="20" rx="5" fill="${CYAN_DARK}"/>
<rect x="82" y="66" width="11" height="22" rx="5" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<line x1="26" y1="64" x2="12" y2="68" stroke="${NAVY}" stroke-width="9" stroke-linecap="round"/>
<circle cx="10" cy="68" r="11" fill="${NAVY}" stroke="${NAVY_DEEP}" stroke-width="2"/>
<circle cx="4" cy="61" r="3.2" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.2"/>
<circle cx="12" cy="56" r="3.4" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.2"/>
<circle cx="18" cy="64" r="3" fill="${RED}"/>
<circle cx="2" cy="68" r="2.8" fill="${RED}"/>
<ellipse cx="58" cy="61" rx="36" ry="21" fill="${NAVY}"/>
<ellipse cx="62" cy="74" rx="26" ry="7" fill="${BELLY}" opacity="0.92"/>
<polygon points="36,62 25,72 42,70" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.4"/>
<polygon points="50,66 38,76 56,73" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.4"/>
<polygon points="66,66 56,77 72,73" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.4"/>
<circle cx="40" cy="46" r="5" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.4"/>
<circle cx="52" cy="42" r="6" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.4"/>
<circle cx="65" cy="42" r="6" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.4"/>
<circle cx="77" cy="46" r="5" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.4"/>
<circle cx="52" cy="37" r="2.2" fill="${RED}"/>
<circle cx="65" cy="37" r="2.2" fill="${RED}"/>
<ellipse cx="98" cy="57" rx="18" ry="14" fill="${NAVY}"/>
<ellipse cx="112" cy="60" rx="9" ry="7" fill="${NAVY}"/>
<ellipse cx="110" cy="66" rx="8" ry="3" fill="${BELLY}"/>
<ellipse cx="92" cy="46" rx="11" ry="4.5" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.4"/>
<polygon points="94,44 90,33 100,42" fill="${RED}"/>
<ellipse cx="98" cy="56" rx="7" ry="5" fill="${HORN}" opacity="0.0"/>
${eye(102, 54, 4.2)}
<circle cx="108" cy="63" r="2.6" fill="#f78da7"/>
<polygon points="86,60 76,68 90,66" fill="${HORN_TIP}" stroke="${HORN_EDGE}" stroke-width="1.3"/>
</svg>`;

const PARA = `<svg viewBox="0 0 132 96" width="100%" height="100%">
<polygon points="40,58 5,46 8,56 34,68" fill="${NAVY}"/>
<polygon points="5,46 2,49 6,52" fill="${HORN}"/>
<rect x="52" y="62" width="13" height="26" rx="6" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<ellipse cx="60" cy="90" rx="10" ry="4" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="1.6"/>
<rect x="76" y="64" width="9" height="20" rx="4" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="2"/>
<ellipse cx="81" cy="85" rx="7" ry="3.2" fill="${CYAN}" stroke="${CYAN_DARK}" stroke-width="1.4"/>
<ellipse cx="64" cy="57" rx="27" ry="21" fill="${NAVY}"/>
<ellipse cx="69" cy="69" rx="16" ry="9" fill="${BELLY}" opacity="0.95"/>
<circle cx="60" cy="38" r="3.4" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.3"/>
<circle cx="69" cy="36" r="4" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.3"/>
<circle cx="78" cy="40" r="3.4" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.3"/>
<polygon points="76,46 86,22 102,32 90,56" fill="${NAVY}"/>
<path d="M 94 18 C 88 4, 62 0, 44 8 C 60 9, 72 14, 80 24 Z" fill="${RED}" stroke="${RED_DARK}" stroke-width="2" stroke-linejoin="round"/>
<circle cx="92" cy="20" r="4.5" fill="${RED_DARK}"/>
<ellipse cx="98" cy="28" rx="15" ry="12" fill="${NAVY}"/>
<ellipse cx="112" cy="31" rx="9" ry="5.5" fill="${HORN}" stroke="${HORN_EDGE}" stroke-width="1.6"/>
<ellipse cx="109" cy="37" rx="7" ry="3" fill="${BELLY}"/>
${eye(102, 26, 4.2)}
<circle cx="107" cy="35" r="2.4" fill="#f78da7"/>
</svg>`;

/** Inline portrait SVG per creature id. */
// A single side-view portrait per shelf entry (inline SVG, toy palette) for the
// "My Dino Book" album page. Drawn on a 132x96 canvas facing right.
export const DINO_ART = {
    trike: TRIKE,
    trex: TREX,
    brachio: BRACHIO,
    steg: STEGO,
    ptero: PTERO,
    sarc: SARC,
    mega: MEGA,
    anky: ANKY,
    para: PARA,
};
