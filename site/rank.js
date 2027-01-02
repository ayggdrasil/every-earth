// What the public made of a work, in "stars". A view is a glance and playing is a visit, so each unit has its own exchange rate.
// Chosen by hand: 1 GitHub star = 1 upvote = 20 likes = 200 players = 2,000 views.
export const RATE = { points: 1, likes: 20, players: 200, views: 2000 };
export const score = w => (w.stars ?? 0) + (w.reaction ? w.reaction.count / RATE[w.reaction.unit] : 0);
// Best received first. Works nobody has counted come last and get no place. Ties share a place.
export function ranked(works) {
  const list = works.slice().sort((a, b) => score(b) - score(a) || a.title.localeCompare(b.title));
  return list.map(w => ({ w, place: !score(w) ? null : 1 + list.filter(x => score(x) > score(w)).length }));
}
export const top = works => works.reduce((m, w) => Math.max(m, score(w)), 0);
export const best = works => ranked(works)[0]?.w;
