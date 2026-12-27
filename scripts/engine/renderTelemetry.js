/**
 * Live Engineering Telemetry & 24-Week Commit Activity Waveform (`renderTelemetry.js`)
 * Smart non-zero KPI prioritization + glowing SVG area-line & bar hybrid chart.
 */

const {
  THEMES,
  FONT_SANS,
  FONT_MONO,
  renderIcon,
  escapeXml,
  truncate,
  formatNumber,
  pluralize,
  formatSyncDate
} = require("./themes");

const LABELS = {
  en: {
    title: "ENGINEERING TELEMETRY",
    subtitle: "Real-time GitHub metrics & 24-week commit activity waveform",
    syncTag: "AUTO-SYNC",
    totalContribs: "COMMITS & CONTRIBUTIONS",
    codeFootprint: "CODEBASE ANALYZED",
    currentStreak: "CURRENT STREAK",
    activeDays: "ACTIVE CODING DAYS",
    starsForks: "COMMUNITY IMPACT",
    topLanguage: "TOP LANGUAGE",
    pulseTitle: "24-WEEK COMMIT WAVEFORM",
    pulseUnit: "weekly commits",
    forksLabel: "forks",
    daySing: "day",
    dayPlur: "days",
    reposScanned: "repos scanned",
    allOwned: "public + private",
    publicMode: "public repos",
    best: "best",
    peak: "peak",
    wk: "wk"
  },
  pt: {
    title: "TELEMETRIA DE ENGENHARIA",
    subtitle: "Métricas reais do GitHub e curva de atividade das últimas 24 semanas",
    syncTag: "AUTO-SYNC",
    totalContribs: "COMMITS & CONTRIBUIÇÕES",
    codeFootprint: "CÓDIGO ANALISADO",
    currentStreak: "SEQUÊNCIA ATUAL",
    activeDays: "DIAS ATIVOS DE CÓDIGO",
    starsForks: "IMPACTO & COMUNIDADE",
    topLanguage: "LINGUAGEM PRINCIPAL",
    pulseTitle: "ATIVIDADE DE COMMITS (24 SEMANAS)",
    pulseUnit: "commits semanais",
    forksLabel: "forks",
    daySing: "dia",
    dayPlur: "dias",
    reposScanned: "repos analisados",
    allOwned: "públicos + privados",
    publicMode: "repos públicos",
    best: "recorde",
    peak: "pico",
    wk: "sem"
  }
};

function renderTelemetry({ data, themeName = "dark", lang = "en" }) {
  const t = THEMES[themeName] || THEMES.dark;
  const L = LABELS[lang] || LABELS.en;

  const width = 1200;
  const height = 268;

  const stats = data.stats || {};
  const pulse =
    Array.isArray(data.weeklyPulse) && data.weeklyPulse.length > 0
      ? data.weeklyPulse.slice(-24)
      : Array.from({ length: 24 }, (_, i) => ({ weekStart: `W${i + 1}`, count: 0 }));

  const maxWeek = Math.max(1, ...pulse.map((w) => w.count || 0));
  const syncStamp = formatSyncDate(data.meta?.syncedAt, lang);
  const scopeTag = data.meta?.patEnabled ? L.allOwned : L.publicMode;

  // Smart Tile 3: show Current Streak when > 0, else Active Coding Days
  const tile3 =
    (stats.currentStreak || 0) > 0
      ? {
          label: L.currentStreak,
          value: pluralize(stats.currentStreak, L.daySing, L.dayPlur),
          sub: `${L.best}: ${stats.longestStreak || stats.currentStreak}d`,
          accent: t.accentEmerald,
          icon: "flame"
        }
      : {
          label: L.activeDays,
          value: pluralize(stats.activeDays || 1, L.daySing, L.dayPlur),
          sub: `${L.best}: ${pluralize(stats.longestStreak || 1, L.daySing, L.dayPlur)}`,
          accent: t.accentEmerald,
          icon: "flame"
        };

  // Smart Tile 4: show Community Impact if stars/PRs > 0, else Top Language (never shows sad "0 ★")
  const topLang = (data.languages || [])[0];
  const hasCommunity = (stats.totalStars || 0) > 0 || (stats.totalPRs || 0) > 0;
  const tile4 = hasCommunity
    ? {
        label: L.starsForks,
        value: `${formatNumber(stats.totalStars || 0)} ★`,
        sub: `${formatNumber(stats.totalForks || 0)} ${L.forksLabel} · ${formatNumber(stats.totalPRs || 0)} PRs`,
        accent: t.accentAmber,
        icon: "layers"
      }
    : {
        label: L.topLanguage,
        value: truncate(topLang?.name || "Multi-stack", 14),
        sub: topLang ? `${topLang.pct} · ${stats.languagesCount || 0} total` : "auto-sync",
        accent: topLang?.color || t.accentAmber,
        icon: "code"
      };

  const metricTiles = [
    {
      label: L.totalContribs,
      value: formatNumber(stats.totalContributions || stats.totalCommits || 0),
      sub: scopeTag,
      accent: t.accentCyan,
      icon: "commit"
    },
    {
      label: L.codeFootprint,
      value: stats.totalCodeSize || "0 KB",
      sub: `${stats.totalRepos || 0} ${L.reposScanned}`,
      accent: t.accentIndigo,
      icon: "cpu"
    },
    tile3,
    tile4
  ];

  // Left 2x2 grid (x: 32..568)
  const tileW = 262;
  const tileH = 78;
  const tileGapX = 16;
  const tileGapY = 14;

  const tilesMarkup = metricTiles
    .map((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 32 + col * (tileW + tileGapX);
      const y = 80 + row * (tileH + tileGapY);
      return `
    <g transform="translate(${x}, ${y})">
      <rect width="${tileW}" height="${tileH}" rx="12" fill="${t.bgTile}" stroke="${t.border}" stroke-width="1"/>
      <rect x="0" y="16" width="3" height="46" rx="1.5" fill="${m.accent}"/>
      <text x="16" y="26" fill="${t.textMuted}" font-family="${FONT_MONO}" font-size="9.8" font-weight="600" letter-spacing="0.8">${escapeXml(m.label)}</text>
      ${renderIcon(m.icon, tileW - 28, 13, 13, m.accent)}
      <text x="16" y="54" fill="${t.textPrimary}" font-family="${FONT_SANS}" font-size="21" font-weight="800" letter-spacing="-0.4">${escapeXml(m.value)}</text>
      <text x="${tileW - 14}" y="53" text-anchor="end" fill="${t.textSecondary}" font-family="${FONT_MONO}" font-size="10.2">${escapeXml(m.sub)}</text>
    </g>`;
    })
    .join("");

  // Right 24-Week Commit Activity Waveform (x: 590..1168, y: 80..250)
  const chartX = 590;
  const chartY = 80;
  const chartW = 578;
  const chartH = 170;
  const padL = 22;
  const padR = 22;
  const plotW = chartW - padL - padR;
  const plotBottom = 138;
  const plotTop = 52;
  const plotH = plotBottom - plotTop;

  const points = pulse.map((w, idx) => {
    const count = w.count || 0;
    const x = padL + (pulse.length > 1 ? (idx / (pulse.length - 1)) * plotW : plotW / 2);
    const y = count > 0 ? plotBottom - Math.max(8, (count / maxWeek) * plotH) : plotBottom;
    return { x, y, count };
  });

  // Smooth cubic bezier path for waveform
  let linePath = "";
  if (points.length > 0) {
    linePath = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      const midX = ((p0.x + p1.x) / 2).toFixed(1);
      linePath += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
  }

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${plotBottom} L ${points[0].x.toFixed(1)} ${plotBottom} Z`
      : "";

  const slotW = plotW / pulse.length;
  const barW = Math.max(6, Math.floor(slotW - 8));
  const barsMarkup = points
    .map((pt) => {
      if (pt.count <= 0) {
        return `<rect x="${(pt.x - barW / 2).toFixed(1)}" y="${plotBottom - 3}" width="${barW}" height="3" rx="1.5" fill="${t.barEmpty}" opacity="0.55"/>`;
      }
      const bh = Math.max(6, plotBottom - pt.y);
      return `<rect x="${(pt.x - barW / 2).toFixed(1)}" y="${pt.y.toFixed(1)}" width="${barW}" height="${bh.toFixed(1)}" rx="3" fill="url(#tel-bar-grad)" opacity="0.45"/>`;
    })
    .join("\n      ");

  const dotsMarkup = points
    .filter((pt) => pt.count > 0)
    .map(
      (pt) =>
        `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${pt.count === maxWeek ? "4" : "2.6"}" fill="${pt.count === maxWeek ? t.accentEmerald : t.accentCyan}" stroke="${t.bgTile}" stroke-width="1.5"/>`
    )
    .join("\n      ");

  const firstWeek = pulse[0]?.weekStart || "";
  const lastWeek = pulse[pulse.length - 1]?.weekStart || "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${escapeXml(L.title)}">
  <defs>
    <linearGradient id="tel-bg" x1="0" y1="0" x2="0" y2="${height}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bgCardStart}"/>
      <stop offset="100%" stop-color="${t.bgCardEnd}"/>
    </linearGradient>
    <linearGradient id="tel-line-grad" x1="0" y1="0" x2="578" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.accentIndigo}"/>
      <stop offset="55%" stop-color="${t.accentCyan}"/>
      <stop offset="100%" stop-color="${t.accentEmerald}"/>
    </linearGradient>
    <linearGradient id="tel-area-grad" x1="0" y1="${plotTop}" x2="0" y2="${plotBottom}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.accentCyan}" stop-opacity="${t.chartAreaOpacity}"/>
      <stop offset="100%" stop-color="${t.accentCyan}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="tel-bar-grad" x1="0" y1="${plotTop}" x2="0" y2="${plotBottom}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.accentCyan}"/>
      <stop offset="100%" stop-color="${t.accentIndigo}"/>
    </linearGradient>
    <clipPath id="tel-clip">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="18"/>
    </clipPath>
  </defs>

  <g clip-path="url(#tel-clip)">
    <rect width="${width}" height="${height}" fill="url(#tel-bg)"/>

    <!-- Header with vector icon badge -->
    <rect x="32" y="22" width="32" height="32" rx="9" fill="${t.bgTileElevated}" stroke="${t.border}" stroke-width="1"/>
    ${renderIcon("pulse", 40, 30, 16, t.accentCyan)}
    <text x="74" y="36" fill="${t.textPrimary}" font-family="${FONT_SANS}" font-size="14.5" font-weight="800" letter-spacing="0.4">${escapeXml(L.title)}</text>
    <text x="74" y="53" fill="${t.textSecondary}" font-family="${FONT_SANS}" font-size="12">${escapeXml(L.subtitle)}</text>

    <!-- Sync Pill (exact symmetry with Languages card) -->
    <g transform="translate(876, 22)">
      <rect width="292" height="30" rx="15" fill="${t.bgTile}" stroke="${t.border}" stroke-width="1"/>
      <circle cx="17" cy="15" r="3.5" fill="${t.accentEmerald}"/>
      <text x="28" y="18.5" fill="${t.textSecondary}" font-family="${FONT_MONO}" font-size="10.5">${escapeXml(L.syncTag)} · ${escapeXml(syncStamp)}</text>
    </g>

    <!-- Left 2x2 Metric Tiles -->
    ${tilesMarkup}

    <!-- Right 24-Week Commit Waveform -->
    <g transform="translate(${chartX}, ${chartY})">
      <rect width="${chartW}" height="${chartH}" rx="12" fill="${t.bgTile}" stroke="${t.border}" stroke-width="1"/>
      <text x="22" y="26" fill="${t.textMuted}" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="1">${escapeXml(L.pulseTitle)}</text>

      <rect x="${chartW - 116}" y="12" width="94" height="20" rx="10" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1"/>
      <text x="${chartW - 69}" y="25" text-anchor="middle" fill="${t.pillText}" font-family="${FONT_MONO}" font-size="9.5" font-weight="600">${escapeXml(L.peak)}: ${maxWeek}/${escapeXml(L.wk)}</text>

      <!-- Horizontal Reference Lines -->
      <line x1="${padL}" y1="54" x2="${chartW - padR}" y2="54" stroke="${t.border}" stroke-width="1" stroke-dasharray="3 4"/>
      <line x1="${padL}" y1="96" x2="${chartW - padR}" y2="96" stroke="${t.border}" stroke-width="1" stroke-dasharray="3 4"/>
      <line x1="${padL}" y1="${plotBottom}" x2="${chartW - padR}" y2="${plotBottom}" stroke="${t.border}" stroke-width="1"/>

      <!-- Area Fill + Subtle Bars + Glowing Waveform Line + Peak Dots -->
      <path d="${areaPath}" fill="url(#tel-area-grad)"/>
      ${barsMarkup}
      <path d="${linePath}" fill="none" stroke="url(#tel-line-grad)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      ${dotsMarkup}

      <text x="${padL}" y="156" fill="${t.textMuted}" font-family="${FONT_MONO}" font-size="9.5">${escapeXml(firstWeek)}</text>
      <text x="${chartW / 2}" y="156" text-anchor="middle" fill="${t.textMuted}" font-family="${FONT_MONO}" font-size="9.5">${escapeXml(L.pulseUnit)}</text>
      <text x="${chartW - padR}" y="156" text-anchor="end" fill="${t.textMuted}" font-family="${FONT_MONO}" font-size="9.5">${escapeXml(lastWeek)}</text>
    </g>
  </g>

  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="18" stroke="${t.border}" stroke-width="1"/>
</svg>`;
}

module.exports = renderTelemetry;
