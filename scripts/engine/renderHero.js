/**
 * Executive Hero Banner SVG Renderer (`renderHero.js`)
 * Pixel-verified geometry, zero CSS transform collisions, custom vector icons,
 * automatic geometric NM crest when GitHub uses a default identicon.
 */

const {
  THEMES,
  FONT_SANS,
  FONT_MONO,
  renderIcon,
  escapeXml,
  truncate,
  formatNumber,
  pluralize
} = require("./themes");

const LABELS = {
  en: {
    tagline: "End-to-end systems · Resilient APIs · Web, mobile & autonomous CI/CD",
    archFocus: "ARCHITECTURE FOCUS",
    liveBadge: "LIVE",
    repos: "REPOSITORIES",
    commits: "VERIFIED COMMITS",
    languages: "LANGUAGES",
    streak: "LONGEST STREAK",
    codebase: "CODEBASE SIZE",
    publicOnly: "public · auto-sync",
    detectedAcross: "auto-detected live",
    contributionsSub: "live git history",
    activeDomainSing: "active domain",
    activeDomainPlur: "active domains",
    daySing: "day active",
    dayPlur: "days active"
  },
  pt: {
    tagline: "Sistemas ponta a ponta · APIs resilientes · Web, mobile & CI/CD autônomo",
    archFocus: "FOCO ARQUITETURAL",
    liveBadge: "AO VIVO",
    repos: "REPOSITÓRIOS",
    commits: "COMMITS VERIFICADOS",
    languages: "LINGUAGENS",
    streak: "MAIOR SEQUÊNCIA",
    codebase: "TAMANHO DO CÓDIGO",
    publicOnly: "públicos · auto-sync",
    detectedAcross: "detectadas ao vivo",
    contributionsSub: "histórico real git",
    activeDomainSing: "domínio ativo",
    activeDomainPlur: "domínios ativos",
    daySing: "dia ativo",
    dayPlur: "dias ativos"
  }
};

function renderHero({ config, data, themeName = "dark", lang = "en" }) {
  const t = THEMES[themeName] || THEMES.dark;
  const L = LABELS[lang] || LABELS.en;

  const width = 1200;
  const height = 316;

  const fullName = escapeXml(config.user.name || data.user.name || "Nicolas Gonçalves Maial");
  const role = escapeXml(config.user.role[lang] || config.user.role.en);
  const statusText = escapeXml(config.user.status[lang] || config.user.status.en);
  const rawLocation =
    typeof config.user.location === "object"
      ? config.user.location[lang] || config.user.location.en
      : config.user.location || data.user.location || "Brazil";
  const location = escapeXml(rawLocation);
  const focus = escapeXml(truncate(data.architecture?.focus?.[lang] || "Full-Stack · Backend", 34));
  const login = escapeXml(data.user.login || "ikkimai");

  const stats = data.stats || {};
  const totalRepos = stats.totalRepos ?? 0;
  const publicRepos = stats.publicRepos ?? totalRepos;
  const privateRepos = stats.privateRepos ?? 0;
  const repoSub =
    privateRepos > 0
      ? lang === "pt"
        ? `${publicRepos} púb · ${privateRepos} priv`
        : `${publicRepos} pub · ${privateRepos} priv`
      : L.publicOnly;

  const commitsVal = formatNumber(stats.totalCommits ?? 0);
  const commitsSub =
    stats.restrictedContributions > 0
      ? lang === "pt"
        ? `inclui ${formatNumber(stats.restrictedContributions)} priv`
        : `incl. ${formatNumber(stats.restrictedContributions)} priv`
      : L.contributionsSub;

  const langCount = stats.languagesCount ?? (data.languages?.length || 0);
  const domainsCount = Math.max(1, (data.architecture?.rankedDomains || []).length);

  // Smart 4th KPI: show streak when meaningful (>= 2 days), otherwise Codebase Size
  const showStreak = (stats.longestStreak ?? 0) >= 2;
  const fourthKpi = showStreak
    ? {
        label: L.streak,
        value: `${stats.longestStreak}d`,
        sub: pluralize(stats.activeDays ?? 0, L.daySing, L.dayPlur),
        accent: t.accentAmber,
        icon: "flame"
      }
    : {
        label: L.codebase,
        value: stats.totalCodeSize || "0 KB",
        sub: pluralize(domainsCount, L.activeDomainSing, L.activeDomainPlur),
        accent: t.accentAmber,
        icon: "layers"
      };

  const kpis = [
    { label: L.repos, value: formatNumber(totalRepos), sub: repoSub, accent: t.accentCyan, icon: "repo" },
    { label: L.commits, value: commitsVal, sub: commitsSub, accent: t.accentIndigo, icon: "commit" },
    { label: L.languages, value: String(langCount), sub: L.detectedAcross, accent: t.accentEmerald, icon: "code" },
    fourthKpi
  ];

  const kpiGap = 16;
  const kpiTotalWidth = width - 72;
  const kpiWidth = (kpiTotalWidth - kpiGap * 3) / 4;
  const kpiY = 204;
  const kpiHeight = 84;

  const kpiCards = kpis
    .map((kpi, idx) => {
      const x = 36 + idx * (kpiWidth + kpiGap);
      return `
    <g transform="translate(${x.toFixed(1)}, ${kpiY})">
      <rect width="${kpiWidth.toFixed(1)}" height="${kpiHeight}" rx="12" fill="${t.bgTile}" stroke="${t.border}" stroke-width="1"/>
      <rect x="16" y="0" width="44" height="2.5" rx="1.25" fill="${kpi.accent}"/>
      <rect x="${(kpiWidth - 44).toFixed(1)}" y="14" width="28" height="28" rx="8" fill="${t.bgTileElevated}" stroke="${t.borderSubtle}" stroke-width="1"/>
      ${renderIcon(kpi.icon, (kpiWidth - 37).toFixed(1), 21, 14, kpi.accent)}
      <text x="18" y="27" fill="${t.textMuted}" font-family="${FONT_MONO}" font-size="10.5" font-weight="600" letter-spacing="0.9">${escapeXml(kpi.label)}</text>
      <text x="18" y="56" fill="${t.textPrimary}" font-family="${FONT_SANS}" font-size="25" font-weight="800" letter-spacing="-0.5">${escapeXml(kpi.value)}</text>
      <text x="18" y="73" fill="${t.textSecondary}" font-family="${FONT_MONO}" font-size="10.5">${escapeXml(kpi.sub)}</text>
    </g>`;
    })
    .join("");

  // Top 3 languages chips inside Architecture Focus card
  const topLangs = (data.languages || []).slice(0, 3);
  let chipCursorX = 16;
  const topLangChips = topLangs
    .map((item) => {
      const label = truncate(item.name, 10);
      const chipW = Math.max(58, label.length * 6.5 + 24);
      if (chipCursorX + chipW > 302) return "";
      const cx = chipCursorX;
      chipCursorX += chipW + 6;
      return `
        <g transform="translate(${cx}, 76)">
          <rect width="${chipW.toFixed(1)}" height="21" rx="6" fill="${t.bgTileElevated}" stroke="${t.borderSubtle}" stroke-width="1"/>
          <circle cx="10" cy="10.5" r="3" fill="${escapeXml(item.color)}"/>
          <text x="18" y="14" fill="${t.textSecondary}" font-family="${FONT_MONO}" font-size="10">${escapeXml(label)}</text>
        </g>`;
    })
    .join("");

  // Avatar or sleek Geometric NM Monogram Crest (auto-switches to real photo when uploaded)
  const useRealPhoto = Boolean(data.user?.avatarBase64) && !data.user?.avatarIsIdenticon;
  const avatarMarkup = useRealPhoto
    ? `
    <g transform="translate(36, 40)">
      <clipPath id="hero-avatar-clip">
        <rect x="3" y="3" width="86" height="86" rx="19"/>
      </clipPath>
      <rect width="92" height="92" rx="22" fill="${t.bgTile}" stroke="url(#hero-accent)" stroke-width="2"/>
      <image href="${data.user.avatarBase64}" x="3" y="3" width="86" height="86" clip-path="url(#hero-avatar-clip)" preserveAspectRatio="xMidYMid slice"/>
      <circle cx="84" cy="84" r="9" fill="${t.bgCardStart}"/>
      <circle class="pulse-dot" cx="84" cy="84" r="5.5" fill="${t.accentEmerald}"/>
    </g>`
    : `
    <g transform="translate(36, 40)">
      <rect width="92" height="92" rx="22" fill="url(#emblem-bg)" stroke="url(#hero-accent)" stroke-width="2"/>
      <path d="M14 26V14h12M78 14h-12M78 14v12M14 66v12h12M78 66v12h-12" fill="none" stroke="${t.accentCyan}" stroke-opacity="0.35" stroke-width="1.5" stroke-linecap="round"/>
      <text x="46" y="55" text-anchor="middle" fill="${t.textPrimary}" font-family="${FONT_SANS}" font-size="31" font-weight="800" letter-spacing="-1">NM</text>
      <rect x="28" y="64" width="36" height="3" rx="1.5" fill="url(#hero-accent)"/>
      <circle cx="84" cy="84" r="9" fill="${t.bgCardStart}"/>
      <circle class="pulse-dot" cx="84" cy="84" r="5.5" fill="${t.accentEmerald}"/>
    </g>`;

  const statusPillW = Math.max(176, Math.round(statusText.length * 7.2 + 38));
  const locX = statusPillW + 14;
  const liveBadgeW = lang === "pt" ? 64 : 46;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${fullName} — ${role}">
  <defs>
    <linearGradient id="hero-bg" x1="0" y1="0" x2="0" y2="${height}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bgCardStart}"/>
      <stop offset="100%" stop-color="${t.bgCardEnd}"/>
    </linearGradient>
    <linearGradient id="emblem-bg" x1="0" y1="0" x2="92" y2="92" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bgTileElevated}"/>
      <stop offset="100%" stop-color="${t.bgTile}"/>
    </linearGradient>
    <linearGradient id="hero-accent" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.accentCyan}"/>
      <stop offset="50%" stop-color="${t.accentIndigo}"/>
      <stop offset="100%" stop-color="${t.accentEmerald}"/>
    </linearGradient>
    <linearGradient id="hero-role-grad" x1="0" y1="0" x2="520" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.accentCyan}"/>
      <stop offset="100%" stop-color="${t.accentIndigo}"/>
    </linearGradient>
    <radialGradient id="hero-glow-left" cx="0.08" cy="0.18" r="0.42">
      <stop offset="0%" stop-color="${t.accentCyan}" stop-opacity="${t.glowOpacity}"/>
      <stop offset="100%" stop-color="${t.accentCyan}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="hero-glow-right" cx="0.92" cy="0.16" r="0.42">
      <stop offset="0%" stop-color="${t.accentIndigo}" stop-opacity="${t.glowOpacity}"/>
      <stop offset="100%" stop-color="${t.accentIndigo}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="hero-dots" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1" fill="${t.dotColor}"/>
    </pattern>
    <clipPath id="hero-card-clip">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="18"/>
    </clipPath>
  </defs>

  <style>
    @keyframes pulseDot {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    .pulse-dot {
      animation: pulseDot 2.4s ease-in-out infinite;
    }
  </style>

  <g clip-path="url(#hero-card-clip)">
    <!-- Base Surface & Ambient Lighting -->
    <rect width="${width}" height="${height}" fill="url(#hero-bg)"/>
    <rect width="${width}" height="${height}" fill="url(#hero-dots)"/>
    <rect width="${width}" height="${height}" fill="url(#hero-glow-left)"/>
    <rect width="${width}" height="${height}" fill="url(#hero-glow-right)"/>

    <!-- Top Signature Accent Bar -->
    <rect x="0" y="0" width="${width}" height="3" fill="url(#hero-accent)"/>

    <!-- Left Architectural Crest / Photo Avatar -->
    ${avatarMarkup}

    <!-- Center Identity Block (strict static translate, zero CSS transform override) -->
    <g transform="translate(152, 40)">
      <!-- Status Pill -->
      <rect x="0" y="0" width="${statusPillW}" height="26" rx="13" fill="${t.statusBg}" stroke="${t.statusBorder}" stroke-width="1"/>
      <circle class="pulse-dot" cx="14" cy="13" r="3.5" fill="${t.accentEmerald}"/>
      <text x="25" y="16.5" fill="${t.statusText}" font-family="${FONT_MONO}" font-size="10.5" font-weight="600" letter-spacing="0.8">${statusText}</text>

      <!-- Location with crisp vector pin -->
      ${renderIcon("pin", locX, 6, 14, t.textMuted)}
      <text x="${locX + 19}" y="16.5" fill="${t.textSecondary}" font-family="${FONT_MONO}" font-size="11.5">${location}</text>

      <!-- Name -->
      <text x="0" y="66" fill="${t.textPrimary}" font-family="${FONT_SANS}" font-size="35" font-weight="800" letter-spacing="-0.8">${fullName}</text>

      <!-- Combined Role -->
      <text x="0" y="96" fill="url(#hero-role-grad)" font-family="${FONT_SANS}" font-size="17" font-weight="700" letter-spacing="-0.15">${role}</text>

      <!-- Concise Tagline -->
      <text x="0" y="121" fill="${t.textSecondary}" font-family="${FONT_SANS}" font-size="13">${escapeXml(L.tagline)}</text>
    </g>

    <!-- Top-Right Dynamic Architecture Focus Card -->
    <g transform="translate(848, 40)">
      <rect width="316" height="126" rx="14" fill="${t.bgTile}" stroke="${t.border}" stroke-width="1"/>
      ${renderIcon("terminal", 16, 14, 14, t.accentCyan)}
      <text x="36" y="24.5" fill="${t.textMuted}" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="1.1">${escapeXml(L.archFocus)}</text>

      <rect x="${300 - liveBadgeW}" y="11" width="${liveBadgeW}" height="20" rx="10" fill="${t.statusBg}" stroke="${t.statusBorder}" stroke-width="1"/>
      <text x="${300 - liveBadgeW / 2}" y="24" text-anchor="middle" fill="${t.statusText}" font-family="${FONT_MONO}" font-size="9" font-weight="700" letter-spacing="0.7">${escapeXml(L.liveBadge)}</text>

      <line x1="16" y1="39" x2="300" y2="39" stroke="${t.border}" stroke-width="1"/>
      <text x="16" y="64" fill="${t.textPrimary}" font-family="${FONT_SANS}" font-size="15" font-weight="700">${focus}</text>

      ${topLangChips}

      <text x="16" y="115" fill="${t.textMuted}" font-family="${FONT_MONO}" font-size="10.5">github.com/${login}</text>
    </g>

    <!-- Section Divider -->
    <line x1="36" y1="184" x2="${width - 36}" y2="184" stroke="${t.border}" stroke-width="1"/>

    <!-- Live KPI Ribbon -->
    ${kpiCards}
  </g>

  <!-- Crisp Outer Border & Inner Top Highlight -->
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="18" stroke="${t.border}" stroke-width="1"/>
</svg>`;
}

module.exports = renderHero;
