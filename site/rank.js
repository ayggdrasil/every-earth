// Most starred first. Works without a GitHub repository have no star count and come last. Only starred works get a place. Ties share a place.
export function ranked(works) {
  const list = works.slice().sort((a, b) => (b.stars ?? -1) - (a.stars ?? -1) || a.title.localeCompare(b.title));
  return list.map(w => ({ w, place: !w.stars ? null : 1 + list.filter(x => (x.stars ?? -1) > w.stars).length }));
}
export const top = works => works.reduce((m, w) => Math.max(m, w.stars ?? -1), -1);
