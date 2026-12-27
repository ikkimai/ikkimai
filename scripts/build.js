/**
 * Autonomous GitHub Profile Build Orchestrator (`build.js`)
 *
 * Compiles:
 * - 12 Adaptive SVGs (Hero, Telemetry, Languages × Dark/Light × EN/PT-BR)
 * - README.md (English primary profile)
 * - README.pt-BR.md (Portuguese localized profile)
 *
 * Scales dynamically as new repositories, commits, and programming languages appear.
 */

const fs = require("fs");
const path = require("path");

const renderHero = require("./engine/renderHero");
const renderTelemetry = require("./engine/renderTelemetry");
const renderLanguages = require("./engine/renderLanguages");
const { getLanguageMeta } = require("./engine/languagesCatalog");
const { formatSyncDate } = require("./engine/themes");

const ROOT_DIR = path.join(__dirname, "..");
const CONFIG_PATH = path.join(ROOT_DIR, "profile.config.json");
const DATA_PATH = path.join(ROOT_DIR, "api/github-data.json");
const ASSETS_DIR = path.join(ROOT_DIR, "assets");

function loadJSON(filepath) {
  if (!fs.existsSync(filepath)) return null;
  return JSON.parse(fs.readFileSync(filepath, "utf8"));
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function mergeUnique(baseList = [], discoveredList = []) {
  const aliases = {
    html: "html5",
    css: "css3",
    dockerfile: "docker"
  };
  const seen = new Set();
  const result = [];
  for (const item of [...baseList, ...discoveredList]) {
    const normalized = String(item || "").trim();
    if (!normalized) continue;
    const rawKey = normalized.toLowerCase();
    const key = aliases[rawKey] || rawKey;
    const alreadyCovered = Array.from(seen).some(
      (existing) =>
        existing === key ||
        existing.startsWith(`${key} `) ||
        existing.startsWith(`${key}(`) ||
        key.startsWith(`${existing} `)
    );
    if (!alreadyCovered) {
      seen.add(key);
      result.push(normalized);
    }
  }
  return result;
}

function buildPictureBlock(baseName, altText) {
  return `<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/${baseName}-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/${baseName}-light.svg">
    <img alt="${escapeHtml(altText)}" src="assets/${baseName}-dark.svg" width="100%">
  </picture>
</p>`;
}

function buildContactBadges(contact, lang) {
  const badges = [];
  if (contact.linkedin) {
    badges.push(
      `  <a href="${contact.linkedin}"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" /></a>`
    );
  }
  if (contact.email) {
    badges.push(
      `  <a href="mailto:${contact.email}"><img src="https://img.shields.io/badge/Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Email" /></a>`
    );
  }
  if (contact.whatsapp) {
    const waLabel = lang === "pt" ? "WhatsApp" : "WhatsApp";
    badges.push(
      `  <a href="https://wa.me/${contact.whatsapp}"><img src="https://img.shields.io/badge/${waLabel}-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp" /></a>`
    );
  }
  if (contact.github) {
    const repoLabel = lang === "pt" ? "Reposit%C3%B3rios" : "Repositories";
    badges.push(
      `  <a href="${contact.github}?tab=repositories"><img src="https://img.shields.io/badge/${repoLabel}-111827?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repositories" /></a>`
    );
  }
  if (contact.portfolio) {
    const portLabel = lang === "pt" ? "Portf%C3%B3lio" : "Portfolio";
    badges.push(
      `  <a href="${contact.portfolio}"><img src="https://img.shields.io/badge/${portLabel}-4F46E5?style=for-the-badge&logo=vercel&logoColor=white" alt="Portfolio" /></a>`
    );
  }
  return `<p align="center">\n${badges.join("\n")}\n</p>`;
}

function buildDynamicLanguageBadges(languages) {
  if (!Array.isArray(languages) || languages.length === 0) return "";
  const badges = languages.map((item) => {
    const meta = getLanguageMeta(item.name);
    const hex = (item.color || meta.color || "#38BDF8").replace("#", "");
    const label = encodeURIComponent(item.name);
    const logoColor = meta.textColor || "white";
    const logoPart = meta.badge ? `&logo=${encodeURIComponent(meta.badge)}&logoColor=${logoColor}` : "";
    return `  <img src="https://img.shields.io/badge/${label}-${hex}?style=flat-square${logoPart}" alt="${escapeHtml(item.name)}" />`;
  });
  return `<p align="center">\n${badges.join("\n")}\n</p>`;
}

function formatRepoDate(isoStr, lang) {
  if (!isoStr) return "—";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "—";
  const monthsEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthsPt = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const m = (lang === "pt" ? monthsPt : monthsEn)[d.getUTCMonth()];
  return `${m} ${d.getUTCFullYear()}`;
}

function buildShowcaseTable(config, data, lang) {
  const maxRepos = config.sync?.maxShowcaseRepos || 8;
  const allPublic = Array.isArray(data.repositories) ? data.repositories : [];
  const displayed = allPublic.slice(0, maxRepos);

  const headers =
    lang === "pt"
      ? ["Projeto", "Stack & Domínio", "Resumo Arquitetural", "Atividade"]
      : ["Project", "Stack & Domain", "Architectural Summary", "Activity"];

  if (displayed.length === 0) {
    return lang === "pt"
      ? "_Sincronizando repositórios públicos..._"
      : "_Synchronizing public repositories..._";
  }

  const rows = displayed
    .map((repo) => {
      const custom = repo.custom || null;
      const stackText = custom?.stack
        ? custom.stack
        : [repo.language, ...(repo.topics || []).slice(0, 2)].filter(Boolean).join(" · ");

      const categoryText = custom?.category?.[lang] || custom?.category?.en || "";
      const summaryText =
        custom?.summary?.[lang] ||
        custom?.summary?.en ||
        repo.description ||
        (lang === "pt"
          ? `Repositório desenvolvido em ${repo.language} mantido por ${config.user.shortName}.`
          : `${repo.language} codebase designed and maintained by ${config.user.shortName}.`);

      const liveLink = repo.homepage ? ` · <a href="${repo.homepage}">Live ↗</a>` : "";
      const starBadge = repo.stars > 0 ? `★ ${repo.stars} · ` : "";
      const updated = formatRepoDate(repo.pushedAt, lang);
      const activityCell = `${starBadge}<code>${updated}</code>`;

      return `    <tr>
      <td><b><a href="${repo.url}">${escapeHtml(repo.name)}</a></b>${liveLink}${categoryText ? `<br><sub>${escapeHtml(categoryText)}</sub>` : ""}</td>
      <td><code>${escapeHtml(stackText)}</code></td>
      <td>${escapeHtml(summaryText)}</td>
      <td align="center">${activityCell}</td>
    </tr>`;
    })
    .join("\n");

  const privateCount = data.stats?.privateRepos || 0;
  const privateNote =
    privateCount > 0
      ? lang === "pt"
        ? `\n\n> 🔒 **+${privateCount} repositórios privados** também alimentam automaticamente as métricas de commits, linguagens e arquitetura acima.`
        : `\n\n> 🔒 **+${privateCount} private repositories** also automatically contribute to the live commit, language, and architecture telemetry above.`
      : "";

  const moreNote =
    allPublic.length > maxRepos
      ? lang === "pt"
        ? `\n\n<p align="right"><a href="${config.contact.github}?tab=repositories">Ver todos os ${allPublic.length} repositórios públicos →</a></p>`
        : `\n\n<p align="right"><a href="${config.contact.github}?tab=repositories">Explore all ${allPublic.length} public repositories →</a></p>`
      : "";

  return `<table>
  <thead>
    <tr>
      <th align="left">${headers[0]}</th>
      <th align="left">${headers[1]}</th>
      <th align="left">${headers[2]}</th>
      <th align="center">${headers[3]}</th>
    </tr>
  </thead>
  <tbody>
${rows}
  </tbody>
</table>${privateNote}${moreNote}`;
}

function buildReadme(config, data, lang) {
  const isPt = lang === "pt";
  const discovered = data.architecture?.discoveredByDomain || {};
  const core = config.coreStack || {};

  const backendStack = mergeUnique(core.backend, discovered.backend);
  const frontendStack = mergeUnique(core.frontend, discovered.frontend);
  const mobileStack = mergeUnique(core.mobile, discovered.mobile);
  const databaseStack = mergeUnique(core.database, discovered.database);
  const devopsStack = mergeUnique(core.devops, discovered.devops);

  const switcher = isPt
    ? `<p align="right">\n  <a href="README.md">🇺🇸 English</a> &nbsp;|&nbsp; <strong>🇧🇷 Português</strong>\n</p>`
    : `<p align="right">\n  <strong>🇺🇸 English</strong> &nbsp;|&nbsp; <a href="README.pt-BR.md">🇧🇷 Português</a>\n</p>`;

  const heroBlock = buildPictureBlock(
    `hero-${lang}`,
    `${config.user.name} — ${config.user.role[lang]}`
  );
  const contactBlock = buildContactBadges(config.contact, lang);
  const telemetryBlock = buildPictureBlock(
    `telemetry-${lang}`,
    isPt ? "Telemetria de Engenharia em Tempo Real" : "Real-Time Engineering Telemetry"
  );
  const languagesBlock = buildPictureBlock(
    `languages-${lang}`,
    isPt ? "Espectro Completo de Linguagens" : "Complete Language Spectrum"
  );
  const langBadgesBlock = buildDynamicLanguageBadges(data.languages);
  const showcaseTable = buildShowcaseTable(config, data, lang);

  const highlights = (config.user.highlights[lang] || [])
    .map((h) => `- ${h.icon} **${h.label}:** ${h.text}`)
    .join("\n");

  const syncStamp = formatSyncDate(data.meta?.syncedAt, lang);
  const archFocus = data.architecture?.focus?.[lang] || "Full-Stack & Systems";

  const copy = isPt
    ? {
        aboutTitle: "Sobre Mim",
        telemetryTitle: "Telemetria ao Vivo & Todas as Linguagens",
        telemetryCaption:
          "Sincronizado automaticamente com o GitHub — sempre que um novo repositório, commit ou linguagem surge, os painéis abaixo escalam e se atualizam sozinhos.",
        stackTitle: "Ecossistema Técnico & Arquitetura",
        stackSubtitle: `Foco arquitetural atual detectado: <b>${escapeHtml(archFocus)}</b>`,
        colBackend: "⚙️ Backend & Arquitetura de Sistemas",
        colFrontend: "🌐 Frontend, Web & Mobile",
        colData: "🗄️ Dados & Persistência",
        colDevops: "🚀 DevOps, Automação & Qualidade",
        projectsTitle: "Vitrine de Projetos (Auto-Sincronizada)",
        projectsIntro:
          "Visão direta dos principais projetos públicos — sem precisar abrir repositório por repositório. Novos repositórios criados no GitHub aparecem aqui automaticamente.",
        connectTitle: "Vamos Conversar",
        connectText: `Aberto a oportunidades como **Engenheiro de Software Full-Stack / Backend / Arquiteto de Sistemas** e projetos desafiadores. Fique à vontade para chamar no [LinkedIn](${config.contact.linkedin}), [WhatsApp (${config.contact.whatsappDisplay})](https://wa.me/${config.contact.whatsapp}) ou por [e-mail](mailto:${config.contact.email}).`,
        footerLine1: "Perfil autônomo gerado por engine SVG própria em Node.js + GitHub Actions (zero dependências externas de gráficos).",
        footerLine2: `Última sincronização automática: ${syncStamp}`
      }
    : {
        aboutTitle: "Executive Overview",
        telemetryTitle: "Live Engineering Telemetry & All Languages",
        telemetryCaption:
          "Automatically synced with GitHub — whenever a new repository, commit, or programming language appears, the dashboards below scale and update themselves.",
        stackTitle: "Technical Ecosystem & Architecture",
        stackSubtitle: `Current auto-detected architectural focus: <b>${escapeHtml(archFocus)}</b>`,
        colBackend: "⚙️ Backend & Systems Architecture",
        colFrontend: "🌐 Frontend, Web & Mobile",
        colData: "🗄️ Data & Persistence",
        colDevops: "🚀 DevOps, Automation & Quality",
        projectsTitle: "Project Showcase (Auto-Synced)",
        projectsIntro:
          "A high-level view of key public repositories so you can understand my architecture and engineering style in seconds. Newly created GitHub repositories are indexed here automatically.",
        connectTitle: "Let's Connect",
        connectText: `Open to **Full-Stack Software Engineering, Backend, and Systems Architecture** opportunities. Reach out via [LinkedIn](${config.contact.linkedin}), [WhatsApp (${config.contact.whatsappDisplay})](https://wa.me/${config.contact.whatsapp}), or [Email](mailto:${config.contact.email}).`,
        footerLine1: "Autonomous living profile powered by a custom zero-dependency Node.js SVG engine & GitHub Actions.",
        footerLine2: `Last automatic sync: ${syncStamp}`
      };

  const frontendAndMobile = mergeUnique(frontendStack, mobileStack);

  return `${switcher}

${heroBlock}

${contactBlock}

---

### 💡 ${copy.aboutTitle}

${config.user.bio[lang]}

${highlights}

---

### 📊 ${copy.telemetryTitle}

<sub>${copy.telemetryCaption}</sub>

${telemetryBlock}

${languagesBlock}

${langBadgesBlock}

---

### 🧩 ${copy.stackTitle}

<sub>${copy.stackSubtitle}</sub>

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>${copy.colBackend}</h4>
      <p>${backendStack.map((item) => `<code>${escapeHtml(item)}</code>`).join(" · ")}</p>
    </td>
    <td width="50%" valign="top">
      <h4>${copy.colFrontend}</h4>
      <p>${frontendAndMobile.map((item) => `<code>${escapeHtml(item)}</code>`).join(" · ")}</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>${copy.colData}</h4>
      <p>${databaseStack.map((item) => `<code>${escapeHtml(item)}</code>`).join(" · ")}</p>
    </td>
    <td width="50%" valign="top">
      <h4>${copy.colDevops}</h4>
      <p>${devopsStack.map((item) => `<code>${escapeHtml(item)}</code>`).join(" · ")}</p>
    </td>
  </tr>
</table>

---

### 🚀 ${copy.projectsTitle}

${copy.projectsIntro}

${showcaseTable}

---

### 🤝 ${copy.connectTitle}

${copy.connectText}

---

<p align="center">
  <sub>⚡ ${copy.footerLine1}<br>${copy.footerLine2}</sub>
</p>
`;
}

function build() {
  console.log("=========================================================");
  console.log("  IKKIMAI // AUTONOMOUS PROFILE VECTOR ENGINE BUILD v3   ");
  console.log("=========================================================");

  const config = loadJSON(CONFIG_PATH);
  const data = loadJSON(DATA_PATH);

  if (!config) {
    throw new Error(`Missing configuration file: ${CONFIG_PATH}`);
  }
  if (!data) {
    throw new Error(`Missing synced telemetry data: ${DATA_PATH}. Run 'npm run fetch' first.`);
  }

  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  const locales = ["en", "pt"];
  const themes = ["dark", "light"];

  for (const lang of locales) {
    for (const themeName of themes) {
      const heroSvg = renderHero({ config, data, themeName, lang });
      fs.writeFileSync(path.join(ASSETS_DIR, `hero-${lang}-${themeName}.svg`), heroSvg, "utf8");

      const telemetrySvg = renderTelemetry({ data, themeName, lang });
      fs.writeFileSync(path.join(ASSETS_DIR, `telemetry-${lang}-${themeName}.svg`), telemetrySvg, "utf8");

      const languagesSvg = renderLanguages({ data, themeName, lang });
      fs.writeFileSync(path.join(ASSETS_DIR, `languages-${lang}-${themeName}.svg`), languagesSvg, "utf8");
    }
  }
  console.log("[Build] Rendered 12 adaptive Dark/Light & EN/PT-BR SVGs into assets/.");

  const readmeEn = buildReadme(config, data, "en");
  const readmePt = buildReadme(config, data, "pt");

  fs.writeFileSync(path.join(ROOT_DIR, "README.md"), readmeEn, "utf8");
  fs.writeFileSync(path.join(ROOT_DIR, "README.pt-BR.md"), readmePt, "utf8");

  console.log(`[Build] Generated README.md (${(readmeEn.length / 1024).toFixed(2)} KB)`);
  console.log(`[Build] Generated README.pt-BR.md (${(readmePt.length / 1024).toFixed(2)} KB)`);
  console.log("=========================================================");
}

module.exports = build;

if (require.main === module) {
  build();
}
