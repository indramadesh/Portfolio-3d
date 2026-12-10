// Live public GitHub stats. Fails quietly (returns null) if GitHub is unreachable or rate-limited.
import { useEffect, useState } from "react";
import SITE from "../content.js";

export function githubUser() {
  const gh = SITE.social.find((s) => /github\.com\//i.test(s.url));
  return gh ? gh.url.replace(/\/+$/, "").split("/").pop() : null;
}

export default function useGitHub() {
  const [data, setData] = useState(null);
  useEffect(() => {
    const user = githubUser();
    if (!user) return;
    let alive = true;
    fetch(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=100`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((repos) => {
        if (!alive || !repos.length) return;
        const own = repos.filter((r) => !r.fork);
        setData({
          url: `https://github.com/${user}`,
          count: own.length,
          latest: own[0].name,
          latestAt: own[0].pushed_at,
          repos: own.slice(0, 6).map((r) => ({ name: r.name, url: r.html_url, language: r.language, pushedAt: r.pushed_at })),
        });
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  return data;
}

export function ago(iso) {
  const days = Math.round((Date.now() - new Date(iso).getTime()) / 864e5);
  if (days < 1) return "today";
  if (days < 2) return "yesterday";
  if (days < 31) return `${days} days ago`;
  const months = Math.round(days / 30.4);
  return months < 12 ? `${months} month${months > 1 ? "s" : ""} ago` : `${Math.round(months / 12)} year${months >= 24 ? "s" : ""} ago`;
}
