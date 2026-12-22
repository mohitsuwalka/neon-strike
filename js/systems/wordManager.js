/**
 * Smart Shuffle-Bag WordManager
 * - Uses Fisher-Yates shuffle bag per difficulty category (easy/medium/hard/expert).
 * - Guarantees every word in a bag is used once before the bag is refilled & reshuffled.
 * - Prevents the first word of a new cycle from matching the last word of the previous cycle.
 * - Never returns a word already active on screen.
 * - Supports deterministic Daily Challenge seeding when modeId === 'daily'.
 * - Never stalls even if many enemies are active simultaneously.
 */
class WordManager {
  constructor(modeId = 'classic') {
    this.modeId = modeId;
    this.rngState = this.createSeed(this.getDailyKey());
    this.categories = this.buildNormalizedCategories();
    this.bags = {};
    this.lastWord = {};
    this.overflowCounter = 0;

    for (const cat of ['easy', 'medium', 'hard', 'expert']) {
      this.bags[cat] = [];
      this.lastWord[cat] = null;
      this.refillBag(cat);
    }
  }

  getDailyKey() {
    return new Date().toISOString().slice(0, 10);
  }

  createSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  nextRand() {
    if (this.modeId !== 'daily') return Math.random();
    // Deterministic xorshift32 PRNG for Daily Challenge
    let x = this.rngState || 123456789;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x >>> 0;
    return this.rngState / 4294967296;
  }

  buildNormalizedCategories() {
    // Strictly enforce length buckets and remove any duplicates across all categories.
    const seen = new Set();
    const out = { easy: [], medium: [], hard: [], expert: [] };
    const sourceKeys = ['easy', 'medium', 'hard', 'expert'];

    for (const key of sourceKeys) {
      const list = Array.isArray(NS_WORDS[key]) ? NS_WORDS[key] : [];
      for (const raw of list) {
        const w = String(raw || '').toLowerCase().trim();
        if (!/^[a-z]{3,}$/.test(w)) continue;
        if (seen.has(w)) continue;
        seen.add(w);
        if (w.length <= 5) out.easy.push(w);
        else if (w.length <= 8) out.medium.push(w);
        else if (w.length <= 12) out.hard.push(w);
        else out.expert.push(w);
      }
    }
    return out;
  }

  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(this.nextRand() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  refillBag(category) {
    const source = this.categories[category] || this.categories.easy;
    const bag = this.shuffle([...source]);
    const prevLast = this.lastWord[category];

    // Prevent the first word drawn (end of array via pop) from matching the previous cycle's last word.
    if (prevLast && bag.length > 1 && bag[bag.length - 1] === prevLast) {
      const swapIdx = Math.floor(this.nextRand() * (bag.length - 1));
      const tmp = bag[bag.length - 1];
      bag[bag.length - 1] = bag[swapIdx];
      bag[swapIdx] = tmp;
    }

    this.bags[category] = bag;
  }

  chooseCategory(type, wave) {
    if (type === 'drone') return 'easy';
    if (type === 'boss') {
      if (wave >= 6) return this.nextRand() < 0.55 ? 'expert' : 'hard';
      return this.nextRand() < 0.3 ? 'expert' : 'hard';
    }
    if (type === 'tank') {
      if (wave >= 5) return this.nextRand() < 0.4 ? 'expert' : 'hard';
      return 'hard';
    }
    if (type === 'bomber' || type === 'stealth') {
      return wave >= 6 && this.nextRand() < 0.45 ? 'hard' : 'medium';
    }
    if (type === 'fighter') {
      if (wave >= 6) {
        const r = this.nextRand();
        if (r < 0.2) return 'expert';
        if (r < 0.65) return 'hard';
        return 'medium';
      }
      if (wave >= 3) return this.nextRand() < 0.4 ? 'hard' : 'medium';
      return 'medium';
    }
    // Scout / default progressive mix
    if (wave <= 2) return 'easy';
    if (wave <= 4) return this.nextRand() < 0.4 ? 'medium' : 'easy';
    if (wave <= 6) {
      const r = this.nextRand();
      if (r < 0.25) return 'hard';
      if (r < 0.65) return 'medium';
      return 'easy';
    }
    const r = this.nextRand();
    if (r < 0.15) return 'expert';
    if (r < 0.5) return 'hard';
    return 'medium';
  }

  drawFromBag(category, activeWords, usedFirstLetters) {
    if (!this.bags[category] || this.bags[category].length === 0) {
      this.refillBag(category);
    }

    const bag = this.bags[category];
    // Pass 1: find an unused word whose starting letter is also unique among active enemies.
    for (let i = bag.length - 1; i >= 0; i--) {
      const w = bag[i];
      if (!activeWords.has(w) && !usedFirstLetters.has(w[0])) {
        bag.splice(i, 1);
        this.lastWord[category] = w;
        return w;
      }
    }

    // Pass 2: allow shared starting letter, still strictly unique active word.
    for (let i = bag.length - 1; i >= 0; i--) {
      const w = bag[i];
      if (!activeWords.has(w)) {
        bag.splice(i, 1);
        this.lastWord[category] = w;
        return w;
      }
    }

    return null;
  }

  pickWord(type, wave, activeEnemies = []) {
    const activeWords = new Set();
    const usedFirstLetters = new Set();
    for (const e of activeEnemies) {
      if (!e || !e.active) continue;
      if (e.word) activeWords.add(e.word.toLowerCase());
      if (e.word && e.progress < e.word.length) {
        usedFirstLetters.add(e.word[e.progress].toLowerCase());
      }
    }

    const primary = this.chooseCategory(type, wave);
    const fallbacks = [primary, 'easy', 'medium', 'hard', 'expert'].filter(
      (c, idx, arr) => arr.indexOf(c) === idx
    );

    for (const cat of fallbacks) {
      // If bag was nearly empty and all remaining words are active on screen, refill once.
      const word = this.drawFromBag(cat, activeWords, usedFirstLetters);
      if (word) return word;
    }

    // Try refilling every bag once in case remaining un-drawn words collided with active ones.
    for (const cat of fallbacks) {
      this.refillBag(cat);
      const word = this.drawFromBag(cat, activeWords, usedFirstLetters);
      if (word) return word;
    }

    // Extreme safety fallback (only reachable if hundreds of enemies are alive simultaneously).
    const all = [...this.categories.easy, ...this.categories.medium, ...this.categories.hard, ...this.categories.expert];
    for (const w of all) {
      if (!activeWords.has(w)) return w;
    }
    this.overflowCounter++;
    return `wave${this.overflowCounter}`;
  }

  getStats() {
    return {
      totals: {
        easy: this.categories.easy.length,
        medium: this.categories.medium.length,
        hard: this.categories.hard.length,
        expert: this.categories.expert.length
      },
      remaining: {
        easy: this.bags.easy.length,
        medium: this.bags.medium.length,
        hard: this.bags.hard.length,
        expert: this.bags.expert.length
      }
    };
  }
}

if (typeof window !== 'undefined') {
  window.WordManager = WordManager;
}
