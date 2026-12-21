import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const ASSETS_DIR = path.join(ROOT, "assets");

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBytes(bytes) {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(2)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)} KB`;
  return `${bytes} B`;
}

const THEMES = {
  dark: {
    bgOuter: "#07130f",
    bgInner: "#0b1f18",
    cardBg: "#0f271e",
    cardBgAlt: "#122f24",
    cardBorder: "#1d4a3a",
    pillBg: "#133327",
    pillBorder: "#235c47",
    textPrimary: "#eef7f3",
    textSecondary: "#9dc2b3",
    textMuted: "#73998a",
    emerald: "#10b981",
    emeraldBright: "#34d399",
    emeraldSoft: "#0b3b2e",
    amber: "#f59e0b",
    amberBright: "#fbbf24",
    cyan: "#38bdf8",
    gridDot: "rgba(52, 211, 153, 0.14)",
    orb1: "#10b981",
    orb2: "#f59e0b",
    trackBg: "#132e24",
    heat0: "#122b22",
    heat1: "#0f513b",
    heat2: "#107a56",
    heat3: "#10b981",
    heat4: "#fbbf24",
    badgeText: "#052e22",
  },
  light: {
    bgOuter: "#f4f8f5",
    bgInner: "#fafbf8",
    cardBg: "#ffffff",
    cardBgAlt: "#f3f8f5",
    cardBorder: "#cde0d5",
    pillBg: "#eaf5f0",
    pillBorder: "#b8dac8",
    textPrimary: "#0f1d18",
    textSecondary: "#3d554c",
    textMuted: "#60776d",
    emerald: "#0b3b2e",
    emeraldBright: "#145341",
    emeraldSoft: "#dcf0e6",
    amber: "#d97706",
    amberBright: "#f59e0b",
    cyan: "#0284c7",
    gridDot: "rgba(11, 59, 46, 0.09)",
    orb1: "#10b981",
    orb2: "#f59e0b",
    trackBg: "#e3ede7",
    heat0: "#e6efe9",
    heat1: "#a7f3d0",
    heat2: "#34d399",
    heat3: "#0b6e4f",
    heat4: "#f59e0b",
    badgeText: "#ffffff",
  },
};

const FONT_SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Noto Sans', Arial, sans-serif";
const FONT_MONO = "'JetBrains Mono', 'Cascadia Code', Consolas, ui-monospace, monospace";

const REDUCED_MOTION_CSS = `
  @media (prefers-reduced-motion: reduce) {
    * { animation: none !important; transition: none !important; }
    .phrase-1 { opacity: 1 !important; transform: translateY(0) !important; }
    .phrase-2, .phrase-3, .phrase-4 { opacity: 0 !important; }
  }
`;

function renderHeroSvg(themeName, stats) {
  const t = THEMES[themeName];
  const isDark = themeName === "dark";
  const cells = (stats.heatmap84 && stats.heatmap84.length === 84
    ? stats.heatmap84
    : Array.from({ length: 84 }, (_, i) => (i * 7 + (i % 5)) % 5));

  const heatColors = [t.heat0, t.heat1, t.heat2, t.heat3, t.heat4];
  let matrixRects = "";
  for (let col = 0; col < 12; col++) {
    for (let row = 0; row < 7; row++) {
      const idx = col * 7 + row;
      const lvl = Math.max(0, Math.min(4, Number(cells[idx] || 0)));
      const x = 29 + col * 28;
      const y = 58 + row * 22;
      const delay = ((col + row) * 0.16).toFixed(2);
      const fill = heatColors[lvl];
      const baseOpacity = lvl === 0 ? "0.75" : "0.95";
      matrixRects += `<rect x="${x}" y="${y}" width="21" height="16" rx="4" fill="${fill}" opacity="${baseOpacity}" class="tile" style="animation-delay:${delay}s" />\n`;
    }
  }

  const contribDisplay =
    stats.totalContributions365 && stats.totalContributions365 > stats.publicContributions365
      ? `${stats.totalContributions365}`
      : `${stats.publicContributions365}`;
  const tsPct = stats.topLanguages?.[0]?.pct ?? 94.5;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 370" width="1200" height="370" role="img" aria-label="NVINIO — Nguyễn Văn Vinh Full-Stack Developer">
  <defs>
    <linearGradient id="heroBg-${themeName}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bgOuter}" />
      <stop offset="55%" stop-color="${t.bgInner}" />
      <stop offset="100%" stop-color="${t.cardBg}" />
    </linearGradient>
    <linearGradient id="brandGrad-${themeName}" x1="0%" y1="0%" x2="200%" y2="0%">
      <stop offset="0%" stop-color="${t.emeraldBright}" />
      <stop offset="35%" stop-color="${t.amberBright}" />
      <stop offset="68%" stop-color="${t.emerald}" />
      <stop offset="100%" stop-color="${t.emeraldBright}" />
      <animateTransform attributeName="gradientTransform" type="translate" from="-0.5 0" to="0.5 0" dur="7s" repeatCount="indefinite" />
    </linearGradient>
    <linearGradient id="accentBar-${themeName}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.emerald}" />
      <stop offset="55%" stop-color="${t.amber}" />
      <stop offset="100%" stop-color="${t.cyan}" />
    </linearGradient>
    <radialGradient id="glow1-${themeName}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${t.orb1}" stop-opacity="${isDark ? "0.24" : "0.14"}" />
      <stop offset="100%" stop-color="${t.orb1}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glow2-${themeName}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${t.orb2}" stop-opacity="${isDark ? "0.2" : "0.13"}" />
      <stop offset="100%" stop-color="${t.orb2}" stop-opacity="0" />
    </radialGradient>
    <pattern id="dotPattern-${themeName}" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.2" fill="${t.gridDot}" />
    </pattern>
    <clipPath id="phraseClip-${themeName}">
      <rect x="44" y="216" width="675" height="44" rx="6" />
    </clipPath>
  </defs>

  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
    @keyframes orbDrift {
      0% { transform: translate(0px, 0px) scale(1); }
      100% { transform: translate(22px, -16px) scale(1.08); }
    }
    @keyframes ping {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.82); }
    }
    @keyframes tileWave {
      0%, 100% { opacity: 0.45; }
      45% { opacity: 1; }
    }
    @keyframes blink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    @keyframes p1 {
      0%, 21% { opacity: 1; transform: translateY(0px); }
      25%, 96% { opacity: 0; transform: translateY(-18px); }
      100% { opacity: 1; transform: translateY(0px); }
    }
    @keyframes p2 {
      0%, 22% { opacity: 0; transform: translateY(18px); }
      26%, 46% { opacity: 1; transform: translateY(0px); }
      50%, 100% { opacity: 0; transform: translateY(-18px); }
    }
    @keyframes p3 {
      0%, 47% { opacity: 0; transform: translateY(18px); }
      51%, 71% { opacity: 1; transform: translateY(0px); }
      75%, 100% { opacity: 0; transform: translateY(-18px); }
    }
    @keyframes p4 {
      0%, 72% { opacity: 0; transform: translateY(18px); }
      76%, 96% { opacity: 1; transform: translateY(0px); }
      100% { opacity: 0; transform: translateY(-18px); }
    }
    @keyframes scanDash {
      0% { stroke-dashoffset: 440; }
      100% { stroke-dashoffset: 0; }
    }
    .orbA { animation: orbDrift 8s ease-in-out infinite alternate; }
    .orbB { animation: orbDrift 10s ease-in-out infinite alternate-reverse; }
    .pulseDot { animation: ping 2.2s ease-in-out infinite; transform-origin: center; }
    .tile { animation: tileWave 3.8s ease-in-out infinite; }
    .cursor { animation: blink 1s step-end infinite; }
    .phrase-1 { animation: p1 16s ease-in-out infinite; }
    .phrase-2 { opacity: 0; animation: p2 16s ease-in-out infinite; }
    .phrase-3 { opacity: 0; animation: p3 16s ease-in-out infinite; }
    .phrase-4 { opacity: 0; animation: p4 16s ease-in-out infinite; }
    .spark { stroke-dasharray: 440; animation: scanDash 3.6s ease-out infinite alternate; }
    ${REDUCED_MOTION_CSS}
  </style>

  <!-- Card frame -->
  <rect x="2" y="2" width="1196" height="366" rx="24" fill="url(#heroBg-${themeName})" stroke="${t.cardBorder}" stroke-width="1.5" />
  <rect x="2" y="2" width="1196" height="366" rx="24" fill="url(#dotPattern-${themeName})" />
  <circle cx="980" cy="110" r="240" fill="url(#glow1-${themeName})" class="orbA" />
  <circle cx="190" cy="310" r="200" fill="url(#glow2-${themeName})" class="orbB" />

  <!-- Top accent stripe -->
  <rect x="44" y="2" width="1112" height="3.5" rx="2" fill="url(#accentBar-${themeName})" opacity="0.9" />

  <!-- Top window bar -->
  <circle cx="56" cy="34" r="5" fill="#fb7185" opacity="0.9" />
  <circle cx="74" cy="34" r="5" fill="#fbbf24" opacity="0.9" />
  <circle cx="92" cy="34" r="5" fill="#34d399" opacity="0.9" />
  <text x="116" y="38" class="mono" font-size="12.5" font-weight="600" fill="${t.textMuted}">github.com/vinh2908  ·  nvinio.shop  ·  Đà Nẵng, VN</text>

  <rect x="850" y="20" width="306" height="28" rx="14" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1" />
  <circle cx="870" cy="34" r="4.5" fill="${t.emeraldBright}" class="pulseDot" />
  <text x="884" y="38.5" class="sans" font-size="12" font-weight="700" fill="${t.textPrimary}">Đang xây dựng sản phẩm thương mại · DTU</text>

  <line x1="44" y1="58" x2="1156" y2="58" stroke="${t.cardBorder}" stroke-width="1" opacity="0.65" />

  <!-- Left Hero Content -->
  <text x="44" y="148" class="sans" font-size="78" font-weight="900" letter-spacing="3" fill="url(#brandGrad-${themeName})">NVINIO</text>

  <rect x="372" y="102" width="232" height="32" rx="16" fill="${t.amberBright}" opacity="${isDark ? "0.95" : "0.92"}" />
  <text x="488" y="122.5" text-anchor="middle" class="sans" font-size="13.5" font-weight="800" fill="#0b1f17">NGUYỄN VĂN VINH · DTU</text>

  <text x="46" y="190" class="sans" font-size="21" font-weight="700" fill="${t.textPrimary}">Full-Stack Developer &amp; Product Builder tại Đà Nẵng</text>

  <!-- Rotating animated phrases -->
  <rect x="44" y="214" width="676" height="48" rx="12" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1" />
  <text x="60" y="244" class="mono" font-size="16" font-weight="800" fill="${t.amberBright}">&gt;</text>
  <g clip-path="url(#phraseClip-${themeName})">
    <text x="80" y="243.5" class="sans phrase-1" font-size="15.5" font-weight="600" fill="${t.textPrimary}">Xây dựng sản phẩm thương mại thật — từ ý tưởng tới production</text>
    <text x="80" y="243.5" class="sans phrase-2" font-size="15.5" font-weight="600" fill="${t.textPrimary}">GreenHouse · NVINIO Shop · CaNhanh · MapleLens · ShopHub</text>
    <text x="80" y="243.5" class="sans phrase-3" font-size="15.5" font-weight="600" fill="${t.textPrimary}">TypeScript · Next.js · React Native · NestJS · PostgreSQL · Gemini AI</text>
    <text x="80" y="243.5" class="sans phrase-4" font-size="15.5" font-weight="600" fill="${t.textPrimary}">Web đẹp, bán được hàng, xem demo thật trước khi mua · nvinio.shop</text>
  </g>
  <rect x="698" y="228" width="3" height="20" rx="1.5" fill="${t.amberBright}" class="cursor" />

  <!-- Bottom 3 KPI pills -->
  <g transform="translate(44, 282)">
    <rect x="0" y="0" width="212" height="58" rx="14" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.2" />
    <text x="16" y="24" class="sans" font-size="11.5" font-weight="700" fill="${t.textMuted}">REPOS CÔNG KHAI</text>
    <text x="16" y="45" class="sans" font-size="20" font-weight="800" fill="${t.emeraldBright}">${esc(stats.publicRepos)} <tspan font-size="12.5" font-weight="600" fill="${t.textSecondary}">(${esc(stats.ownReposCount)} dự án gốc)</tspan></text>

    <rect x="228" y="0" width="222" height="58" rx="14" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.2" />
    <text x="244" y="24" class="sans" font-size="11.5" font-weight="700" fill="${t.textMuted}">CHỦ LỰC CODEBASE</text>
    <text x="244" y="45" class="sans" font-size="20" font-weight="800" fill="${t.amberBright}">${esc(tsPct)}% <tspan font-size="12.5" font-weight="600" fill="${t.textSecondary}">TypeScript thật</tspan></text>

    <rect x="466" y="0" width="254" height="58" rx="14" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.2" />
    <text x="482" y="24" class="sans" font-size="11.5" font-weight="700" fill="${t.textMuted}">ĐÓNG GÓP &amp; HOẠT ĐỘNG</text>
    <text x="482" y="45" class="sans" font-size="20" font-weight="800" fill="${t.textPrimary}">${esc(contribDisplay)} <tspan font-size="12.5" font-weight="600" fill="${t.textSecondary}">đóng góp công khai</tspan></text>
  </g>

  <!-- Right Panel: Waving Contribution Matrix -->
  <g transform="translate(768, 82)">
    <rect x="0" y="0" width="388" height="258" rx="18" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.3" />
    <text x="18" y="28" class="mono" font-size="12" font-weight="700" fill="${t.emeraldBright}">NHỊP ĐÓNG GÓP · 12 TUẦN QUA</text>
    <circle cx="364" cy="24" r="4" fill="${t.amberBright}" class="pulseDot" />
    <line x1="18" y1="42" x2="370" y2="42" stroke="${t.cardBorder}" stroke-width="1" opacity="0.7" />
    ${matrixRects}
    <path d="M 18 232 Q 68 214 114 230 T 208 224 T 300 228 T 370 218" fill="none" stroke="${t.emeraldBright}" stroke-width="2" stroke-linecap="round" class="spark" opacity="0.85" />
    <text x="18" y="248" class="mono" font-size="11" font-weight="600" fill="${t.textMuted}">Codebase: ${esc(formatBytes(stats.totalBytes || 0))} · Đồng bộ tự động</text>
  </g>
</svg>`;
}

function renderAboutSvg(themeName) {
  const t = THEMES[themeName];
  const cards = [
    {
      badge: "01 · ĐỊNH VỊ",
      accent: t.emeraldBright,
      title: "Sinh viên DTU · Builder tại Đà Nẵng",
      lines: [
        "Phát triển hệ sinh thái NVINIO (nvinio.shop)",
        "giúp shop nhỏ, quán cafe, spa và doanh nghiệp",
        "Việt lên web nhanh, minh bạch giá và bàn giao rõ.",
      ],
      delay: "0s",
    },
    {
      badge: "02 · KIẾN TRÚC",
      accent: t.amberBright,
      title: "Full-Stack TypeScript End-to-End",
      lines: [
        "Từ Next.js App Router, React Native, NestJS",
        "tới PostgreSQL (Neon/Supabase), API bảo mật,",
        "thanh toán VietQR tự động & Telegram Webhook.",
      ],
      delay: "1.4s",
    },
    {
      badge: "03 · SẢN PHẨM THẬT",
      accent: t.cyan,
      title: "Ưu tiên giá trị dùng thật & tốc độ",
      lines: [
        "Mọi sản phẩm công bố đều có luồng chạy thật,",
        "kiểm thử tự động & tối ưu cho màn hình",
        "di động — không chạy theo mẫu demo rỗng.",
      ],
      delay: "2.8s",
    },
  ];

  const cardSvgs = cards
    .map((c, idx) => {
      const x = 16 + idx * 394;
      return `<g transform="translate(${x}, 14)">
      <rect x="0" y="0" width="378" height="170" rx="18" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.3" />
      <rect x="0" y="0" width="378" height="4" rx="2" fill="${c.accent}" opacity="0.9" class="barPulse" style="animation-delay:${c.delay}" />
      <rect x="20" y="20" width="136" height="24" rx="12" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1" />
      <text x="88" y="36" text-anchor="middle" class="mono" font-size="11.5" font-weight="700" fill="${c.accent}">${esc(c.badge)}</text>
      <text x="20" y="72" class="sans" font-size="18.5" font-weight="800" fill="${t.textPrimary}">${esc(c.title)}</text>
      <text x="20" y="102" class="sans" font-size="14" font-weight="500" fill="${t.textSecondary}">${esc(c.lines[0])}</text>
      <text x="20" y="124" class="sans" font-size="14" font-weight="500" fill="${t.textSecondary}">${esc(c.lines[1])}</text>
      <text x="20" y="146" class="sans" font-size="14" font-weight="500" fill="${t.textSecondary}">${esc(c.lines[2])}</text>
    </g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 198" width="1200" height="198" role="img" aria-label="Giới thiệu Nguyễn Văn Vinh và NVINIO">
  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
    @keyframes barGlow {
      0%, 100% { opacity: 0.45; }
      50% { opacity: 1; }
    }
    .barPulse { animation: barGlow 4.2s ease-in-out infinite; }
    ${REDUCED_MOTION_CSS}
  </style>
  <rect x="2" y="2" width="1196" height="194" rx="22" fill="${t.bgInner}" stroke="${t.cardBorder}" stroke-width="1.2" />
  ${cardSvgs}
</svg>`;
}

const PROJECTS = [
  {
    id: "greenhouse",
    title: "GreenHouse",
    category: "GHÉP ĐƠN HUNGARIAN 30S",
    desc1: "Hệ thống đặt & ghép thợ giúp việc tự động bằng",
    desc2: "thuật toán Hungarian (~30s), giữ tiền tới khi nghiệm thu.",
    tags: ["Next.js", "TypeScript", "NestJS", "APK"],
    cta: "landingpage-greenhouse.vercel.app ↗",
    accentKey: "emeraldBright",
    delay: "0s",
  },
  {
    id: "nvinio",
    title: "NVINIO Shop",
    category: "THƯƠNG MẠI & BÁN WEB",
    desc1: "Cửa hàng dịch vụ làm web & kho mẫu dựng sẵn,",
    desc2: "QR VietQR, Trợ lý AI Gemini & duyệt đơn Telegram Bot.",
    tags: ["Next.js 16", "Neon PG", "Tailwind", "AI Chat"],
    cta: "nvinio.shop ↗",
    accentKey: "amberBright",
    delay: "0.7s",
  },
  {
    id: "canhanh",
    title: "CaNhanh — Việc theo ca",
    category: "TUYỂN DỤNG PART-TIME",
    desc1: "Công khai 100% lương trước ứng tuyển, lọc ca theo",
    desc2: "lịch rảnh & khoảng cách, tính thu nhập và check-in QR.",
    tags: ["React", "TypeScript", "Leaflet", "Mobile-First"],
    cta: "viecparttime.vercel.app ↗",
    accentKey: "cyan",
    delay: "1.4s",
  },
  {
    id: "khomod",
    title: "Kho Mod T_MC",
    category: "CLOUDFLARE PAGES",
    desc1: "Kho lưu trữ & chia sẻ Mod Minecraft PE/Bedrock tối ưu",
    desc2: "tìm kiếm nhanh, phân loại rõ và tải trực tiếp siêu nhẹ.",
    tags: ["React", "Vite", "Tailwind", "CF Pages"],
    cta: "kho-mod-tmc.pages.dev ↗",
    accentKey: "emeraldBright",
    delay: "2.1s",
  },
  {
    id: "maplelens",
    title: "MapleLens",
    category: "OCR & AI TIẾNG HÀN",
    desc1: "Ứng dụng nhận diện OCR ảnh tiếng Hàn kết hợp",
    desc2: "Gemini AI giải thích ngữ pháp & nghĩa sát ngữ cảnh.",
    tags: ["Next.js", "TypeScript", "Gemini AI", "OCR"],
    cta: "github.com/vinh2908/maple-lens ↗",
    accentKey: "amberBright",
    delay: "2.8s",
  },
  {
    id: "shophub",
    title: "ShopHub",
    category: "E-COMMERCE PLATFORM",
    desc1: "Nền tảng bán hàng trực tuyến tối ưu trưng bày",
    desc2: "danh mục, giỏ hàng và quy trình quản lý đơn gọn gàng.",
    tags: ["JavaScript", "Web App", "UI/UX", "Storefront"],
    cta: "github.com/vinh2908/ShopHub ↗",
    accentKey: "cyan",
    delay: "3.5s",
  },
];

function renderProjectCardSvg(themeName, proj) {
  const t = THEMES[themeName];
  const accent = t[proj.accentKey] || t.emeraldBright;

  let tagsXml = "";
  let tx = 24;
  for (const tag of proj.tags) {
    const w = Math.max(66, tag.length * 8.4 + 22);
    tagsXml += `<rect x="${tx}" y="138" width="${w}" height="26" rx="8" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1" />`;
    tagsXml += `<text x="${tx + w / 2}" y="155" text-anchor="middle" class="mono" font-size="11.5" font-weight="600" fill="${t.textPrimary}">${esc(tag)}</text>`;
    tx += w + 8;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 585 224" width="585" height="224" role="img" aria-label="${esc(proj.title)}">
  <defs>
    <linearGradient id="projGrad-${proj.id}-${themeName}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.cardBg}" />
      <stop offset="100%" stop-color="${t.cardBgAlt}" />
    </linearGradient>
    <linearGradient id="topShine-${proj.id}-${themeName}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.2" />
      <stop offset="50%" stop-color="${accent}" stop-opacity="1" />
      <stop offset="100%" stop-color="${t.amberBright}" stop-opacity="0.25" />
    </linearGradient>
  </defs>
  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
    @keyframes dotBeat {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    @keyframes shineSlide {
      0%, 100% { opacity: 0.55; }
      50% { opacity: 1; }
    }
    .dotBeat { animation: dotBeat 2.4s ease-in-out infinite; }
    .topLine { animation: shineSlide 4s ease-in-out infinite; }
    ${REDUCED_MOTION_CSS}
  </style>

  <rect x="2" y="2" width="581" height="220" rx="20" fill="url(#projGrad-${proj.id}-${themeName})" stroke="${t.cardBorder}" stroke-width="1.5" />
  <rect x="22" y="2" width="541" height="4" rx="2" fill="url(#topShine-${proj.id}-${themeName})" class="topLine" style="animation-delay:${proj.delay}" />

  <!-- Header row -->
  <rect x="24" y="22" width="12" height="12" rx="4" fill="${accent}" />
  <text x="44" y="33" class="mono" font-size="11.5" font-weight="700" fill="${accent}">${esc(proj.category)}</text>

  <circle cx="520" cy="28" r="4.5" fill="${t.emeraldBright}" class="dotBeat" style="animation-delay:${proj.delay}" />
  <text x="532" y="32" class="sans" font-size="11.5" font-weight="700" fill="${t.textMuted}">Live</text>

  <!-- Project Title + Description -->
  <text x="24" y="70" class="sans" font-size="25" font-weight="800" fill="${t.textPrimary}">${esc(proj.title)}</text>
  <text x="24" y="99" class="sans" font-size="15" font-weight="500" fill="${t.textSecondary}">${esc(proj.desc1)}</text>
  <text x="24" y="121" class="sans" font-size="15" font-weight="500" fill="${t.textSecondary}">${esc(proj.desc2)}</text>

  <!-- Tech pills -->
  ${tagsXml}

  <!-- Bottom link footer bar -->
  <line x1="24" y1="180" x2="561" y2="180" stroke="${t.cardBorder}" stroke-width="1" opacity="0.65" />
  <text x="24" y="203" class="mono" font-size="12.5" font-weight="700" fill="${accent}">${esc(proj.cta)}</text>
  <text x="561" y="203" text-anchor="end" class="sans" font-size="12" font-weight="700" fill="${t.textMuted}">Bấm xem trực tiếp →</text>
</svg>`;
}

function renderStackSvg(themeName) {
  const t = THEMES[themeName];
  const rows = [
    {
      label: "FRONTEND & UI/UX",
      accent: t.emeraldBright,
      items: ["TypeScript", "React 19", "Next.js App Router", "Tailwind CSS", "Framer Motion", "Figma"],
    },
    {
      label: "MOBILE & BACKEND",
      accent: t.amberBright,
      items: ["React Native", "Node.js", "NestJS", "PostgreSQL", "Drizzle ORM", "Webhooks"],
    },
    {
      label: "CLOUD, AI & OPS",
      accent: t.cyan,
      items: ["Vercel", "Neon / Supabase", "Cloudflare Pages", "Gemini AI", "Telegram Bot", "GitHub Actions"],
    },
  ];

  let rowsXml = "";
  rows.forEach((row, rIdx) => {
    const y = 66 + rIdx * 64;
    rowsXml += `<text x="26" y="${y + 28}" class="mono" font-size="12" font-weight="700" fill="${row.accent}">${esc(row.label)}</text>`;
    let px = 212;
    row.items.forEach((item, iIdx) => {
      const w = Math.max(96, item.length * 8.6 + 38);
      const delay = (rIdx * 0.6 + iIdx * 0.25).toFixed(2);
      rowsXml += `<g transform="translate(${px}, ${y + 2})">
        <rect x="0" y="0" width="${w}" height="42" rx="12" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.2" />
        <circle cx="16" cy="21" r="4" fill="${row.accent}" class="dotGlow" style="animation-delay:${delay}s" />
        <text x="28" y="25.5" class="sans" font-size="13.5" font-weight="700" fill="${t.textPrimary}">${esc(item)}</text>
      </g>`;
      px += w + 12;
    });
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 272" width="1200" height="272" role="img" aria-label="Công nghệ sử dụng chính">
  <defs>
    <linearGradient id="sweep-${themeName}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.emerald}" stop-opacity="0" />
      <stop offset="50%" stop-color="${t.amberBright}" stop-opacity="0.16" />
      <stop offset="100%" stop-color="${t.emerald}" stop-opacity="0" />
    </linearGradient>
    <clipPath id="stackClip-${themeName}">
      <rect x="2" y="2" width="1196" height="268" rx="22" />
    </clipPath>
  </defs>
  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
    @keyframes sweepX {
      0% { transform: translateX(-420px); }
      100% { transform: translateX(1320px); }
    }
    @keyframes dotPulse {
      0%, 100% { opacity: 0.55; }
      50% { opacity: 1; }
    }
    .sweepBar { animation: sweepX 6.5s ease-in-out infinite; }
    .dotGlow { animation: dotPulse 3.2s ease-in-out infinite; }
    ${REDUCED_MOTION_CSS}
  </style>
  <rect x="2" y="2" width="1196" height="268" rx="22" fill="${t.bgInner}" stroke="${t.cardBorder}" stroke-width="1.3" />
  <g clip-path="url(#stackClip-${themeName})">
    <rect x="0" y="0" width="320" height="272" fill="url(#sweep-${themeName})" class="sweepBar" />
  </g>
  <text x="26" y="38" class="sans" font-size="18.5" font-weight="800" fill="${t.textPrimary}">CÔNG NGHỆ &amp; KỸ NĂNG THỰC CHIẾN</text>
  <rect x="984" y="18" width="190" height="26" rx="13" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1" />
  <text x="1079" y="35" text-anchor="middle" class="mono" font-size="11.5" font-weight="700" fill="${t.amberBright}">Production Stack</text>
  <line x1="26" y1="54" x2="1174" y2="54" stroke="${t.cardBorder}" stroke-width="1" opacity="0.7" />
  ${rowsXml}
</svg>`;
}

function renderStatsOverviewSvg(themeName, stats) {
  const t = THEMES[themeName];
  const contribDisplay =
    stats.totalContributions365 && stats.totalContributions365 > stats.publicContributions365
      ? `${stats.totalContributions365} (API)`
      : `${stats.publicContributions365}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 584 322" width="584" height="322" role="img" aria-label="Thống kê hoạt động GitHub thực tế của vinh2908">
  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
    ${REDUCED_MOTION_CSS}
  </style>
  <rect x="2" y="2" width="580" height="318" rx="22" fill="${t.bgInner}" stroke="${t.cardBorder}" stroke-width="1.4" />
  <text x="28" y="38" class="sans" font-size="18.5" font-weight="800" fill="${t.textPrimary}">THỐNG KÊ GITHUB THỰC TẾ</text>
  <text x="28" y="58" class="mono" font-size="11.5" font-weight="600" fill="${t.textMuted}">Lấy trực tiếp từ GitHub API · Không thổi phồng số liệu</text>
  <line x1="28" y1="72" x2="556" y2="72" stroke="${t.cardBorder}" stroke-width="1" opacity="0.7" />

  <g transform="translate(28, 88)">
    <rect x="0" y="0" width="254" height="86" rx="14" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.2" />
    <text x="18" y="28" class="sans" font-size="12.5" font-weight="700" fill="${t.textMuted}">Public Repositories</text>
    <text x="18" y="62" class="sans" font-size="30" font-weight="900" fill="${t.emeraldBright}">${esc(stats.publicRepos)}</text>
    <text x="68" y="62" class="sans" font-size="13" font-weight="600" fill="${t.textSecondary}">${esc(stats.ownReposCount)} repo gốc · ${esc(stats.forkCount)} fork</text>

    <rect x="270" y="0" width="258" height="86" rx="14" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.2" />
    <text x="288" y="28" class="sans" font-size="12.5" font-weight="700" fill="${t.textMuted}">Push Gần Đây (Public)</text>
    <text x="288" y="62" class="sans" font-size="30" font-weight="900" fill="${t.amberBright}">${esc(stats.recentPushCommits)}</text>
    <text x="346" y="62" class="sans" font-size="13" font-weight="600" fill="${t.textSecondary}">commits / ${esc(stats.recentActiveDays)} ngày</text>

    <rect x="0" y="102" width="254" height="86" rx="14" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.2" />
    <text x="18" y="130" class="sans" font-size="12.5" font-weight="700" fill="${t.textMuted}">Đóng góp công khai (365d)</text>
    <text x="18" y="164" class="sans" font-size="30" font-weight="900" fill="${t.textPrimary}">${esc(contribDisplay)}</text>
    <text x="86" y="164" class="sans" font-size="13" font-weight="600" fill="${t.textSecondary}">chuỗi max ${esc(stats.longestStreakDays)}d</text>

    <rect x="270" y="102" width="258" height="86" rx="14" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.2" />
    <text x="288" y="130" class="sans" font-size="12.5" font-weight="700" fill="${t.textMuted}">Tài khoản &amp; Tương tác</text>
    <text x="288" y="164" class="sans" font-size="22" font-weight="800" fill="${t.cyan}">${esc(stats.followers)} followers · ${esc(stats.totalStars)} ★</text>
  </g>

  <text x="28" y="302" class="mono" font-size="11.5" font-weight="600" fill="${t.textMuted}">Tham gia GitHub: 11/2023  ·  Cập nhật: ${esc(stats.updatedAtIct)}</text>
</svg>`;
}

function renderStatsLangsSvg(themeName, stats) {
  const t = THEMES[themeName];
  const langPalette = [t.emeraldBright, t.amberBright, t.cyan, "#a78bfa", t.textMuted];
  const langs = stats.topLanguages || [];
  const barWidth = 524;

  let stackedSegments = "";
  let bx = 0;
  langs.forEach((lang, idx) => {
    const segW = idx === langs.length - 1 ? Math.max(4, barWidth - bx) : Math.max(4, Math.round((lang.pct / 100) * barWidth));
    const color = langPalette[idx % langPalette.length];
    stackedSegments += `<rect x="${bx}" y="0" width="${segW}" height="14" fill="${color}" />\n`;
    bx += segW;
  });

  let langRows = "";
  langs.forEach((lang, idx) => {
    const y = 120 + idx * 34;
    const color = langPalette[idx % langPalette.length];
    const fillW = Math.max(6, Math.round((lang.pct / 100) * 212));
    const delay = (idx * 0.2).toFixed(1);
    langRows += `<g transform="translate(28, ${y})">
      <circle cx="6" cy="9" r="5" fill="${color}" />
      <text x="20" y="13" class="sans" font-size="13.5" font-weight="700" fill="${t.textPrimary}">${esc(lang.name)}</text>
      <rect x="176" y="4" width="212" height="10" rx="5" fill="${t.trackBg}" />
      <rect x="176" y="4" width="${fillW}" height="10" rx="5" fill="${color}" class="barGrow" style="animation-delay:${delay}s" />
      <text x="524" y="13" text-anchor="end" class="mono" font-size="12" font-weight="700" fill="${t.textSecondary}">${esc(lang.pct)}% · ${esc(formatBytes(lang.bytes))}</text>
    </g>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 584 322" width="584" height="322" role="img" aria-label="Tỷ lệ ngôn ngữ theo byte code thực tế của vinh2908">
  <defs>
    <clipPath id="langBarClip-${themeName}">
      <rect x="0" y="0" width="${barWidth}" height="14" rx="7" />
    </clipPath>
  </defs>
  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
    @keyframes barReveal {
      0% { transform: scaleX(0.08); opacity: 0.4; }
      100% { transform: scaleX(1); opacity: 1; }
    }
    .barGrow { animation: barReveal 1.3s ease-out both; transform-origin: left center; }
    ${REDUCED_MOTION_CSS}
  </style>
  <rect x="2" y="2" width="580" height="318" rx="22" fill="${t.bgInner}" stroke="${t.cardBorder}" stroke-width="1.4" />
  <text x="28" y="38" class="sans" font-size="18.5" font-weight="800" fill="${t.textPrimary}">TỶ LỆ NGÔN NGỮ (THEO BYTE CODE)</text>
  <text x="28" y="58" class="mono" font-size="11.5" font-weight="600" fill="${t.textMuted}">Tổng dung lượng ${esc(stats.ownReposCount)} repo công khai: ${esc(formatBytes(stats.totalBytes || 0))}</text>

  <g transform="translate(28, 82)" clip-path="url(#langBarClip-${themeName})">
    ${stackedSegments}
  </g>

  ${langRows}

  <text x="28" y="302" class="mono" font-size="11.5" font-weight="600" fill="${t.textMuted}">GitHub Actions Daily Cron (08:00 ICT) · Zero-Cost Automation</text>
</svg>`;
}

function renderConnectCardSvg(themeName, item) {
  const t = THEMES[themeName];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 218 66" width="218" height="66" role="img" aria-label="${esc(item.label)}">
  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
  </style>
  <rect x="1.5" y="1.5" width="215" height="63" rx="16" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1.5" />
  <circle cx="22" cy="33" r="5.5" fill="${t[item.colorKey]}" />
  <text x="36" y="29" class="sans" font-size="14" font-weight="800" fill="${t.textPrimary}">${esc(item.label)}</text>
  <text x="36" y="47" class="mono" font-size="10.5" font-weight="600" fill="${t.textMuted}">${esc(item.sub)}</text>
</svg>`;
}

function renderFooterSvg(themeName) {
  const t = THEMES[themeName];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 130" width="1200" height="130" role="img" aria-label="NVINIO Footer">
  <defs>
    <linearGradient id="footGrad-${themeName}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.emerald}" stop-opacity="0.28" />
      <stop offset="50%" stop-color="${t.amberBright}" stop-opacity="0.24" />
      <stop offset="100%" stop-color="${t.emeraldBright}" stop-opacity="0.3" />
    </linearGradient>
    <clipPath id="footClip-${themeName}">
      <rect x="2" y="2" width="1196" height="126" rx="20" />
    </clipPath>
  </defs>
  <style>
    .sans { font-family: ${FONT_SANS}; }
    .mono { font-family: ${FONT_MONO}; }
    @keyframes waveShift {
      0%, 100% { transform: translateX(0px); }
      50% { transform: translateX(-36px); }
    }
    .wave { animation: waveShift 7s ease-in-out infinite; }
    ${REDUCED_MOTION_CSS}
  </style>
  <rect x="2" y="2" width="1196" height="126" rx="20" fill="${t.bgInner}" stroke="${t.cardBorder}" stroke-width="1.2" />
  <g clip-path="url(#footClip-${themeName})">
    <path d="M -40 78 Q 220 32 480 74 T 980 68 T 1280 78 L 1280 140 L -40 140 Z" fill="url(#footGrad-${themeName})" class="wave" />
  </g>
  <text x="600" y="54" text-anchor="middle" class="sans" font-size="18" font-weight="800" fill="${t.textPrimary}">NVINIO — Web đẹp, bán được hàng, bàn giao nhanh</text>
  <text x="600" y="82" text-anchor="middle" class="mono" font-size="12.5" font-weight="600" fill="${t.textSecondary}">Nguyễn Văn Vinh · ĐH Duy Tân (DTU), Đà Nẵng · nvinio.shop</text>
</svg>`;
}

export function generateAllSvgs(stats) {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  for (const theme of ["dark", "light"]) {
    fs.writeFileSync(path.join(ASSETS_DIR, `hero-${theme}.svg`), renderHeroSvg(theme, stats), "utf8");
    fs.writeFileSync(path.join(ASSETS_DIR, `about-${theme}.svg`), renderAboutSvg(theme), "utf8");
    fs.writeFileSync(path.join(ASSETS_DIR, `stack-${theme}.svg`), renderStackSvg(theme), "utf8");
    fs.writeFileSync(path.join(ASSETS_DIR, `stats-overview-${theme}.svg`), renderStatsOverviewSvg(theme, stats), "utf8");
    fs.writeFileSync(path.join(ASSETS_DIR, `stats-langs-${theme}.svg`), renderStatsLangsSvg(theme, stats), "utf8");
    fs.writeFileSync(path.join(ASSETS_DIR, `footer-${theme}.svg`), renderFooterSvg(theme), "utf8");

    for (const proj of PROJECTS) {
      fs.writeFileSync(
        path.join(ASSETS_DIR, `project-${proj.id}-${theme}.svg`),
        renderProjectCardSvg(theme, proj),
        "utf8"
      );
    }

    const connects = [
      { key: "shop", label: "nvinio.shop", sub: "Kho web & dịch vụ", colorKey: "amberBright" },
      { key: "consult", label: "Nhắn Zalo / Tư vấn", sub: "nvinio.shop/lien-he", colorKey: "emeraldBright" },
      { key: "email", label: "Email liên hệ", sub: "vinhqwertyuio8@gmail.com", colorKey: "cyan" },
      { key: "github", label: "GitHub @vinh2908", sub: "16 repos · Full-stack", colorKey: "emeraldBright" },
    ];
    for (const item of connects) {
      fs.writeFileSync(
        path.join(ASSETS_DIR, `connect-${item.key}-${theme}.svg`),
        renderConnectCardSvg(theme, item),
        "utf8"
      );
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("generate-svgs.mjs")) {
  const statsPath = path.join(ROOT, "stats", "github-stats.json");
  if (fs.existsSync(statsPath)) {
    const stats = JSON.parse(fs.readFileSync(statsPath, "utf8"));
    generateAllSvgs(stats);
    console.log("Generated all SVGs from", statsPath);
  }
}
