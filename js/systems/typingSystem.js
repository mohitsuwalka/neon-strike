class TypingSystem {
  constructor(scene) {
    this.scene = scene;
    this.target = null;
  }

  clearTarget() {
    if (this.target && this.target.active) {
      const prev = this.target;
      this.target = null;
      this.scene.enemyManager.updateLabel(prev, false);
    } else {
      this.target = null;
    }
  }

  getTarget() {
    if (this.target && !this.target.active) {
      this.target = null;
    }
    return this.target;
  }

  pickBestCandidate(letter, enemies, playerX) {
    const candidates = enemies.filter(e =>
      e.active &&
      !e.completed &&
      !e.destroyed &&
      e.progress < e.word.length &&
      e.word[e.progress].toLowerCase() === letter
    );
    if (!candidates.length) return null;

    // Priority:
    // 1. Power-ups slightly favored only if close to bottom? Actually closest danger first.
    // 2. Highest threat Y (closest to defense line)
    // 3. Bombers and Stealthed enemies slightly prioritized when near same Y
    // 4. Shortest horizontal distance to player ship
    candidates.sort((a, b) => {
      const yDiff = b.y - a.y;
      if (Math.abs(yDiff) > 22) return yDiff;
      const prio = (e) => (e.type === 'bomber' ? 18 : e.type === 'stealth' ? 12 : e.isBoss ? 8 : 0);
      const pDiff = prio(b) - prio(a);
      if (pDiff !== 0) return pDiff;
      return Math.abs(a.x - playerX) - Math.abs(b.x - playerX);
    });
    return candidates[0];
  }

  processChar(rawChar, enemies, playerX, caseSensitive = false) {
    if (!rawChar || rawChar.length !== 1) return { status: 'ignore' };
    const ch = caseSensitive ? rawChar : rawChar.toLowerCase();
    if (!/^[a-zA-Z]$/.test(ch)) return { status: 'ignore' };

    const cmp = ch.toLowerCase();
    let enemy = this.getTarget();

    // Acquire best matching target if unlocked
    if (!enemy) {
      enemy = this.pickBestCandidate(cmp, enemies, playerX);
      if (!enemy) {
        return { status: 'miss', enemy: null, char: ch };
      }
      this.target = enemy;
    }

    const expected = enemy.word[enemy.progress];
    const matches = caseSensitive ? expected === ch : expected.toLowerCase() === cmp;

    if (!matches) {
      enemy.hadMistake = true;
      return { status: 'miss', enemy, char: ch };
    }

    enemy.progress++;
    const completed = enemy.progress >= enemy.word.length;
    return {
      status: 'hit',
      enemy,
      char: ch,
      completed,
      isPerfect: completed && !enemy.hadMistake
    };
  }
}
