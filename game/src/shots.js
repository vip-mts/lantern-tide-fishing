// Screenshot staging: ?shot=<name> poses Lantern Tide in a real, reachable
// state of play so the entry's screenshots show the game at its most
// complete. Nothing here runs in normal play.

export function stageShot(game, shot, { SPECIES, say }) {
  if (!shot) return;
  const byId = (id) => SPECIES.find((f) => f.id === id);
  const record = (id, kg, value, spotName, hourName) => ({ fish: byId(id), kg, value, spot: spotName, hour: hourName });
  const daySoFar = [
    record('perch', 0.62, 11, 'Reed Shallows', 'Dawn'),
    record('trout', 1.48, 41, 'Lantern Pier', 'Morning'),
    record('carp', 2.35, 38, 'Reed Shallows', 'Morning'),
    record('bream', 1.9, 39, 'Lantern Pier', 'Afternoon'),
    record('pike', 3.28, 57, 'Reed Shallows', 'Afternoon'),
    record('koi', 3.1, 168, 'Reed Shallows', 'Morning'),
  ];

  if (shot === 'reeling') {
    // Cover: dusk on the pier, a Lantern Trout surging at the surface.
    game.mode = 'reeling';
    game.spotIndex = 1;
    game.castIndex = 11;
    game.coins = 286;
    game.earned = 354;
    game.catches = daySoFar;
    game.bobber = { x: 880, y: 520, landX: 880, landY: 520, depth: 0.52 };
    game.fight = {
      fish: byId('trout'), kg: 1.94, distance: 0.42, tension: 0.6,
      stamina: 0.6, surgeAt: 1e9, surging: 0.9, x: 812, y: 486,
      reelHeld: false, tickAt: 0,
    };
    say('Fish on! Hold SPACE to reel — ease off when it surges.');
  } else if (shot === 'bite') {
    // Morning in the shallows: the bobber dips, the koi circles beneath.
    game.mode = 'waiting';
    game.spotIndex = 0;
    game.castIndex = 4;
    game.coins = 132;
    game.earned = 92;
    game.catches = daySoFar.slice(0, 3);
    game.bobber = { x: 842, y: 452, landX: 842, landY: 452, depth: 0.3 };
    game.bite = { fish: byId('koi'), at: 0, nibbles: 2, nextNibble: 1e9, window: 0.8 };
    say('BITE! Strike now — SPACE or click!');
  } else if (shot === 'caught') {
    // The catch card: an Empress Koi, counted and priced.
    game.mode = 'caught';
    game.spotIndex = 0;
    game.castIndex = 5;
    game.coins = 300;
    game.earned = 260;
    game.catches = daySoFar;
    game.lastCatch = daySoFar[5];
    say('Landed a Empress Koi, 3.10 kg — worth 168 coins.');
  } else if (shot === 'log') {
    // Dusk, the log book open: what the day was worth, species by species.
    game.mode = 'idle';
    game.spotIndex = 1;
    game.castIndex = 12;
    game.coins = 394;
    game.earned = 354;
    game.catches = daySoFar;
    game.overlay = 'log';
    say('The day’s log — every catch counted and priced.');
  } else if (shot === 'shop') {
    game.mode = 'idle';
    game.spotIndex = 2;
    game.castIndex = 8;
    game.coins = 394;
    game.earned = 354;
    game.catches = daySoFar;
    game.gear = { rod: 1, line: 1, lure: 1 };
    game.overlay = 'shop';
    say('Spend the day’s takings on gear that changes the fishing.');
  }
}
