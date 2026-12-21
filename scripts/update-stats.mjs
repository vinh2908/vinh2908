import fs from "node:fs";
import path from "node:path";
import { generateAllSvgs } from "./generate-svgs.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const STATS_PATH = path.join(ROOT, "stats", "github-stats.json");
const USERNAME = "vinh2908";
const TOKEN = process.env.GITHUB_TOKEN?.trim() || "";

function headers() {
  const h = {
    "User-Agent": "NVINIO-GitHub-Profile-Updater",
    Accept: "application/vnd.github+json",
  };
  if (TOKEN) h.Authorization = `Bearer ${TOKEN}`;
  return h;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

function formatIctTimestamp(date = new Date()) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(",", "");
}

function computeLongestStreak(days) {
  let max = 0;
  let cur = 0;
  for (const d of days) {
    if (d.level > 0) {
      cur++;
      if (cur > max) max = cur;
    } else {
      cur = 0;
    }
  }
  return max;
}

async function fetchPublicCalendar() {
  const res = await fetch(`https://github.com/users/${USERNAME}/contributions`, {
    headers: { "User-Agent": "NVINIO-GitHub-Profile-Updater" },
  });
  if (!res.ok) return { total: 0, days: [] };
  const html = await res.text();
  const totalMatch = html.match(/([0-9,]+)\s+contributions/);
  const total = totalMatch ? Number(totalMatch[1].replace(/,/g, "")) : 0;
  const days = [];
  const rx = /data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="([0-4])"/g;
  let m;
  while ((m = rx.exec(html)) !== null) {
    days.push({ date: m[1], level: Number(m[2]) });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  return { total, days };
}

async function fetchGraphqlContributions() {
  if (!TOKEN) return null;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      ...headers(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: `
        query($login: String!) {
          user(login: $login) {
            contributionsCollection {
              totalCommitContributions
              totalPullRequestContributions
              contributionCalendar {
                totalContributions
                weeks {
                  contributionDays {
                    date
                    contributionCount
                    contributionLevel
                  }
                }
              }
            }
          }
        }
      `,
      variables: { login: USERNAME },
    }),
  });
  if (!res.ok) return null;
  const json = await res.json();
  const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) return null;
  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };
  const days = [];
  for (const w of cal.weeks || []) {
    for (const d of w.contributionDays || []) {
      days.push({ date: d.date, level: levelMap[d.contributionLevel] ?? (d.contributionCount > 0 ? 1 : 0) });
    }
  }
  return {
    totalContributions: cal.totalContributions ?? 0,
    days,
  };
}

async function main() {
  const [user, repos, events, pubCal, gqlCal] = await Promise.all([
    fetchJson(`https://api.github.com/users/${USERNAME}`),
    fetchJson(`https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=updated`),
    fetchJson(`https://api.github.com/users/${USERNAME}/events/public?per_page=100`).catch(() => []),
    fetchPublicCalendar().catch(() => ({ total: 0, days: [] })),
    fetchGraphqlContributions().catch(() => null),
  ]);

  const ownRepos = repos.filter((r) => !r.fork);
  const langBytesMap = {};

  for (const repo of ownRepos) {
    const langs = await fetchJson(`https://api.github.com/repos/${USERNAME}/${repo.name}/languages`).catch(() => ({}));
    for (const [k, v] of Object.entries(langs)) {
      langBytesMap[k] = (langBytesMap[k] || 0) + Number(v || 0);
    }
  }

  const totalBytes = Object.values(langBytesMap).reduce((a, b) => a + b, 0) || 1;
  const sorted = Object.entries(langBytesMap).sort((a, b) => b[1] - a[1]);
  const topFour = sorted.slice(0, 4).map(([name, bytes]) => ({
    name,
    bytes,
    pct: Number(((bytes / totalBytes) * 100).toFixed(1)),
  }));
  const otherBytes = sorted.slice(4).reduce((sum, [, b]) => sum + b, 0);
  const topLanguages = [...topFour];
  if (otherBytes > 0) {
    topLanguages.push({
      name: "Khác (Java/Kotlin...)",
      bytes: otherBytes,
      pct: Math.max(0.1, Number(((otherBytes / totalBytes) * 100).toFixed(1))),
    });
  }

  const pushEvents = events.filter((e) => e.type === "PushEvent");
  const recentPushCommits = pushEvents.reduce(
    (sum, pe) => sum + Number(pe.payload?.size || pe.payload?.commits?.length || 1),
    0
  );
  const recentActiveDays = new Set(
    events.map((e) => (e.created_at || "").slice(0, 10)).filter(Boolean)
  ).size;

  const calendarDays = (gqlCal?.days?.length ? gqlCal.days : pubCal.days) || [];
  const heatmap84 = calendarDays.slice(-84).map((d) => d.level);

  const stats = {
    login: user.login,
    name: user.name || "Nguyễn Văn Vinh",
    publicRepos: user.public_repos ?? repos.length,
    ownReposCount: ownRepos.length,
    forkCount: Math.max(0, repos.length - ownRepos.length),
    followers: user.followers ?? 0,
    totalStars: ownRepos.reduce((acc, r) => acc + (r.stargazers_count || 0), 0),
    publicContributions365: pubCal.total,
    totalContributions365: gqlCal?.totalContributions ?? pubCal.total,
    longestStreakDays: computeLongestStreak(calendarDays),
    recentPushCommits,
    recentActiveDays,
    totalBytes,
    topLanguages,
    heatmap84,
    updatedAtIct: `${formatIctTimestamp()} ICT`,
  };

  fs.mkdirSync(path.dirname(STATS_PATH), { recursive: true });
  fs.writeFileSync(STATS_PATH, JSON.stringify(stats, null, 2) + "\n", "utf8");
  generateAllSvgs(stats);
  console.log("Updated stats + SVGs cleanly:", stats.updatedAtIct);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
