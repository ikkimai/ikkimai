/**
 * Auto-Scaling All-Languages Spectrum SVG Renderer (`renderLanguages.js`)
 * Dynamic SVG height scales seamlessly from 3 to 30+ languages with zero overlap.
 */

const { THEMES, FONT_SANS, FONT_MONO, renderIcon, escapeXml, truncate } = require("./themes");

const LABELS = {
  en: {
    title: "LANGUAGE SPECTRUM · ALL REPOSITORIES",
    subtitle: "Automatically detects and adds any new programming language pushed to GitHub",
    detected: "languages",
    analyzed: "analyzed",
    empty: "Waiting for repository language telemetry..."
  },
  pt: {
    title: "ESPECTRO DE LINGUAGENS · TODOS OS REPOSITÓRIOS",
    subtitle: "Detecta e adiciona automaticamente qualquer nova linguagem enviada ao GitHub",
    detected: "linguagens",
    analyzed: "analisados",
    empty: "Aguardando telemetria de linguagens dos repositórios..."
  }
};

function renderLanguages({ data, themeName = "dark", lang = "en" }) {
  const t = THEMES[themeName] || THEMES.dark;
  const L = LABELS[lang] || LABELS.en;

  const languages = Array.isArray(data.languages) ? data.languages : [];
  const width = 1200;
  const cols = 3;
  const tileH = 70;
  const gapX = 14;
  const gapY = 14;
  const padX = 32;
  const gridStartY = 108;

  const rows = Math.max(1, Math.ceil(languages.length / cols));
  const height = gridStartY + rows * tileH + (rows - 1) * gapY + 28;

  const usableW = width - padX * 2;
  const tileW = (usableW - gapX * (cols - 1)) / cols;

  // Proportional stacked spectrum bar with crisp dividers
  const barY = 76;
  const barH = 14;
  let currentX = padX;
  const totalPct = languages.reduce((acc, item) => acc + (item.rawPct || 0), 0) || 100;

  const stackedSegments = languages
    .map((item, idx) => {
      const share = (item.rawPct || 0) / totalPct;
      const segW =
        idx === languages.length - 1
          ? Math.max(3, padX + usableW - currentX)
          : Math.max(4, share * usableW);
      const seg = `<rect x="${currentX.toFixed(2)}" y="${barY}" width="${segW.toFixed(2)}" height="${barH}" fill="${escapeXml(item.color || t.accentCyan)}"/>`;
      const divider =
        idx > 0
          ? `<line x1="${currentX.toFixed(2)}" y1="${barY}" x2="${currentX.toFixed(2)}" y2="${barY + barH}" stroke="${t.bgCardStart}" stroke-width="1.5"/>`
          : "";
      currentX += segW;
      return `${seg}${divider}`;
    })
    .join("\n      ");

  const tilesMarkup =
    languages.length === 0
      ? `<text x="${padX}" y="${gridStartY + 28}" fill="${t.textSecondary}" font-family="${FONT_SANS}" font-size="13">${escapeXml(L.empty)}</text>`
      : languages
          .map((item, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const x = padX + col * (tileW + gapX);
            const y = gridStartY + row * (tileH + gapY);
            const barTrackW = tileW - 32;
            const fillW = Math.max(5, Math.min(barTrackW, (barTrackW * (item.rawPct || 0)) / 100));
            const langName = escapeXml(truncate(item.name, 22));
            const pctText = escapeXml(item.pct || "0.0%");
            const sizeText = escapeXml(item.formattedBytes || "");
            const domainText = escapeXml((item.domain || "code").toUpperCase());
            const color = escapeXml(item.color || t.accentCyan);

            return `
    <g transform="translate(${x.toFixed(1)}, ${y})">
      <rect width="${tileW.toFixed(1)}" height="${tileH}" rx="12" fill="${t.bgTile}" stroke="${t.border}" stroke-width="1"/>
      <circle cx="20" cy="23" r="7" fill="${color}" fill-opacity="0.16"/>
      <circle cx="20" cy="23" r="4" fill="${color}"/>
      <text x="34" y="27" fill="${t.textPrimary}" font-family="${FONT_SANS}" font-size="13.5" font-weight="700">${langName}</text>
      <text x="${(tileW - 16).toFixed(1)}" y="27" text-anchor="end" fill="${t.textPrimary}" font-family="${FONT_MONO}" font-size="12.5" font-weight="700">${pctText}</text>
      <rect x="16" y="39" width="${barTrackW.toFixed(1)}" height="6" rx="3" fill="${t.trackBg}"/>
      <rect x="16" y="39" width="${fillW.toFixed(1)}" height="6" rx="3" fill="${color}"/>
      <text x="16" y="59" fill="${t.textMuted}" font-family="${FONT_MONO}" font-size="9.5" letter-spacing="0.7">${domainText}</text>
      <text x="${(tileW - 16).toFixed(1)}" y="59" text-anchor="end" fill="${t.textMuted}" font-family="${FONT_MONO}" font-size="9.5">${sizeText}</text>
    </g>`;
          })
          .join("");

  const summaryBadge = `${languages.length} ${L.detected} · ${data.stats?.totalCodeSize || "0 KB"} ${L.analyzed}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${escapeXml(L.title)}">
  <defs>
    <linearGradient id="lang-bg" x1="0" y1="0" x2="0" y2="${height}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bgCardStart}"/>
      <stop offset="100%" stop-color="${t.bgCardEnd}"/>
    </linearGradient>
    <clipPath id="lang-card-clip">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="18"/>
    </clipPath>
    <clipPath id="lang-bar-clip">
      <rect x="${padX}" y="${barY}" width="${usableW}" height="${barH}" rx="7"/>
    </clipPath>
  </defs>

  <g clip-path="url(#lang-card-clip)">
    <rect width="${width}" height="${height}" fill="url(#lang-bg)"/>

    <!-- Header with vector icon badge -->
    <rect x="32" y="22" width="32" height="32" rx="9" fill="${t.bgTileElevated}" stroke="${t.border}" stroke-width="1"/>
    ${renderIcon("code", 40, 30, 16, t.accentEmerald)}
    <text x="74" y="36" fill="${t.textPrimary}" font-family="${FONT_SANS}" font-size="14.5" font-weight="800" letter-spacing="0.4">${escapeXml(L.title)}</text>
    <text x="74" y="53" fill="${t.textSecondary}" font-family="${FONT_SANS}" font-size="12">${escapeXml(L.subtitle)}</text>

    <!-- Summary Pill (aligned with Telemetry sync pill) -->
    <g transform="translate(876, 22)">
      <rect width="292" height="30" rx="15" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1"/>
      <text x="146" y="18.5" text-anchor="middle" fill="${t.pillText}" font-family="${FONT_MONO}" font-size="10.5" font-weight="600">${escapeXml(summaryBadge)}</text>
    </g>

    <!-- Full-Width Stacked Language Spectrum Bar -->
    <rect x="${padX}" y="${barY}" width="${usableW}" height="${barH}" rx="7" fill="${t.trackBg}"/>
    <g clip-path="url(#lang-bar-clip)">
      ${stackedSegments}
    </g>

    <!-- Auto-Scaling Language Grid -->
    ${tilesMarkup}
  </g>

  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="18" stroke="${t.border}" stroke-width="1"/>
</svg>`;
}

module.exports = renderLanguages;
