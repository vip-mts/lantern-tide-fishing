// The fish of Lantern Tide: twelve original species, each with a home water,
// a favourite hour, a depth it cruises at, and a temperament on the line.
// The bite table, the catch card and the log book all read from this one list,
// so what the game tells you about a fish is always what the fish does.

export const SPECIES = [
  { id: 'minnow',    name: 'Ember Minnow',    latin: 'Phoxinus lucis',    rarity: 'common',   spots: ['shallows'],            hours: [0, 1, 2, 3], depth: 0.18, kg: [0.05, 0.22], price: 4,   fight: 0.25, body: '#e8a33d', belly: '#f7dc9a', fin: '#c96a1e', pattern: 'stripe',  blurb: 'A thumb of sunrise that schools around the reeds.' },
  { id: 'perch',     name: 'Reed Perch',      latin: 'Perca arundinis',   rarity: 'common',   spots: ['shallows', 'pier'],    hours: [0, 1, 2],    depth: 0.34, kg: [0.2, 0.9],   price: 9,   fight: 0.4,  body: '#7fa653', belly: '#e9e4b8', fin: '#d96f32', pattern: 'bars',    blurb: 'Striped, spiny, and forever first to the bait.' },
  { id: 'dace',      name: 'Silver Dace',     latin: 'Leuciscus argenteus', rarity: 'common', spots: ['pier', 'shallows'],    hours: [1, 2, 3],    depth: 0.28, kg: [0.15, 0.6],  price: 8,   fight: 0.35, body: '#b9c9cf', belly: '#f2f5f2', fin: '#7d97a3', pattern: 'plain',   blurb: 'A quick flash of tin under the pier boards.' },
  { id: 'carp',      name: 'Honey Carp',      latin: 'Cyprinus melleus',  rarity: 'uncommon', spots: ['shallows', 'pier'],    hours: [1, 2],       depth: 0.55, kg: [0.8, 3.4],   price: 22,  fight: 0.55, body: '#c98f3a', belly: '#efd9a0', fin: '#a86a24', pattern: 'scales',  blurb: 'Slow, golden, and stronger than it looks.' },
  { id: 'pike',      name: 'Glass Pike',      latin: 'Esox vitreus',      rarity: 'uncommon', spots: ['shallows', 'channel'], hours: [0, 3],       depth: 0.42, kg: [1.2, 4.6],   price: 34,  fight: 0.75, body: '#5f7d5a', belly: '#d8e2c4', fin: '#46603f', pattern: 'spots',   blurb: 'An ambush with teeth; it strikes at dawn and dusk.' },
  { id: 'trout',     name: 'Lantern Trout',   latin: 'Salmo lucerna',     rarity: 'uncommon', spots: ['pier', 'channel'],     hours: [0, 1, 3],    depth: 0.38, kg: [0.5, 2.2],   price: 30,  fight: 0.65, body: '#8a6f8e', belly: '#f0d9c8', fin: '#e07840', pattern: 'speckle', blurb: 'Its flank carries a row of lit windows.' },
  { id: 'bream',     name: 'Moon Bream',      latin: 'Abramis lunae',     rarity: 'uncommon', spots: ['pier'],                hours: [2, 3],       depth: 0.62, kg: [0.6, 2.6],   price: 26,  fight: 0.5,  body: '#93a7b8', belly: '#eef2f4', fin: '#5f7d94', pattern: 'scales',  blurb: 'A pale coin that turns toward the evening.' },
  { id: 'catfish',   name: 'Mud Catfish',     latin: 'Silurus lutum',     rarity: 'rare',     spots: ['channel', 'pier'],     hours: [3],          depth: 0.85, kg: [2.5, 9.5],   price: 58,  fight: 0.85, body: '#5c5a6e', belly: '#b9b4c4', fin: '#403e52', pattern: 'plain',   blurb: 'Whiskers in the dark water, patient as mud.' },
  { id: 'eel',       name: 'Ribbon Eel',      latin: 'Anguilla taenia',   rarity: 'rare',     spots: ['channel'],             hours: [3, 0],       depth: 0.72, kg: [0.7, 2.8],   price: 64,  fight: 0.8,  body: '#3f6e63', belly: '#a8c8b0', fin: '#2c4f46', pattern: 'ribbon',  blurb: 'It ties itself in knots around your line.' },
  { id: 'koi',       name: 'Empress Koi',     latin: 'Cyprinus imperatrix', rarity: 'rare',   spots: ['shallows'],            hours: [1],          depth: 0.3,  kg: [1.5, 5.0],   price: 120, fight: 0.6,  body: '#f2ede2', belly: '#ffffff', fin: '#d94f30', pattern: 'patch',   blurb: 'White silk, red seals. The shallows keep one.' },
  { id: 'sturgeon',  name: 'Bell Sturgeon',   latin: 'Acipenser campanae', rarity: 'epic',    spots: ['channel'],             hours: [2, 3],       depth: 0.92, kg: [6, 18],      price: 190, fight: 1.0,  body: '#6e7f8c', belly: '#cfd8dc', fin: '#4a5a66', pattern: 'plates',  blurb: 'Armoured, ancient, and it rings when it rolls.' },
  { id: 'lanternfish', name: 'The Lanternfish', latin: 'Myctophum lucernae', rarity: 'legendary', spots: ['channel', 'pier'], hours: [3],        depth: 0.8,  kg: [1.0, 3.0],   price: 400, fight: 0.9,  body: '#2c3e63', belly: '#7fd4c9', fin: '#ffd76a', pattern: 'glow',    blurb: 'It carries its own light into the deepest hour.' },
];

export const RARITY_STYLE = {
  common:    { label: 'Common',    color: '#9db8a4' },
  uncommon:  { label: 'Uncommon',  color: '#6fc3df' },
  rare:      { label: 'Rare',      color: '#b48ce8' },
  epic:      { label: 'Epic',      color: '#f0a13c' },
  legendary: { label: 'Legendary', color: '#ffd76a' },
};

// How likely each species is to take the bait, given where and when you cast,
// how deep the bait settled, and what lure is tied on. Reading the water —
// spot, hour and depth together — is the whole skill of the cast.
export function biteWeights(spotId, hourIndex, baitDepth, lure) {
  return SPECIES.map((fish) => {
    let weight = { common: 30, uncommon: 16, rare: 6, epic: 2.2, legendary: 0.7 }[fish.rarity];
    if (!fish.spots.includes(spotId)) weight *= 0.04;
    if (!fish.hours.includes(hourIndex)) weight *= 0.18;
    const depthGap = Math.abs(fish.depth - baitDepth);
    weight *= Math.max(0.05, 1 - depthGap * 1.9);
    if (lure && lure.boosts.includes(fish.rarity)) weight *= lure.boostFactor;
    return { fish, weight };
  });
}

export function rollSpecies(spotId, hourIndex, baitDepth, lure, random) {
  const table = biteWeights(spotId, hourIndex, baitDepth, lure);
  const total = table.reduce((sum, row) => sum + row.weight, 0);
  let needle = random() * total;
  for (const row of table) {
    needle -= row.weight;
    if (needle <= 0) return row.fish;
  }
  return table[table.length - 1].fish;
}

// A caught fish rolls its weight inside the species range, skewed small:
// most fish are ordinary, a few are the one you tell stories about.
export function rollWeight(fish, random) {
  const [low, high] = fish.kg;
  const skew = Math.pow(random(), 1.6);
  return low + (high - low) * skew;
}

export function fishValue(fish, kg) {
  const [low, high] = fish.kg;
  const sizeShare = high > low ? (kg - low) / (high - low) : 0;
  return Math.round(fish.price * (0.55 + sizeShare * 1.5));
}
