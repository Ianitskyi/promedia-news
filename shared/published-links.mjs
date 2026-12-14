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
