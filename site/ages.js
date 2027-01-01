// Slices of time, first year and the year after the last. Wide in the deep past, narrower towards today.
export const ages = [[-10000, -3000], [-3000, -1000], [-1000, 1], [1, 500], [500, 1000], [1000, 1250], [1250, 1500], [1500, 1600], [1600, 1700], [1700, 1800], [1800, 1850], [1850, 1900], [1900, 1920], [1920, 1940], [1940, 1950], [1950, 1960], [1960, 1970], [1970, 1980], [1980, 1990], [1990, 2000], [2000, 2010], [2010, 2020]];
export const inAge = (w, a) => w.years[0] < a[1] && w.years[1] >= a[0];
// Years as people read them. There is no year 0, so -1000 to 1 reads as 1000 to 1 BC.
export function span([from, to], lang) {
  if (lang === 'ko') {
    const y = n => n < 0 ? `기원전 ${-n}` : `${n}`;
    return from === to ? y(from) + '년' : from < 0 && to < 0 ? `기원전 ${-from}~${-to}년` : `${y(from)}~${to < 1000 && from < 0 ? '서기 ' : ''}${to}년`;
  }
  const y = n => n < 0 ? `${-n} BC` : n < 1000 ? `AD ${n}` : `${n}`;
  return from === to ? y(from) : from < 0 && to < 0 ? `${-from} to ${-to} BC` : from > 0 && to < 1000 ? `AD ${from} to ${to}` : `${y(from)} to ${y(to)}`;
}
export const ageSpan = (a, lang) => span([a[0], a[1] === 1 ? -1 : a[1] - 1], lang);
