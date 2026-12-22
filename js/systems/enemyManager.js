class EnemyManager {
  constructor(scene, wordManager, difficultyId = 'standard') {
    this.scene = scene;
    this.wordManager = wordManager;
    this.difficulty = NS_CONFIG.DIFFICULTIES[difficultyId] || NS_CONFIG.DIFFICULTIES.standard;
    this.enemies = [];
    this.nextId = 1;
  }

  clearAll() {
    for (const e of this.enemies) {
      if (e.container) e.container.destroy();
    }
    this.enemies = [];
  }

  getActive() {
    return this.enemies.filter(e => e.active);
  }

  getBaseSpeed(type, wave) {
    const P = NS_CONFIG.PACING;
    const base = P.baseSpeed[type] ?? 39;
    if (type === 'powerup') return base;

    const wIdx = Math.max(0, wave - 1);
    const waveMult = wIdx < P.waveSpeedMult.length
      ? P.waveSpeedMult[wIdx]
      : Math.min(P.maxWaveSpeedMult, P.waveSpeedMult[P.waveSpeedMult.length - 1] + (wIdx - P.waveSpeedMult.length + 1) * P.waveSpeedStepAfter);

    const cap = P.maxSpeed[type] ?? 102;
    const speed = Math.min(cap, base * waveMult);
    return speed * this.difficulty.speedMult;
  }

  findSpawnX(minPadding) {
    const width = this.scene.scale.width;
    const minX = Math.max(70, minPadding);
    const maxX = Math.min(width - 70, width - minPadding);
    let bestX = Phaser.Math.Between(minX, maxX);
    let bestDist = -1;

    for (let i = 0; i < 14; i++) {
      const cand = Phaser.Math.Between(minX, maxX);
      let minDist = Infinity;
      for (const e of this.enemies) {
        if (!e.active || e.y > 280) continue;
        const d = Math.abs(e.x - cand);
        if (d < minDist) minDist = d;
      }
      if (minDist >= 140) return cand;
      if (minDist > bestDist) {
        bestDist = minDist;
        bestX = cand;
      }
    }
    return bestX;
  }

  spawnWaveEnemy(wave, modeId) {
    const r = this.wordManager.nextRand();
    let type = 'scout';
    if (wave >= 4 && r < 0.14) type = 'bomber';
    else if (wave >= 3 && r < 0.3) type = 'stealth';
    else if (wave >= 2 && r < 0.48) type = 'tank';
    else if (wave >= 1 && r < 0.74) type = 'fighter';
    if (modeId === 'precision' && type === 'stealth') type = 'fighter';

    const word = this.wordManager.pickWord(type, wave, this.enemies);
    const x = this.findSpawnX(Math.max(96, word.length * 9 + 34));
    const maxHp = type === 'tank' ? 2 : 1;
    const radius = type === 'tank' ? 30 : type === 'bomber' ? 28 : type === 'fighter' ? 23 : 19;

    return this.createEntity({
      x,
      y: -36,
      word,
      type,
      speed: this.getBaseSpeed(type, wave),
      swayAmp: type === 'fighter' ? Phaser.Math.Between(12, 22) : type === 'scout' ? Phaser.Math.Between(16, 28) : Phaser.Math.Between(4, 10),
      swaySpeed: type === 'scout' ? 2.1 : Phaser.Math.FloatBetween(0.9, 1.7),
      radius,
      hp: maxHp,
      maxHp
    });
  }

  spawnBoss(wave, bossCount) {
    const totalStages = Math.min(5, 2 + bossCount);
    const word = this.wordManager.pickWord('boss', wave, this.enemies);
    const entity = this.createEntity({
      x: this.scene.scale.width / 2,
      y: -64,
      word,
      type: 'boss',
      speed: this.getBaseSpeed('boss', wave),
      swayAmp: 120,
      swaySpeed: 0.46,
      radius: 58,
      isBoss: true,
      hp: totalStages,
      maxHp: totalStages
    });

    const barW = 136;
    const barBg = this.scene.add.rectangle(0, -86, barW, 4, 0x1c222d, 1);
    const barFill = this.scene.add.rectangle(-barW / 2, -86, barW, 4, NS_CONFIG.COLORS.ACCENT_HEX, 0.95)
      .setOrigin(0, 0.5);
    entity.container.add([barBg, barFill]);
    entity.hpBarFill = barFill;
    entity.hpBarWidth = barW;
    return entity;
  }

  spawnDrone(x, y, wave) {
    const word = this.wordManager.pickWord('drone', wave, this.enemies);
    const safeX = Phaser.Math.Clamp(x, 85, this.scene.scale.width - 85);
    return this.createEntity({
      x: safeX,
      y,
      word,
      type: 'drone',
      speed: this.getBaseSpeed('drone', wave),
      swayAmp: 14,
      swaySpeed: 2.2,
      radius: 15,
      hp: 1,
      maxHp: 1,
      isDrone: true
    });
  }

  spawnPowerup(x, y) {
    if (this.enemies.some(e => e.active && e.isPowerup)) return null;
    const usedFirst = new Set(this.enemies.filter(e => e.active).map(e => e.word[e.progress]?.toLowerCase()));
    let pool = NS_WORDS.powerups.filter(p => !usedFirst.has(p.word[0]));
    if (!pool.length) pool = NS_WORDS.powerups;
    const chosen = Phaser.Utils.Array.GetRandom(pool);

    const safeX = Phaser.Math.Clamp(x ?? this.findSpawnX(100), 100, this.scene.scale.width - 100);
    return this.createEntity({
      x: safeX,
      y: y ?? -24,
      word: chosen.word,
      type: 'powerup',
      speed: this.getBaseSpeed('powerup', 1),
      swayAmp: 16,
      swaySpeed: 1.4,
      radius: 20,
      hp: 1,
      maxHp: 1,
      isPowerup: true,
      powerupType: chosen.type,
      powerupLabel: chosen.label
    });
  }

  createEntity(opts) {
    const C = NS_CONFIG.COLORS;
    const container = this.scene.add.container(opts.x, opts.y).setDepth(opts.isBoss ? 7 : 5);
    const ship = NS_SHIPS.createEnemyGraphic(this.scene, opts.type);

    // Place word label ABOVE each comet/asteroid so player bullets fly cleanly upward into the rock.
    const labelY = opts.isBoss ? -64 : opts.type === 'tank' ? -40 : opts.type === 'bomber' ? -36 : opts.type === 'powerup' ? -28 : -31;
    const fontSize = opts.isBoss ? '20px' : opts.isPowerup ? '14px' : '16px';

    const labelBg = this.scene.add.rectangle(0, labelY, 20, 22, C.BG_HEX, 0.78);
    labelBg.setStrokeStyle(1, opts.isPowerup ? C.ACCENT_HEX : opts.type === 'bomber' ? C.WARN_HEX : C.BORDER_HEX, 0.85);

    const typedText = this.scene.add.text(0, labelY, '', {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize, fontStyle: 'bold', color: C.TYPED
    }).setOrigin(0, 0.5);

    const nextText = this.scene.add.text(0, labelY, '', {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize, fontStyle: 'bold', color: opts.isPowerup ? C.ACCENT : C.WHITE
    }).setOrigin(0, 0.5);

    const restText = this.scene.add.text(0, labelY, '', {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize, fontStyle: 'bold', color: opts.isPowerup ? C.ACCENT : C.TEXT_SOFT
    }).setOrigin(0, 0.5);

    container.add([ship, labelBg, typedText, nextText, restText]);

    const enemy = {
      id: this.nextId++,
      x: opts.x,
      baseX: opts.x,
      y: opts.y,
      word: opts.word,
      type: opts.type,
      progress: 0,
      speed: opts.speed,
      swayAmp: opts.swayAmp || 0,
      swaySpeed: opts.swaySpeed || 1,
      swayPhase: Math.random() * Math.PI * 2,
      radius: opts.radius || 20,
      hp: opts.hp || 1,
      maxHp: opts.maxHp || 1,
      isBoss: Boolean(opts.isBoss),
      isDrone: Boolean(opts.isDrone),
      isPowerup: Boolean(opts.isPowerup),
      powerupType: opts.powerupType || null,
      powerupLabel: opts.powerupLabel || null,
      active: true,
      completed: false,
      destroyed: false,
      pendingIsPerfect: false,
      hadMistake: false,
      hitFlash: 0,
      knockY: 0,
      stealthTimer: Math.random() * 2.5,
      bomberDropped: false,
      container,
      ship,
      labelBg,
      typedText,
      nextText,
      restText,
      hpBarFill: null,
      hpBarWidth: 0
    };

    // Multi-HP bar for large armored asteroid (Tank) above its word label
    if (opts.type === 'tank') {
      const barW = 46;
      const barBg = this.scene.add.rectangle(0, -56, barW, 3, 0x1c222d, 1);
      const barFill = this.scene.add.rectangle(-barW / 2, -56, barW, 3, C.ACCENT_HEX, 0.9).setOrigin(0, 0.5);
      container.add([barBg, barFill]);
      enemy.hpBarFill = barFill;
      enemy.hpBarWidth = barW;
    }

    this.updateLabel(enemy, false);
    this.enemies.push(enemy);
    return enemy;
  }

  updateLabel(enemy, isTargeted) {
    if (!enemy || !enemy.active) return;
    const C = NS_CONFIG.COLORS;
    const typed = enemy.word.slice(0, enemy.progress);
    const nextChar = enemy.word.slice(enemy.progress, enemy.progress + 1);
    const rest = enemy.word.slice(enemy.progress + 1);

    enemy.typedText.setText(typed);
    enemy.nextText.setText(nextChar);
    enemy.restText.setText(rest);

    if (isTargeted) {
      enemy.typedText.setColor(C.ACCENT_DIM);
      enemy.nextText.setColor(C.ACCENT);
      enemy.restText.setColor(C.WHITE);
      enemy.labelBg.setStrokeStyle(1, C.ACCENT_HEX, 0.9);
    } else if (enemy.isPowerup) {
      enemy.typedText.setColor(C.ACCENT_DIM);
      enemy.nextText.setColor(C.ACCENT);
      enemy.restText.setColor(C.ACCENT);
      enemy.labelBg.setStrokeStyle(1, C.ACCENT_HEX, 0.65);
    } else if (enemy.type === 'bomber') {
      enemy.typedText.setColor(C.TYPED);
      enemy.nextText.setColor(C.WARN);
      enemy.restText.setColor(C.WHITE);
      enemy.labelBg.setStrokeStyle(1, C.WARN_HEX, 0.65);
    } else {
      enemy.typedText.setColor(C.TYPED);
      enemy.nextText.setColor(C.WHITE);
      enemy.restText.setColor(C.TEXT_SOFT);
      enemy.labelBg.setStrokeStyle(1, C.BORDER_HEX, 0.85);
    }

    const totalW = enemy.typedText.width + enemy.nextText.width + enemy.restText.width;
    let cursor = -totalW / 2;
    enemy.typedText.x = cursor;
    cursor += enemy.typedText.width;
    enemy.nextText.x = cursor;
    cursor += enemy.nextText.width;
    enemy.restText.x = cursor;

    const bgW = Math.max(28, totalW + 16);
    const bgH = enemy.isBoss ? 28 : 22;
    enemy.labelBg.setSize(bgW, bgH);
    enemy.labelBg.setDisplaySize(bgW, bgH);
    enemy.labelBg.setVisible(enemy.progress < enemy.word.length);
  }

  updateAll(dt, speedFactor, wave, targetedEnemy, onBreach) {
    const width = this.scene.scale.width;

    for (const enemy of [...this.enemies]) {
      if (!enemy.active) continue;

      enemy.swayPhase += enemy.swaySpeed * dt;
      enemy.knockY = Phaser.Math.Linear(enemy.knockY, 0, dt * 9);

      if (enemy.isBoss) {
        enemy.y += enemy.speed * (enemy.y < 144 ? 2.4 : 0.32) * speedFactor * dt;
        enemy.x = Phaser.Math.Clamp(width / 2 + Math.sin(enemy.swayPhase) * enemy.swayAmp, 120, width - 120);
      } else {
        enemy.y += enemy.speed * speedFactor * dt;
        enemy.x = Phaser.Math.Clamp(enemy.baseX + Math.sin(enemy.swayPhase) * enemy.swayAmp, 75, width - 75);
      }

      // Stealth behaviour: periodically hides word unless currently targeted
      if (enemy.type === 'stealth') {
        enemy.stealthTimer += dt;
        const isLocked = enemy === targetedEnemy;
        const cycle = enemy.stealthTimer % 4.4;
        const hidden = !isLocked && cycle > 2.7;
        const targetAlpha = hidden ? 0.14 : 1;
        enemy.labelBg.setAlpha(Phaser.Math.Linear(enemy.labelBg.alpha, hidden ? 0.25 : 0.82, dt * 8));
        enemy.typedText.setAlpha(Phaser.Math.Linear(enemy.typedText.alpha, targetAlpha, dt * 8));
        enemy.nextText.setAlpha(Phaser.Math.Linear(enemy.nextText.alpha, targetAlpha, dt * 8));
        enemy.restText.setAlpha(Phaser.Math.Linear(enemy.restText.alpha, targetAlpha, dt * 8));
        enemy.ship.setAlpha(Phaser.Math.Linear(enemy.ship.alpha, hidden ? 0.45 : 1, dt * 8));
      }

      // Gentle tumble rotation for pure rocky asteroids (not comets with upward tails or powerups)
      if (enemy.type === 'fighter' || enemy.type === 'tank') {
        enemy.ship.rotation += (enemy.type === 'tank' ? 0.25 : 0.45) * speedFactor * dt;
      }

      // Hit flash feedback
      if (enemy.hitFlash > 0) {
        enemy.hitFlash = Math.max(0, enemy.hitFlash - dt * 8);
        enemy.ship.setScale(1 + enemy.hitFlash * 0.09);
      } else {
        enemy.ship.setScale(1);
      }

      enemy.container.setPosition(enemy.x, enemy.y + enemy.knockY);

      if (enemy.y >= NS_CONFIG.DEFENSE_LINE_Y - (enemy.isBoss ? 22 : 10)) {
        onBreach(enemy);
      }
    }
  }

  remove(enemy) {
    if (!enemy || !enemy.active) return;
    enemy.active = false;
    if (enemy.container) enemy.container.destroy();
    this.enemies = this.enemies.filter(item => item !== enemy);
  }
}
