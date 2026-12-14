// The lake at Lantern Tide: three places to stand, four hours of light,
// and the tackle shop that turns a good day into better gear.

export const SPOTS = [
  {
    id: 'shallows', name: 'Reed Shallows', key: '1',
    note: 'Warm, weedy, generous. Small fish, quick bites, one empress.',
    depthRange: [0.08, 0.55], biteSpeed: 1.25, scenery: 'reeds',
  },
  {
    id: 'pier', name: 'Lantern Pier', key: '2',
    note: 'Boards over mid-water. Trout and bream cruise the posts.',
    depthRange: [0.2, 0.8], biteSpeed: 1.0, scenery: 'pier',
  },
  {
    id: 'channel', name: 'Deep Channel', key: '3',
    note: 'Cold and dark. Slow bites, heavy fish, old things below.',
    depthRange: [0.45, 1.0], biteSpeed: 0.72, scenery: 'channel',
  },
];

// The day runs dawn to dusk in four named hours; the sky, the light on the
// water and the fish that feed all follow the same clock.
export const HOURS = [
  { id: 'dawn',  name: 'Dawn',      sky: ['#2e4a6b', '#e8906a', '#f7c873'], sun: 0.16, water: ['#2a5a72', '#17394e'], glow: 0.55 },
  { id: 'morning', name: 'Morning', sky: ['#7ec3e8', '#bfe6f2', '#fdf3d8'], sun: 0.45, water: ['#3d8aa8', '#1f5a78'], glow: 0.12 },
  { id: 'afternoon', name: 'Afternoon', sky: ['#5aa7dd', '#a8d8ee', '#ffe9b8'], sun: 0.72, water: ['#35809e', '#1a4f6e'], glow: 0.18 },
  { id: 'dusk',  name: 'Dusk',      sky: ['#3a3566', '#c65f6e', '#f2a65a'], sun: 0.9,  water: ['#2c4a6e', '#14283f'], glow: 1.0 },
];

export const DAY_CASTS = 14; // casts before the light goes

// Gear is bought with the day's takings and changes the fishing itself:
// rods cast further and settle deeper, line forgives tension, lures call
// rarer fish. Three tiers each, priced so a good day buys one step.
export const GEAR = {
  rod: [
    { name: 'Willow Switch', note: 'A bent branch and optimism.', castPower: 1.0, price: 0 },
    { name: 'Split-Cane Rod', note: 'Casts further, settles deeper.', castPower: 1.18, price: 90 },
    { name: 'Lanternwood Rod', note: 'The whole channel is in reach.', castPower: 1.38, price: 260 },
  ],
  line: [
    { name: 'Twine Line', note: 'Snaps if you bully it.', tensionRoom: 1.0, price: 0 },
    { name: 'Braided Line', note: 'Forgives a hard surge.', tensionRoom: 1.3, price: 80 },
    { name: 'Moonwire Line', note: 'Nearly unbreakable, nearly.', tensionRoom: 1.65, price: 240 },
  ],
  lure: [
    { name: 'Bread Crust', note: 'Honest bait for honest fish.', boosts: [], boostFactor: 1, price: 0 },
    { name: 'Copper Spinner', note: 'Uncommon fish cannot resist it.', boosts: ['uncommon'], boostFactor: 2.1, price: 70 },
    { name: 'Glow Minnow', note: 'Rare and epic fish rise to its light.', boosts: ['rare', 'epic', 'legendary'], boostFactor: 2.6, price: 300 },
  ],
};

export const GOALS = [
  { id: 'first',   text: 'Land your first fish',        test: (day) => day.catches.length >= 1 },
  { id: 'five',    text: 'Catch 5 fish in a day',       test: (day) => day.catches.length >= 5 },
  { id: 'heavy',   text: 'Land a fish over 3 kg',       test: (day) => day.catches.some((c) => c.kg > 3) },
  { id: 'rare',    text: 'Catch a rare fish or better', test: (day) => day.catches.some((c) => ['rare', 'epic', 'legendary'].includes(c.fish.rarity)) },
  { id: 'rich',    text: 'Earn 150 coins in a day',     test: (day) => day.earned >= 150 },
  { id: 'species', text: 'Log 5 different species',     test: (day) => new Set(day.catches.map((c) => c.fish.id)).size >= 5 },
];

export function hourForCast(castIndex) {
  return Math.min(HOURS.length - 1, Math.floor((castIndex / DAY_CASTS) * HOURS.length));
}
