/**
 * Language & Architecture Intelligence Catalog
 * Official GitHub Linguist colors, architectural domain mapping, and Shields.io badge specs.
 * Supports automatic scaling for ANY new language detected across repositories.
 */

const LANGUAGE_CATALOG = {
  JavaScript: { color: "#F7DF1E", domain: "frontend", badge: "javascript", labelColor: "111827", textColor: "111827" },
  TypeScript: { color: "#3178C6", domain: "frontend", badge: "typescript" },
  Java: { color: "#ED8B00", domain: "backend", badge: "openjdk" },
  Python: { color: "#3776AB", domain: "backend", badge: "python" },
  Dart: { color: "#00B4AB", domain: "mobile", badge: "dart" },
  HTML: { color: "#E34F26", domain: "frontend", badge: "html5" },
  CSS: { color: "#264DE4", domain: "frontend", badge: "css3" },
  SCSS: { color: "#CC6699", domain: "frontend", badge: "sass" },
  Sass: { color: "#CC6699", domain: "frontend", badge: "sass" },
  SQL: { color: "#336791", domain: "database", badge: "postgresql" },
  PLpgSQL: { color: "#336791", domain: "database", badge: "postgresql" },
  TSQL: { color: "#CC2927", domain: "database", badge: "microsoftsqlserver" },
  "C#": { color: "#512BD4", domain: "backend", badge: "dotnet" },
  "C++": { color: "#00599C", domain: "backend", badge: "cplusplus" },
  C: { color: "#555555", domain: "backend", badge: "c" },
  Go: { color: "#00ADD8", domain: "backend", badge: "go" },
  Rust: { color: "#DEA584", domain: "backend", badge: "rust" },
  Kotlin: { color: "#7F52FF", domain: "mobile", badge: "kotlin" },
  Swift: { color: "#F05138", domain: "mobile", badge: "swift" },
  PHP: { color: "#777BB4", domain: "backend", badge: "php" },
  Ruby: { color: "#CC342D", domain: "backend", badge: "ruby" },
  Elixir: { color: "#6E4A7E", domain: "backend", badge: "elixir" },
  Scala: { color: "#DC322F", domain: "backend", badge: "scala" },
  Vue: { color: "#4FC08D", domain: "frontend", badge: "vuedotjs" },
  Svelte: { color: "#FF3E00", domain: "frontend", badge: "svelte" },
  Astro: { color: "#BC52EE", domain: "frontend", badge: "astro" },
  Shell: { color: "#89E051", domain: "devops", badge: "gnubash", textColor: "111827" },
  PowerShell: { color: "#012456", domain: "devops", badge: "powershell" },
  Dockerfile: { color: "#2496ED", domain: "devops", badge: "docker" },
  Makefile: { color: "#427819", domain: "devops", badge: "gnu" },
  HCL: { color: "#844FBA", domain: "devops", badge: "terraform" },
  YAML: { color: "#CB171E", domain: "devops", badge: "yaml" },
  "Jupyter Notebook": { color: "#DA5B0B", domain: "database", badge: "jupyter" },
  R: { color: "#276DC3", domain: "database", badge: "r" },
  Solidity: { color: "#6366F1", domain: "backend", badge: "solidity" },
  GraphQL: { color: "#E10098", domain: "backend", badge: "graphql" },
  Prisma: { color: "#2D3748", domain: "database", badge: "prisma" },
  Lua: { color: "#000080", domain: "backend", badge: "lua" },
  Zig: { color: "#F7A41D", domain: "backend", badge: "zig" },
  ObjectiveC: { color: "#438EFF", domain: "mobile", badge: "apple" },
  "Objective-C": { color: "#438EFF", domain: "mobile", badge: "apple" }
};

const FALLBACK_COLORS = [
  "#38BDF8", "#10B981", "#A855F7", "#F59E0B", "#EC4899",
  "#06B6D4", "#6366F1", "#14B8A6", "#F97316", "#84CC16"
];

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function getLanguageMeta(name) {
  if (LANGUAGE_CATALOG[name]) {
    return { name, ...LANGUAGE_CATALOG[name] };
  }
  const color = FALLBACK_COLORS[hashString(name) % FALLBACK_COLORS.length];
  return {
    name,
    color,
    domain: "backend",
    badge: null
  };
}

/**
 * Infers high-level architectural focus labels dynamically from detected languages & topics.
 */
function inferArchitectureProfile(languages, repos) {
  const domainScores = {
    backend: 0,
    frontend: 0,
    mobile: 0,
    database: 0,
    devops: 0
  };

  for (const lang of languages) {
    const meta = getLanguageMeta(lang.name);
    const weight = lang.rawPct || 1;
    domainScores[meta.domain] = (domainScores[meta.domain] || 0) + weight;
  }

  // Boost from repository topics if present
  const topicKeywords = {
    backend: ["spring", "spring-boot", "api", "rest", "microservices", "nodejs", "express", "nestjs", "fastapi", "django", "backend"],
    frontend: ["react", "nextjs", "vue", "angular", "tailwind", "frontend", "web", "ui"],
    mobile: ["flutter", "dart", "react-native", "android", "ios", "mobile"],
    database: ["postgres", "postgresql", "mysql", "mongodb", "redis", "sql", "prisma", "data", "ai", "ml"],
    devops: ["docker", "kubernetes", "ci-cd", "github-actions", "terraform", "aws", "devops", "automation"]
  };

  const discoveredTools = {
    backend: new Set(),
    frontend: new Set(),
    mobile: new Set(),
    database: new Set(),
    devops: new Set()
  };

  for (const lang of languages) {
    const meta = getLanguageMeta(lang.name);
    discoveredTools[meta.domain].add(lang.name);
  }

  for (const repo of repos) {
    const topics = Array.isArray(repo.topics) ? repo.topics : [];
    for (const topic of topics) {
      const lower = topic.toLowerCase();
      for (const [domain, keywords] of Object.entries(topicKeywords)) {
        if (keywords.some((kw) => lower.includes(kw))) {
          domainScores[domain] += 4;
          discoveredTools[domain].add(topic);
        }
      }
    }
  }

  const ranked = Object.entries(domainScores)
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([domain]) => domain);

  const labels = {
    en: {
      backend: "Backend APIs",
      frontend: "Full-Stack Web",
      mobile: "Mobile Apps",
      database: "Data Systems",
      devops: "DevOps & CI/CD"
    },
    pt: {
      backend: "APIs Backend",
      frontend: "Web Full-Stack",
      mobile: "Apps Mobile",
      database: "Dados & SQL",
      devops: "DevOps & CI/CD"
    }
  };

  const topTwo = ranked.slice(0, 2);
  const focusEn = topTwo.length
    ? topTwo.map((d) => labels.en[d]).join(" · ")
    : "Full-Stack & Systems";
  const focusPt = topTwo.length
    ? topTwo.map((d) => labels.pt[d]).join(" · ")
    : "Full-Stack & Sistemas";

  return {
    scores: domainScores,
    rankedDomains: ranked,
    focus: { en: focusEn, pt: focusPt },
    discoveredByDomain: {
      backend: Array.from(discoveredTools.backend),
      frontend: Array.from(discoveredTools.frontend),
      mobile: Array.from(discoveredTools.mobile),
      database: Array.from(discoveredTools.database),
      devops: Array.from(discoveredTools.devops)
    }
  };
}

module.exports = {
  LANGUAGE_CATALOG,
  getLanguageMeta,
  inferArchitectureProfile
};
