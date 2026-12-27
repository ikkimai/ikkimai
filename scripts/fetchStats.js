/**
 * Autonomous GitHub Profile Telemetry & Repository Synchronizer (`fetchStats.js`)
 *
 * - Full pagination across ALL owned repositories (public + private when PAT_TOKEN is configured).
 * - GraphQL integration for exact 12-month commits, private/restricted contributions, PRs, streaks,
 *   and 24-week contribution activity pulse.
 * - Accurate commit-history fallback across owned public repositories when running without PAT_TOKEN
 *   so the 24-week pulse chart reflects real commit activity instead of empty bars.
 * - Automatic detection of GitHub's default identicon so Hero renders a crisp geometric monogram
 *   until a real profile photo is uploaded.
 */

const fs = require("fs");
const path = require("path");
const https = require("https");
const { getLanguageMeta, inferArchitectureProfile } = require("./engine/languagesCatalog");

const ROOT_DIR = path.join(__dirname, "..");
const CONFIG_PATH = path.join(ROOT_DIR, "profile.config.json");
const DATA_PATH = path.join(ROOT_DIR, "api/github-data.json");

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
const USERNAME = process.env.GITHUB_USER || config.user.username || "ikkimai";
const PAT_TOKEN = process.env.PAT_TOKEN || "";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";
const ACTIVE_TOKEN = PAT_TOKEN || GITHUB_TOKEN || "";
const HAS_PAT = Boolean(PAT_TOKEN);

function httpsJsonRequest(options, bodyPayload = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let raw = "";
      res.on("data", (chunk) => (raw += chunk));
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(raw) });
          } catch (err) {
            reject(new Error(`Invalid JSON from ${options.path}: ${err.message}`));
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode} on ${options.path}: ${raw.slice(0, 300)}`));
        }
      });
    });
    req.on("error", reject);
    if (bodyPayload) {
      req.write(typeof bodyPayload === "string" ? bodyPayload : JSON.stringify(bodyPayload));
    }
    req.end();
  });
}

function getBase64Image(url) {
  return new Promise((resolve) => {
    if (!url) return resolve({ dataUri: "", byteLength: 0 });
    https
      .get(url, { headers: { "User-Agent": "ikkimai-profile-engine" } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return resolve(getBase64Image(res.headers.location));
        }
        const chunks = [];
        res.on("data", (d) => chunks.push(d));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          const contentType = res.headers["content-type"] || "image/png";
          resolve({
            dataUri: `data:${contentType};base64,${buf.toString("base64")}`,
            byteLength: buf.length
          });
        });
      })
      .on("error", () => resolve({ dataUri: "", byteLength: 0 }));
  });
}

function buildRestHeaders(token) {
  const headers = {
    "User-Agent": "ikkimai-profile-engine",
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function fetchAllOwnedRepos(headers) {
  const repos = [];
  let page = 1;

  const endpointBase = HAS_PAT
    ? "/user/repos?affiliation=owner&visibility=all&sort=pushed&per_page=100"
    : `/users/${USERNAME}/repos?type=owner&sort=pushed&per_page=100`;

  while (page <= 10) {
    const res = await httpsJsonRequest({
      hostname: "api.github.com",
      path: `${endpointBase}&page=${page}`,
      method: "GET",
      headers
    });

    const batch = Array.isArray(res.data) ? res.data : [];
    repos.push(...batch);
    if (batch.length < 100) break;
    page++;
  }

  return repos.filter((r) => !r.fork);
}

async function fetchGraphQLContributions(token) {
  if (!token) return null;

  const query = `
    query($login: String!) {
      user(login: $login) {
        followers { totalCount }
        repositories(ownerAffiliations: OWNER, isFork: false) {
          totalCount
        }
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
          totalPullRequestContributions
          totalIssueContributions
          totalRepositoryContributions
          contributionCalendar {
            totalContributions
            weeks {
              firstDay
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await httpsJsonRequest(
      {
        hostname: "api.github.com",
        path: "/graphql",
        method: "POST",
        headers: {
          "User-Agent": "ikkimai-profile-engine",
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      },
      { query, variables: { login: USERNAME } }
    );

    if (res.data.errors) {
      console.warn("[GraphQL Warn]", res.data.errors.map((e) => e.message).join("; "));
      return null;
    }
    return res.data.data?.user || null;
  } catch (err) {
    console.warn("[GraphQL Warn] Falling back to REST telemetry:", err.message);
    return null;
  }
}

function computeStreaksFromDayMap(dayCountsMap) {
  const dates = Object.keys(dayCountsMap).sort();
  if (dates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDays: 0 };
  }

  const activeDays = dates.filter((d) => dayCountsMap[d] > 0).length;

  let longestStreak = 0;
  let running = 0;
  let prevTime = null;
  const dayMs = 24 * 60 * 60 * 1000;

  for (const d of dates) {
    if (dayCountsMap[d] <= 0) continue;
    const t = new Date(`${d}T00:00:00Z`).getTime();
    if (prevTime !== null && Math.round((t - prevTime) / dayMs) === 1) {
      running++;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevTime = t;
  }

  // Current streak ending today or yesterday
  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayStr = new Date(Date.now() - dayMs).toISOString().slice(0, 10);
  let cursorTime = dayCountsMap[todayStr] > 0
    ? new Date(`${todayStr}T00:00:00Z`).getTime()
    : dayCountsMap[yesterdayStr] > 0
      ? new Date(`${yesterdayStr}T00:00:00Z`).getTime()
      : null;

  let currentStreak = 0;
  while (cursorTime !== null) {
    const key = new Date(cursorTime).toISOString().slice(0, 10);
    if (dayCountsMap[key] > 0) {
      currentStreak++;
      cursorTime -= dayMs;
    } else {
      break;
    }
  }

  return { currentStreak, longestStreak, activeDays };
}

function computeStreaksAndPulse(calendar) {
  const weeks = calendar?.weeks || [];
  const dayMap = {};

  for (const w of weeks) {
    for (const d of w.contributionDays || []) {
      if (d.contributionCount > 0) {
        dayMap[d.date] = (dayMap[d.date] || 0) + d.contributionCount;
      }
    }
  }

  const streaks = computeStreaksFromDayMap(dayMap);
  const recentWeeks = weeks.slice(-24).map((w) => ({
    weekStart: w.firstDay,
    count: (w.contributionDays || []).reduce((sum, d) => sum + d.contributionCount, 0)
  }));

  return { ...streaks, weeklyPulse: recentWeeks };
}

async function fetchPublicFallbackActivity(headers, repos) {
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const weeklyBuckets = new Array(24).fill(0);
  const dayCounts = {};
  let totalCommitSum = 0;

  // Fetch commit counts AND recent commit timestamps from each owned public repo
  for (const repo of repos.slice(0, 10)) {
    try {
      // 1) Total commit count via per_page=1 Link header
      const countRes = await httpsJsonRequest({
        hostname: "api.github.com",
        path: `/repos/${repo.owner.login}/${repo.name}/commits?per_page=1`,
        method: "GET",
        headers
      });
      const link = countRes.headers.link || "";
      const match = link.match(/page=(\d+)>; rel="last"/);
      if (match) {
        totalCommitSum += parseInt(match[1], 10);
      } else if (Array.isArray(countRes.data)) {
        totalCommitSum += countRes.data.length;
      }

      // 2) Recent 100 commits with real dates for the 24-week pulse chart
      const listRes = await httpsJsonRequest({
        hostname: "api.github.com",
        path: `/repos/${repo.owner.login}/${repo.name}/commits?per_page=100`,
        method: "GET",
        headers
      });

      const commits = Array.isArray(listRes.data) ? listRes.data : [];
      for (const c of commits) {
        const isoDate = c.commit?.author?.date || c.commit?.committer?.date;
        if (!isoDate) continue;
        const ts = new Date(isoDate).getTime();
        if (Number.isNaN(ts)) continue;

        const dayKey = isoDate.slice(0, 10);
        dayCounts[dayKey] = (dayCounts[dayKey] || 0) + 1;

        const ageWeeks = Math.floor((now - ts) / weekMs);
        if (ageWeeks >= 0 && ageWeeks < 24) {
          weeklyBuckets[23 - ageWeeks] += 1;
        }
      }
    } catch {
      // Empty repo or rate limit
    }
  }

  const streaks = computeStreaksFromDayMap(dayCounts);
  const weeklyPulse = weeklyBuckets.map((count, idx) => ({
    weekStart: new Date(now - (23 - idx) * weekMs).toISOString().slice(0, 10),
    count
  }));

  return {
    totalCommits: totalCommitSum,
    totalContributions: totalCommitSum,
    restrictedContributions: 0,
    totalPRs: 0,
    ...streaks,
    weeklyPulse
  };
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

async function syncGitHubProfile() {
  console.log(
    `[Sync Engine] Synchronizing GitHub telemetry for @${USERNAME} (PAT mode: ${HAS_PAT ? "ON · Public+Private" : "OFF · Public Fallback"})`
  );
  const headers = buildRestHeaders(ACTIVE_TOKEN);

  try {
    const userEndpoint = HAS_PAT ? "/user" : `/users/${USERNAME}`;
    const userRes = await httpsJsonRequest({
      hostname: "api.github.com",
      path: userEndpoint,
      method: "GET",
      headers
    });
    const ghUser = userRes.data;
    const avatarInfo = await getBase64Image(ghUser.avatar_url);
    // GitHub default identicons are tiny PNGs (usually < 4.5KB)
    const avatarIsIdenticon = !avatarInfo.dataUri || avatarInfo.byteLength < 4500;

    const allRepos = await fetchAllOwnedRepos(headers);
    const publicRepos = allRepos.filter((r) => !r.private);
    const privateRepos = allRepos.filter((r) => r.private);

    const langBytesMap = {};
    let totalBytes = 0;
    let totalStars = 0;
    let totalForks = 0;

    for (const repo of allRepos) {
      totalStars += repo.stargazers_count || 0;
      totalForks += repo.forks_count || 0;

      try {
        const langRes = await httpsJsonRequest({
          hostname: "api.github.com",
          path: `/repos/${repo.owner.login}/${repo.name}/languages`,
          method: "GET",
          headers
        });

        for (const [langName, bytes] of Object.entries(langRes.data || {})) {
          if (bytes > 0) {
            langBytesMap[langName] = (langBytesMap[langName] || 0) + bytes;
            totalBytes += bytes;
          }
        }
      } catch (err) {
        console.warn(`[Sync Warn] Could not read languages for ${repo.name}: ${err.message}`);
      }
    }

    const minPct = config.sync?.minLanguagePercent ?? 0.1;
    const languages = Object.entries(langBytesMap)
      .map(([name, bytes]) => {
        const meta = getLanguageMeta(name);
        const rawPct = totalBytes > 0 ? (bytes / totalBytes) * 100 : 0;
        return {
          name,
          bytes,
          formattedBytes: formatBytes(bytes),
          rawPct,
          pct: `${rawPct.toFixed(1)}%`,
          color: meta.color,
          domain: meta.domain,
          badge: meta.badge
        };
      })
      .filter((l) => l.rawPct >= minPct)
      .sort((a, b) => b.bytes - a.bytes);

    let activity = null;
    const gqlUser = await fetchGraphQLContributions(ACTIVE_TOKEN);

    if (gqlUser?.contributionsCollection) {
      const cc = gqlUser.contributionsCollection;
      const calendar = cc.contributionCalendar;
      const streakStats = computeStreaksAndPulse(calendar);

      activity = {
        mode: HAS_PAT ? "graphql-full" : "graphql-public",
        totalCommits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
        publicCommits: cc.totalCommitContributions || 0,
        restrictedContributions: cc.restrictedContributionsCount || 0,
        totalContributions: calendar?.totalContributions || 0,
        totalPRs: cc.totalPullRequestContributions || 0,
        totalIssues: cc.totalIssueContributions || 0,
        ...streakStats
      };
    } else {
      const fallback = await fetchPublicFallbackActivity(headers, publicRepos);
      activity = {
        mode: "rest-public-fallback",
        ...fallback
      };
    }

    const showPrivateNames = Boolean(config.sync?.showPrivateRepoNames);
    const visibleRepos = showPrivateNames ? allRepos : publicRepos;
    const overrides = config.featuredOverrides || {};

    const showcaseRepos = visibleRepos
      .map((repo) => {
        const custom = overrides[repo.name] || null;
        return {
          name: repo.name,
          url: repo.html_url,
          homepage: repo.homepage || "",
          description: repo.description || "",
          language: repo.language || "Multi-stack",
          languageColor: getLanguageMeta(repo.language || "Multi-stack").color,
          topics: Array.isArray(repo.topics) ? repo.topics : [],
          stars: repo.stargazers_count || 0,
          forks: repo.forks_count || 0,
          pushedAt: repo.pushed_at,
          updatedAt: repo.updated_at,
          isPrivate: Boolean(repo.private),
          isProfileRepo: repo.name.toLowerCase() === USERNAME.toLowerCase(),
          priority: custom?.priority ?? 99,
          custom
        };
      })
      .sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        if (b.stars !== a.stars) return b.stars - a.stars;
        return new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime();
      });

    const architecture = inferArchitectureProfile(languages, allRepos);

    const payload = {
      meta: {
        engine: "ikkimai Autonomous Profile Engine v3.1",
        syncedAt: new Date().toISOString(),
        patEnabled: HAS_PAT,
        activityMode: activity.mode
      },
      user: {
        login: ghUser.login || USERNAME,
        name: config.user.name || ghUser.name || "Nicolas Maial",
        shortName: config.user.shortName || "Nicolas Maial",
        location:
          (typeof config.user.location === "object" ? config.user.location.en : config.user.location) ||
          ghUser.location ||
          "Santo André, SP · Brazil",
        githubUrl: ghUser.html_url || config.contact.github,
        avatarBase64: avatarInfo.dataUri || "",
        avatarIsIdenticon,
        followers: ghUser.followers || 0
      },
      stats: {
        totalRepos: allRepos.length,
        publicRepos: publicRepos.length,
        privateRepos: privateRepos.length,
        totalStars,
        totalForks,
        languagesCount: languages.length,
        totalBytes,
        totalCodeSize: formatBytes(totalBytes),
        totalCommits: activity.totalCommits,
        totalContributions: activity.totalContributions,
        restrictedContributions: activity.restrictedContributions || 0,
        totalPRs: activity.totalPRs || 0,
        currentStreak: activity.currentStreak,
        longestStreak: activity.longestStreak,
        activeDays: activity.activeDays
      },
      architecture,
      languages,
      weeklyPulse: activity.weeklyPulse || [],
      repositories: showcaseRepos
    };

    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify(payload, null, 2), "utf8");

    console.log(
      `[Sync Engine] Done! Repos: ${payload.stats.totalRepos} (${payload.stats.publicRepos} pub, ${payload.stats.privateRepos} priv) | Languages: ${languages.length} | Commits: ${payload.stats.totalCommits} | Active Days: ${payload.stats.activeDays} | Identicon: ${avatarIsIdenticon}`
    );
  } catch (err) {
    console.error("[Sync Engine Error]:", err.message);
    process.exitCode = 1;
  }
}

syncGitHubProfile();
