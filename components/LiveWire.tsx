import { cacheLife } from "next/cache";

type Repo = {
  name: string;
  html_url: string;
  language: string | null;
  pushed_at: string;
  fork: boolean;
  private: boolean;
};

const USER = "abhaysachan007";

async function wire() {
  "use cache";
  cacheLife("hours");
  try {
    const res = await fetch(
      `https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`,
      { headers: { accept: "application/vnd.github+json" } },
    );
    if (!res.ok) return null;
    const repos = ((await res.json()) as Repo[]).filter(
      (r) => !r.fork && !r.private,
    );
    const langs = new Map<string, number>();
    for (const r of repos)
      if (r.language) langs.set(r.language, (langs.get(r.language) ?? 0) + 1);
    return {
      count: repos.length,
      langs: [...langs].sort((a, b) => b[1] - a[1]).slice(0, 4),
      recent: repos.slice(0, 4).map((r) => ({
        name: r.name,
        url: r.html_url,
        lang: r.language,
        date: r.pushed_at.slice(0, 10),
      })),
      checked: new Date().toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}

export default async function LiveWire() {
  const w = await wire();
  // no wire, no panel: the static GitHub card beside it still carries the link
  if (!w) return null;
  return (
    <aside className="wire" aria-labelledby="wire-h">
      <p id="wire-h" className="wire-head cond">
        <span className="wire-dot" aria-hidden="true" /> The wire · live from
        GitHub
      </p>
      <dl className="wire-stats">
        <div>
          <dt className="cond">Public repos</dt>
          <dd>{w.count}</dd>
        </div>
        <div>
          <dt className="cond">Most used</dt>
          <dd className="wire-langs">
            {w.langs.map(([l, n]) => (
              <span key={l} className="chip">
                {l} · {n}
              </span>
            ))}
          </dd>
        </div>
      </dl>
      <p className="wire-sub cond">Latest pushes</p>
      <ul className="wire-list">
        {w.recent.map((r) => (
          <li key={r.name}>
            <a
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="link-draw"
            >
              {r.name}
            </a>
            <span className="wire-meta">
              {r.lang ?? "—"} · <time dateTime={r.date}>{r.date}</time>
            </span>
          </li>
        ))}
      </ul>
      <p className="wire-foot">Checked {w.checked}. Refreshes hourly.</p>
    </aside>
  );
}
