class ScoringSystem {
  constructor(difficultyId = 'standard', modeId = 'classic') {
    this.difficulty = NS_CONFIG.DIFFICULTIES[difficultyId] || NS_CONFIG.DIFFICULTIES.standard;
    this.mode = NS_CONFIG.MODES[modeId] || NS_CONFIG.MODES.classic;

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.criticals = 0;
    this.wordsCompleted = 0;
    this.enemiesDestroyed = 0;
    this.bossesDefeated = 0;

    this.typingStarted = false;
    this.activeTypingMs = 0;
    this.totalKeystrokes = 0;
    this.correctKeystrokes = 0;
  }

  getMultiplier() {
    const { TIER_2, TIER_3, TIER_4 } = NS_CONFIG.COMBO;
    if (this.combo >= TIER_4) return 4;
    if (this.combo >= TIER_3) return 3;
    if (this.combo >= TIER_2) return 2;
    return 1;
  }

  recordKeystroke(correct) {
    if (!this.typingStarted) this.typingStarted = true;
    this.totalKeystrokes++;
    if (correct) {
      this.correctKeystrokes++;
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    } else {
      this.combo = 0;
      if (this.mode.missPenalty === 'strict' && this.score > 0) {
        this.score = Math.max(0, this.score - 15);
      }
    }
  }

  tick(dtMs) {
    if (this.typingStarted) {
      this.activeTypingMs += dtMs;
    }
  }

  calculateWordPoints(enemy, isPerfect, rapidFireActive) {
    const basePerChar = {
      scout: 10,
      fighter: 13,
      tank: 16,
      stealth: 18,
      bomber: 15,
      drone: 8,
      boss: 20
    }[enemy.type] || 10;

    const mult = this.getMultiplier();
    const diffMult = this.difficulty.scoreMult;
    const rapidMult = rapidFireActive ? 1.5 : 1;
    let pts = enemy.word.length * basePerChar * mult * diffMult * rapidMult;
    let critBonus = 0;

    if (isPerfect && enemy.word.length >= 3 && !enemy.isPowerup) {
      critBonus = Math.round(pts * 0.35);
      pts += critBonus;
      this.criticals++;
    }

    return {
      total: Math.round(pts),
      critBonus
    };
  }

  addPoints(pts) {
    this.score = Math.max(0, this.score + Math.round(pts));
    return this.score;
  }

  getWpm() {
    if (!this.typingStarted || this.activeTypingMs < 1500) return 0;
    const minutes = this.activeTypingMs / 60000;
    return Math.min(260, Math.round((this.correctKeystrokes / 5) / minutes));
  }

  getAccuracy() {
    if (this.totalKeystrokes === 0) return 100;
    return Math.round((this.correctKeystrokes / this.totalKeystrokes) * 100);
  }
}
