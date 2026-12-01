// Emberwood v2 — all tuning in one place.
window.EW = window.EW || {};
EW.CFG = {
  WORLD_W: 2200, WORLD_H: 1600,
  VIEW_W: 1280, VIEW_H: 720,
  DAY_LEN: 90,                 // seconds per full day cycle
  DAY_END: 0.55, DUSK_END: 0.70, NIGHT_END: 0.95, // phase boundaries (fraction of cycle)
  PLAYER_SPEED: 175, RUN_MULT: 1.45,
  PLAYER_R: 16,
  MAX_HP: 100, MAX_HUNGER: 100, MAX_WARM: 100,
  HUNGER_DRAIN: 0.55,          // per second
  HUNGER_RUN_MULT: 2.2,
  HUNGER_EMPTY_HP_DRAIN: 2.0,
  WARM_DRAIN_NIGHT: 2.4,
  WARM_DRAIN_DAY: 0.25,
  WARM_EMPTY_HP_DRAIN: 2.5,
  WARM_RADIUS_FIRE: 210, WARM_RADIUS_TORCH: 150,
  FIRE_SCARE_R: 150,           // wolves will not enter this radius of a lit fire
  WOLF_COUNT: [0, 2, 3, 4, 5, 6], // by night number (night 1 -> 2 wolves)
  WOLF_HP: 2, WOLF_SPEED: 95, WOLF_RUSH_SPEED: 150,
  WOLF_DAMAGE: 9, WOLF_ATTACK_CD: 1.2, WOLF_BITE_RANGE: 36,
  AXE_RANGE: 82, AXE_ARC: 1.9, AXE_DAMAGE: 1, AXE_CD: 0.45,
  CHOP_SWING: 0.45,            // seconds per swing
  TREE_HITS: 3, BUSH_HITS: 3, ROCK_HITS: 3,
  WOOD_PER_TREE: 3, BERRIES_PER_BUSH: 3, STONE_PER_ROCK: 3,
  INTERACT_R: 52,
  COST: {
    campfire: { wood: 2, stone: 1 },
    wall:     { wood: 3 },
    shelter:  { wood: 4, stone: 2 },
    torch:    { wood: 1, flint: 1 },
  },
  BUILD_R: 520,                // must build within this distance of the cabin
  WALL_W: 64, WALL_HP: 3,
  FIRE_LIGHT_R: 230,
  WIN_NIGHTS: 5,
  // colors
  SKY_DAY: [168, 205, 235], SKY_DUSK: [232, 138, 74], SKY_NIGHT: [24, 34, 66], SKY_DAWN: [244, 196, 120],
  GRASS_DAY: [96, 148, 82], GRASS_NIGHT: [38, 56, 44],
};
