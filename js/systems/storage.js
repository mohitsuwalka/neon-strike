const NS_STORAGE = {
  getDefaultSave() {
    return {
      version: 2,
      xp: 0,
      level: 1,
      coins: 120,
      selectedShip: 'vanguard',
      unlockedShips: ['vanguard'],
      selectedWeapon: 'pulse',
      unlockedWeapons: ['pulse'],
      achievements: [],
      highScores: {}, // modeId -> [{ id, score, wave, wpm, accuracy, maxCombo, words, survivalSec, date }]
      stats: {
        totalWords: 0,
        totalEnemies: 0,
        totalBosses: 0,
        totalPlaytimeSec: 0,
        totalRuns: 0,
        bestScore: 0,
        bestWpm: 0,
        bestSurvivalSec: 0,
        highestCombo: 0,
        totalCorrectKeys: 0,
        totalKeystrokes: 0
      },
      history: [], // recent runs for charts (up to MAX_HISTORY)
      dailyCompleted: {}, // 'YYYY-MM-DD': { score, wpm, accuracy }
      settings: { ...NS_CONFIG.DEFAULT_SETTINGS }
    };
  },

  load() {
    try {
      const raw = localStorage.getItem(NS_CONFIG.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const def = this.getDefaultSave();
          return {
            ...def,
            ...parsed,
            stats: { ...def.stats, ...(parsed.stats || {}) },
            settings: { ...def.settings, ...(parsed.settings || {}) },
            highScores: parsed.highScores && typeof parsed.highScores === 'object' ? parsed.highScores : {},
            unlockedShips: Array.isArray(parsed.unlockedShips) && parsed.unlockedShips.length ? parsed.unlockedShips : ['vanguard'],
            unlockedWeapons: Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length ? parsed.unlockedWeapons : ['pulse'],
            selectedWeapon: parsed.selectedWeapon && NS_CONFIG.WEAPONS[parsed.selectedWeapon] ? parsed.selectedWeapon : 'pulse',
            coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.round(parsed.coins) : 0,
            achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
            history: Array.isArray(parsed.history) ? parsed.history : [],
            dailyCompleted: parsed.dailyCompleted && typeof parsed.dailyCompleted === 'object' ? parsed.dailyCompleted : {}
          };
        }
      }
    } catch (_) {
      // Fall through to migration / defaults.
    }

    const fresh = this.getDefaultSave();
    // Migrate legacy v1 high scores if present.
    try {
      const legacyRaw = localStorage.getItem(NS_CONFIG.LEGACY_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        if (Array.isArray(legacy) && legacy.length) {
          fresh.highScores.classic = legacy.slice(0, NS_CONFIG.MAX_HIGH_SCORES_PER_MODE);
          fresh.stats.bestScore = Math.max(0, ...legacy.map(e => e.score || 0));
          fresh.stats.bestWpm = Math.max(0, ...legacy.map(e => e.wpm || 0));
          this.save(fresh);
        }
      }
    } catch (_) {
      // Ignore invalid legacy data.
    }
    return fresh;
  },

  save(data) {
    try {
      localStorage.setItem(NS_CONFIG.STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota or private browsing errors.
    }
  },

  getSettings() {
    return this.load().settings;
  },

  updateSettings(partial) {
    const data = this.load();
    data.settings = { ...data.settings, ...partial };
    this.save(data);
    return data.settings;
  },

  selectShip(shipId) {
    const data = this.load();
    if (!data.unlockedShips.includes(shipId)) return false;
    data.selectedShip = shipId;
    this.save(data);
    return true;
  },

  selectWeapon(weaponId) {
    const data = this.load();
    if (!data.unlockedWeapons.includes(weaponId)) return false;
    data.selectedWeapon = weaponId;
    this.save(data);
    return true;
  },

  unlockWeapon(weaponId) {
    const def = NS_CONFIG.WEAPONS[weaponId];
    if (!def) return { ok: false, reason: 'invalid' };
    const data = this.load();
    if (data.unlockedWeapons.includes(weaponId)) return { ok: true, already: true };
    if (data.coins < def.cost) return { ok: false, reason: 'coins' };
    data.coins -= def.cost;
    data.unlockedWeapons.push(weaponId);
    data.selectedWeapon = weaponId;
    this.save(data);
    return { ok: true, coins: data.coins };
  },

  getTopScores(modeId = 'classic') {
    const data = this.load();
    const list = data.highScores[modeId];
    return Array.isArray(list) ? list : [];
  },

  todayKey() {
    return new Date().toISOString().slice(0, 10);
  },

  isDailyCompleted() {
    const data = this.load();
    return Boolean(data.dailyCompleted[this.todayKey()]);
  },

  xpForLevel(level) {
    return 180 + (level - 1) * 110;
  },

  recordRun(entry) {
    const data = this.load();
    const modeId = entry.mode || 'classic';
    const record = {
      id: `${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      mode: modeId,
      score: Math.max(0, Math.round(entry.score || 0)),
      wave: Math.max(1, Math.round(entry.wave || 1)),
      wpm: Math.max(0, Math.round(entry.wpm || 0)),
      accuracy: Math.max(0, Math.min(100, Math.round(entry.accuracy || 0))),
      maxCombo: Math.max(0, Math.round(entry.maxCombo || 0)),
      words: Math.max(0, Math.round(entry.words || 0)),
      enemies: Math.max(0, Math.round(entry.enemies || 0)),
      bosses: Math.max(0, Math.round(entry.bosses || 0)),
      criticals: Math.max(0, Math.round(entry.criticals || 0)),
      survivalSec: Math.max(0, Math.round(entry.survivalSec || 0)),
      date: this.todayKey()
    };

    // High scores per mode
    const modeScores = Array.isArray(data.highScores[modeId]) ? [...data.highScores[modeId]] : [];
    const prevModeBest = modeScores.length ? modeScores[0].score : 0;
    const isNewModeBest = record.score > 0 && record.score > prevModeBest;
    const isNewOverallBest = record.score > 0 && record.score > data.stats.bestScore;

    modeScores.push(record);
    modeScores.sort((a, b) => b.score - a.score);
    data.highScores[modeId] = modeScores.slice(0, NS_CONFIG.MAX_HIGH_SCORES_PER_MODE);

    // Cumulative stats
    data.stats.totalWords += record.words;
    data.stats.totalEnemies += record.enemies;
    data.stats.totalBosses += record.bosses;
    data.stats.totalPlaytimeSec += record.survivalSec;
    data.stats.totalRuns += 1;
    data.stats.totalCorrectKeys += Math.max(0, Math.round(entry.correctKeystrokes || 0));
    data.stats.totalKeystrokes += Math.max(0, Math.round(entry.totalKeystrokes || 0));
    if (record.score > data.stats.bestScore) data.stats.bestScore = record.score;
    if (record.wpm > data.stats.bestWpm) data.stats.bestWpm = record.wpm;
    if (record.survivalSec > data.stats.bestSurvivalSec) data.stats.bestSurvivalSec = record.survivalSec;
    if (record.maxCombo > data.stats.highestCombo) data.stats.highestCombo = record.maxCombo;

    // Recent history for charts
    data.history.push({
      score: record.score,
      wpm: record.wpm,
      accuracy: record.accuracy,
      mode: modeId,
      date: record.date
    });
    if (data.history.length > NS_CONFIG.MAX_HISTORY) {
      data.history = data.history.slice(data.history.length - NS_CONFIG.MAX_HISTORY);
    }

    // Daily challenge tracking
    let dailyBonusXp = 0;
    if (modeId === 'daily' && !data.dailyCompleted[record.date]) {
      data.dailyCompleted[record.date] = {
        score: record.score,
        wpm: record.wpm,
        accuracy: record.accuracy
      };
      dailyBonusXp = 150;
    }

    // XP, Coins & Level progression
    const coinsEarned = Math.max(10, Math.round(
      record.enemies * 6 + record.bosses * 45 + record.criticals * 4 + (dailyBonusXp > 0 ? 60 : 0)
    ));
    data.coins = (data.coins || 0) + coinsEarned;

    const xpGained = Math.max(15, Math.round(
      record.score / 22 + record.words * 4 + record.bosses * 50 + record.criticals * 6 + dailyBonusXp
    ));
    data.xp += xpGained;
    let leveledUp = false;
    while (data.xp >= this.xpForLevel(data.level)) {
      data.xp -= this.xpForLevel(data.level);
      data.level++;
      leveledUp = true;
    }

    // Ship unlocks
    const newlyUnlockedShips = [];
    for (const ship of NS_CONFIG.SHIPS) {
      if (data.level >= ship.unlockLevel && !data.unlockedShips.includes(ship.id)) {
        data.unlockedShips.push(ship.id);
        newlyUnlockedShips.push(ship);
      }
    }

    // Achievements evaluation
    const unlockedNow = [];
    const unlock = (id) => {
      if (!data.achievements.includes(id)) {
        data.achievements.push(id);
        const meta = NS_CONFIG.ACHIEVEMENTS.find(a => a.id === id);
        if (meta) unlockedNow.push(meta);
      }
    };

    if (record.enemies >= 1 || data.stats.totalEnemies >= 1) unlock('first_blood');
    if (record.words >= 15 && record.accuracy >= 95) unlock('sharpshooter');
    if (record.maxCombo >= 25) unlock('combo_25');
    if (record.wpm >= 60) unlock('speed_60');
    if (record.bosses >= 1) unlock('boss_slayer');
    if (record.wave >= 5) unlock('wave_5');
    if (record.criticals >= 5) unlock('perfect_5');
    if (modeId === 'daily') unlock('daily_done');

    this.save(data);

    return {
      recordId: record.id,
      scores: data.highScores[modeId],
      isNewModeBest,
      isNewOverallBest,
      xpGained,
      coinsEarned,
      totalCoins: data.coins,
      level: data.level,
      xp: data.xp,
      xpNeeded: this.xpForLevel(data.level),
      leveledUp,
      newlyUnlockedShips,
      unlockedAchievements: unlockedNow
    };
  },

  resetAll() {
    try {
      localStorage.removeItem(NS_CONFIG.STORAGE_KEY);
      localStorage.removeItem(NS_CONFIG.LEGACY_KEY);
    } catch (_) {
      // Ignore.
    }
    return this.getDefaultSave();
  }
};
