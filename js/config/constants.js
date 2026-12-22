const NS_CONFIG = {
  WIDTH: 1200,
  HEIGHT: 700,
  PLAYER_Y: 632,
  DEFENSE_LINE_Y: 594,
  MAX_LIVES: 5,
  START_LIVES: 3,

  COLORS: {
    BG: '#08090C',
    BG_HEX: 0x08090c,
    BG_SECONDARY: '#111318',
    BG_SECONDARY_HEX: 0x111318,
    PANEL: '#171A21',
    PANEL_HEX: 0x171a21,
    BORDER: '#252832',
    BORDER_HEX: 0x252832,

    WHITE: '#F5F5F5',
    WHITE_HEX: 0xf5f5f5,
    TEXT_SOFT: '#D6D9E0',
    GREY: '#858995',
    GREY_HEX: 0x858995,
    GREY_DIM: '#565A66',
    GREY_DIM_HEX: 0x565a66,
    TYPED: '#435166',

    ACCENT: '#70C8FF',
    ACCENT_HEX: 0x70c8ff,
    ACCENT_DIM: '#3B6D8C',
    ACCENT_DIM_HEX: 0x3b6d8c,
    PURPLE: '#9B87F5',
    PURPLE_HEX: 0x9b87f5,
    WARN: '#D4A872',
    WARN_HEX: 0xd4a872,
    DANGER: '#C97B84',
    DANGER_HEX: 0xc97b84
  },

  FONT_FAMILY: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif',
  MONO_FAMILY: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',

  COMBO: {
    SHOW_AT: 3,
    TIER_2: 10,
    TIER_3: 25,
    TIER_4: 45
  },

  POWERUPS: {
    SLOW_DURATION_MS: 6500,
    RAPID_DURATION_MS: 8000,
    SLOW_FACTOR: 0.44,
    BONUS_FULL_LIFE: 200,
    EMP_RANGE: 460
  },

  MODES: {
    classic: {
      id: 'classic',
      name: 'CLASSIC',
      desc: 'Survive escalating waves and boss encounters every 3 waves.',
      lives: 3,
      timeLimitSec: 0,
      missPenalty: 'combo',
      bossEvery: 3
    },
    time_60: {
      id: 'time_60',
      name: 'TIME ATTACK 60',
      desc: 'Destroy as many enemies as possible in 60 seconds.',
      lives: 5,
      timeLimitSec: 60,
      missPenalty: 'combo',
      bossEvery: 0
    },
    time_120: {
      id: 'time_120',
      name: 'TIME ATTACK 120',
      desc: 'Two-minute high-intensity sprint for maximum score.',
      lives: 5,
      timeLimitSec: 120,
      missPenalty: 'combo',
      bossEvery: 4
    },
    endless: {
      id: 'endless',
      name: 'ENDLESS',
      desc: 'Unending escalation with zero wave ceiling. Survive as long as possible.',
      lives: 3,
      timeLimitSec: 0,
      missPenalty: 'combo',
      bossEvery: 4
    },
    precision: {
      id: 'precision',
      name: 'PRECISION',
      desc: 'Every mistake costs points and accelerates enemy pressure.',
      lives: 2,
      timeLimitSec: 0,
      missPenalty: 'strict',
      bossEvery: 3
    },
    boss_rush: {
      id: 'boss_rush',
      name: 'BOSS RUSH',
      desc: 'Face consecutive multi-stage dreadnought bosses.',
      lives: 4,
      timeLimitSec: 0,
      missPenalty: 'combo',
      bossEvery: 1
    },
    daily: {
      id: 'daily',
      name: 'DAILY CHALLENGE',
      desc: 'Same seeded wave sequence for everyone today. Complete once for bonus XP.',
      lives: 3,
      timeLimitSec: 90,
      missPenalty: 'combo',
      bossEvery: 0
    }
  },

  DIFFICULTIES: {
    recruit: { id: 'recruit', label: 'RECRUIT', speedMult: 0.78, spawnMult: 1.2, scoreMult: 0.85 },
    standard: { id: 'standard', label: 'STANDARD', speedMult: 1.0, spawnMult: 1.0, scoreMult: 1.0 },
    veteran: { id: 'veteran', label: 'VETERAN', speedMult: 1.25, spawnMult: 0.82, scoreMult: 1.25 }
  },

  // Centralized enemy speed and spawn pacing (single source of truth).
  PACING: {
    baseSpeed: {
      scout: 48,
      fighter: 39,
      tank: 24,
      stealth: 38,
      bomber: 30,
      drone: 44,
      powerup: 42,
      boss: 13
    },
    maxSpeed: {
      scout: 120,
      fighter: 102,
      tank: 62,
      stealth: 96,
      bomber: 74,
      drone: 96,
      powerup: 42,
      boss: 20
    },
    // Smooth curve: gentle Waves 1-3, steady ramp from Wave 4 onward.
    waveSpeedMult: [0.55, 0.66, 0.78, 0.90, 1.02, 1.14],
    waveSpeedStepAfter: 0.09,
    maxWaveSpeedMult: 1.85,

    waveSpawnDelayMs: [3400, 3050, 2700, 2350, 2050, 1800],
    waveSpawnStepAfterMs: 140,
    minSpawnDelayMs: 920,
    bossSpawnCheckMs: 2600,
    initialSpawnDelayMs: 1100
  },

  SHIPS: [
    { id: 'vanguard', name: 'VANGUARD', desc: 'Balanced interceptor frame.', unlockLevel: 1, unlockText: 'Unlocked by default' },
    { id: 'valkyrie', name: 'VALKYRIE', desc: 'Swept twin-wing striker.', unlockLevel: 3, unlockText: 'Reach Level 3' },
    { id: 'phantom', name: 'PHANTOM', desc: 'Low-profile stealth dart.', unlockLevel: 5, unlockText: 'Reach Level 5' },
    { id: 'sentinel', name: 'SENTINEL', desc: 'Heavy orbital command hull.', unlockLevel: 8, unlockText: 'Reach Level 8' }
  ],

  ACHIEVEMENTS: [
    { id: 'first_blood', name: 'FIRST CONTACT', desc: 'Destroy your first enemy.' },
    { id: 'sharpshooter', name: 'SHARPSHOOTER', desc: 'Finish a run with 95%+ accuracy (min 15 words).' },
    { id: 'combo_25', name: 'FLOW STATE', desc: 'Reach a combo streak of 25.' },
    { id: 'speed_60', name: 'HYPERDRIVE', desc: 'Achieve 60+ WPM in a run.' },
    { id: 'boss_slayer', name: 'DREADNOUGHT FALLEN', desc: 'Defeat a Boss enemy.' },
    { id: 'wave_5', name: 'SECTOR CLEAR', desc: 'Reach Wave 5.' },
    { id: 'perfect_5', name: 'SURGICAL PRECISION', desc: 'Land 5 Critical Shots in a single run.' },
    { id: 'daily_done', name: 'DAILY PILOT', desc: 'Complete a Daily Challenge.' }
  ],

  WEAPONS: {
    pulse: {
      id: 'pulse',
      name: 'PULSE BLASTER',
      short: 'PULSE',
      key: '1',
      desc: 'Single balanced blue bolt. Reliable speed and damage.',
      cost: 0,
      damage: 1,
      speed: 780,
      cooldownMs: 70,
      ammo: -1, // unlimited
      radius: 4,
      colorHex: 0x70c8ff
    },
    triple: {
      id: 'triple',
      name: 'TRIPLE SHOT',
      short: 'TRIPLE',
      key: '2',
      desc: 'Fires 3 spread bolts. Great against crowded waves.',
      cost: 180,
      damage: 1,
      speed: 740,
      cooldownMs: 110,
      ammo: -1,
      radius: 3.5,
      colorHex: 0x70c8ff
    },
    rapid: {
      id: 'rapid',
      name: 'RAPID FIRE',
      short: 'RAPID',
      key: '3',
      desc: 'High-velocity twin stream with lower damage per shot.',
      cost: 280,
      damage: 0.7,
      speed: 960,
      cooldownMs: 40,
      ammo: -1,
      radius: 3,
      colorHex: 0xcfeaff
    },
    plasma: {
      id: 'plasma',
      name: 'PLASMA CANNON',
      short: 'PLASMA',
      key: '4',
      desc: 'Heavy purple plasma orb with high impact damage.',
      cost: 420,
      damage: 2,
      speed: 600,
      cooldownMs: 170,
      ammo: -1,
      radius: 8,
      colorHex: 0x9b87f5
    },
    missile: {
      id: 'missile',
      name: 'HOMING MISSILES',
      short: 'MISSILE',
      key: '5',
      desc: 'Guided missiles that lock onto targets. Limited ammo.',
      cost: 550,
      damage: 3,
      speed: 520,
      cooldownMs: 190,
      ammo: 18,
      radius: 6,
      colorHex: 0x9b87f5
    }
  },

  DEFAULT_SETTINGS: {
    muted: false,
    musicVolume: 0.22,
    sfxVolume: 0.55,
    difficulty: 'standard',
    quality: 'high', // 'high' | 'low'
    caseSensitive: false,
    clearOnEscape: false
  },

  STORAGE_KEY: 'neon_strike_save_v2',
  LEGACY_KEY: 'neon_strike_high_scores_v1',
  MAX_HIGH_SCORES_PER_MODE: 5,
  MAX_HISTORY: 20
};
