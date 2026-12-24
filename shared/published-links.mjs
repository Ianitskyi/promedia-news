import { readFileSync } from "node:fs";

// A review file is not proof of publication. Keep validation of editorial references
// separate from the list of links that may appear on public pages.
export function publishedLinks() {
  const archive = JSON.parse(readFileSync(new URL("../archive/published-news.json", import.meta.url), "utf8"));
  return new Set(archive.items.filter(a => Date.parse(a.publishedAt) <= Date.now()).map(a => a.slug));
}

export function filterMentions(mapping, published) {
  for (const [key, list] of mapping) mapping.set(key, list.filter(a => published.has(a.slug)));
}

// Our own articles listed as a profile source stay hidden until they are published:
// a scheduled or on-hold article must not leak its headline or produce a 404 link.
export function publishedSources(sources, published) {
  return (sources || []).filter(s => {
    const m = String(s.url || "").match(/^https:\/\/news\.promedia\.report(?:\/(?:en|crh|de|pl|fr|ja))?\/article\/([^/?#]+)/);
    return !m || published.has(m[1]);
  });
}

// Co-mentions do not imply affiliation. Rank by the number of shared articles.
export function relatedProfiles(mentions, index, profiles, exclude) {
  const scores = new Map();
  for (const a of mentions) {
    for (const slug of new Set(index[a.slug] || [])) {
      if (slug !== exclude && profiles.has(slug)) scores.set(slug, (scores.get(slug) || 0) + 1);
    }
  }
  return [...scores].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).slice(0,5).map(([slug]) => profiles.get(slug));
}
