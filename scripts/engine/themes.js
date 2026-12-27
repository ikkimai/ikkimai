/**
 * Executive Design Tokens, Crisp Vector Icons & SVG Helpers (`themes.js`)
 * Crafted for GitHub Dark & Light themes with zero OS-emoji misalignment.
 */

const THEMES = {
  dark: {
    id: "dark",
    bgCardStart: "#0B1220",
    bgCardEnd: "#0F172A",
    bgTile: "#111A2E",
    bgTileElevated: "#152036",
    border: "#1E2D45",
    borderSubtle: "rgba(148, 163, 184, 0.14)",
    innerHighlight: "rgba(255, 255, 255, 0.06)",
    dotColor: "rgba(148, 163, 184, 0.14)",
    textPrimary: "#F8FAFC",
    textSecondary: "#94A3B8",
    textMuted: "#64748B",
    accentCyan: "#38BDF8",
    accentIndigo: "#818CF8",
    accentEmerald: "#10B981",
    accentAmber: "#F59E0B",
    statusBg: "rgba(16, 185, 129, 0.12)",
    statusBorder: "rgba(16, 185, 129, 0.34)",
    statusText: "#34D399",
    pillBg: "rgba(56, 189, 248, 0.10)",
    pillBorder: "rgba(56, 189, 248, 0.28)",
    pillText: "#7DD3FC",
    trackBg: "#1E293B",
    barEmpty: "#1E293B",
    glowOpacity: "0.22",
    chartAreaOpacity: "0.22"
  },
  light: {
    id: "light",
    bgCardStart: "#FFFFFF",
    bgCardEnd: "#F8FAFC",
    bgTile: "#FFFFFF",
    bgTileElevated: "#F1F5F9",
    border: "#E2E8F0",
    borderSubtle: "rgba(15, 23, 42, 0.08)",
    innerHighlight: "rgba(255, 255, 255, 0.9)",
    dotColor: "rgba(15, 23, 42, 0.08)",
    textPrimary: "#0F172A",
    textSecondary: "#475569",
    textMuted: "#64748B",
    accentCyan: "#0284C7",
    accentIndigo: "#4F46E5",
    accentEmerald: "#059669",
    accentAmber: "#D97706",
    statusBg: "rgba(5, 150, 105, 0.08)",
    statusBorder: "rgba(5, 150, 105, 0.28)",
    statusText: "#047857",
    pillBg: "rgba(2, 132, 199, 0.08)",
    pillBorder: "rgba(2, 132, 199, 0.24)",
    pillText: "#0369A1",
    trackBg: "#E2E8F0",
    barEmpty: "#E2E8F0",
    glowOpacity: "0.10",
    chartAreaOpacity: "0.14"
  }
};

const FONT_SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONT_MONO = "'JetBrains Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace";

/**
 * Crisp 16x16 stroke vector icons (no inconsistent OS emojis inside SVGs).
 */
function renderIcon(name, x, y, size, color) {
  const scale = (size / 16).toFixed(3);
  const paths = {
    pin: `<path d="M8 1.5C5.24 1.5 3 3.74 3 6.5c0 3.75 5 8 5 8s5-4.25 5-8c0-2.76-2.24-5-5-5zm0 6.75a1.75 1.75 0 1 1 0-3.5 1.75 1.75 0 0 1 0 3.5z" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    repo: `<path d="M3.5 2.5h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2.5 0v11M8.5 6h3M8.5 9h2" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    commit: `<circle cx="8" cy="8" r="2.5" fill="none" stroke="${color}" stroke-width="1.5"/><path d="M1.5 8h4M10.5 8h4" stroke="${color}" stroke-width="1.5" stroke-linecap="round"/>`,
    code: `<path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5M9 3.5l-2 9" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    layers: `<path d="M8 2L1.5 5.5 8 9l6.5-3.5L8 2zM1.5 9L8 12.5 14.5 9M1.5 12L8 15.5 14.5 12" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`,
    pulse: `<path d="M1.5 8.5h3l1.75-4.5 3 8 1.75-3.5h3.5" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    flame: `<path d="M8.5 1.75C8.5 1.75 12.5 4.5 12.5 8.5a4.5 4.5 0 1 1-9 0c0-2.1 1.2-3.9 2.3-4.9 0 1.4.8 2.2 1.7 2.2-.2-1.8.4-3.3 1-4.05z" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    cpu: `<rect x="4" y="4" width="8" height="8" rx="1.5" fill="none" stroke="${color}" stroke-width="1.5"/><path d="M6 1.5v2.5M10 1.5v2.5M6 12v2.5M10 12v2.5M1.5 6h2.5M1.5 10h2.5M12 6h2.5M12 10h2.5" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>`,
    terminal: `<rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" fill="none" stroke="${color}" stroke-width="1.5"/><path d="M4.75 6.5l2 1.75-2 1.75M8.25 10h3" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`
  };
  return `<g transform="translate(${x}, ${y}) scale(${scale})">${paths[name] || ""}</g>`;
}

function escapeXml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function truncate(str, maxLen) {
  const s = String(str || "");
  if (s.length <= maxLen) return s;
  return `${s.slice(0, Math.max(0, maxLen - 1)).trimEnd()}…`;
}

function formatNumber(n) {
  const num = Number(n) || 0;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 10000) return `${(num / 1000).toFixed(1)}K`;
  return num.toLocaleString("en-US");
}

function pluralize(count, singular, plural) {
  return count === 1 ? `${count} ${singular}` : `${count} ${plural}`;
}

function formatSyncDate(isoString, lang = "en") {
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "Live";
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    const hh = String(d.getUTCHours()).padStart(2, "0");
    const min = String(d.getUTCMinutes()).padStart(2, "0");
    return lang === "pt" ? `${dd}/${mm}/${yyyy} · ${hh}:${min} UTC` : `${yyyy}-${mm}-${dd} · ${hh}:${min} UTC`;
  } catch {
    return "Live";
  }
}

module.exports = {
  THEMES,
  FONT_SANS,
  FONT_MONO,
  renderIcon,
  escapeXml,
  truncate,
  formatNumber,
  pluralize,
  formatSyncDate
};
