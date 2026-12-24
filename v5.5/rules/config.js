// Gameplay tuning. Every number here is PROVISIONAL (see GAME_DESIGN.md "Open decisions")
// and needs the designer's approval. Balance was checked with the bots in tests/.

export const VERSION = '5.5';

export const MAP = { size: 2200, center: 1100, trees: 180, rocks: 35, chests: 22 };

export const NIGHTS = 10;
export const FIRST_DAY_SECONDS = 45;
export const DAY_SECONDS = 55;

export const PLAYER = { speed: 190, radius: 8, maxHp: 100, healPerFood: 30 };

export const FIRE = {
  maxFuel: 100,
  fuelPerWood: 15,
  drainDay: 1.0, // fuel per second
  drainNight: 0.7,
  nightSurvivedBonus: 10,
  hp: 100,
  reach: 100, // how close the player must be to fuel the fire or pick up the night weapon
};

export const TREE = { hp: 3, startWood: 8, harvest: 1, reach: 65, chopCooldown: 0.4 };

// Eight wall slots on a ring around the fire. Each slot covers a full 45-degree arc,
// so a complete ring has no gaps.
export const WALLS = {
  slots: 8,
  radius: 105,
  thickness: 16, // half-depth of the blocking band, including the zombie's body
  hp: 70,
  buildCost: 3,
  repairCost: 2,
  minBuildDistance: 45,
  maxBuildDistance: 220,
};

export const NIGHT_WEAPON_AMMO = (night) => 8 + 2 * night;

export const LOOT = { ammoChance: 0.3, ammoAmount: 5, weaponChance: 0.05 };

export const CHEST = { weaponChance: 0.75, weaponAmmo: 6, supplies: { wood: 6, ammo: 6, food: 2 }, reach: 65 };

// [ammo cost, pellets, power, cooldown seconds, range px]
export const WEAPONS = {
  Axe: [0, 1, 2, 0.45, 65],
  Sword: [0, 1, 3, 0.3, 85],
  Pistol: [1, 1, 2, 0.28, 650],
  Shotgun: [1, 5, 1, 0.7, 320],
  Rifle: [1, 1, 3, 0.22, 850],
};
export const DROPPABLE_WEAPONS = ['Sword', 'Shotgun', 'Rifle'];
export const SHOT_SPEED = 650;

// Zombie types from ZOMBIE_DESIGN.md. Damage values are per second while in contact.
export const ZOMBIES = {
  normal: { speed: 48, hp: (n) => 2 + Math.floor(n / 2), player: 12, wall: 12, fire: 9, radius: 14, scale: 1 },
  fast: { speed: 85, hp: (n) => 1 + Math.floor(n / 2), player: 10, wall: 8, fire: 7, radius: 13, scale: 0.95 },
  tank: { speed: 30, hp: (n) => 6 + n, player: 20, wall: 35, fire: 20, radius: 19, scale: 1.4 },
  boss: { speed: 40, hp: (n) => 30 + 4 * n, player: 30, wall: 60, fire: 35, radius: 26, scale: 1.9 },
};
export const ZOMBIE_SPAWN_RADIUS = 440;
export const ZOMBIE_AGGRO_RADIUS = 60; // zombies head for the fire and only turn on the player when this close
export const ZOMBIE_ATTACK_RANGE = 28;
export const FIRE_ATTACK_RANGE = 30;
export const BOSS_NIGHTS = [5, 10];

export function waveFor(night, rng) {
  const wave = [];
  const count = 4 + 2 * night;
  const tanks = night >= 3 ? Math.floor((night - 1) / 2) : 0;
  for (let i = 0; i < count - tanks; i++) wave.push(night > 1 && rng() < 0.35 ? 'fast' : 'normal');
  for (let i = 0; i < tanks; i++) wave.splice(Math.floor(rng() * (wave.length + 1)), 0, 'tank');
  if (BOSS_NIGHTS.includes(night)) wave.push('boss');
  return wave;
}
export const spawnInterval = (night) => Math.max(0.7, 2 - 0.15 * night);
export const packSize = (night) => 1 + Math.floor(night / 2);

export const UPGRADES = ['Faster movement', 'More damage', 'Stronger walls', 'More health', 'More wood'];
