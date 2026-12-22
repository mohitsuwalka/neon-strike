class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  init(data) {
    this.modeId = (data && data.mode && NS_CONFIG.MODES[data.mode]) ? data.mode : 'classic';
    this.mode = NS_CONFIG.MODES[this.modeId];
  }

  create() {
    const { width, height } = this.scale;
    const C = NS_CONFIG.COLORS;
    const save = NS_STORAGE.load();
    this.settings = save.settings;
    this.cameras.main.setBackgroundColor(C.BG);

    // Core modular systems
    this.wordManager = new WordManager(this.modeId);
    this.scoring = new ScoringSystem(this.settings.difficulty, this.modeId);
    this.typing = new TypingSystem(this);
    this.powerups = new PowerupManager();
    this.weapons = new WeaponSystem(this, save.selectedWeapon, save.unlockedWeapons);
    this.enemyManager = new EnemyManager(this, this.wordManager, this.settings.difficulty);

    // Run state
    this.lives = this.mode.lives;
    this.wave = 1;
    this.waveKills = 0;
    this.waveQuota = this.getWaveQuota(1);
    this.bossActive = false;
    this.bossCount = 0;
    this.finished = false;
    this.paused = false;
    this.survivalMs = 0;
    this.timeLeftMs = this.mode.timeLimitSec > 0 ? this.mode.timeLimitSec * 1000 : 0;
    this.hudTimer = 0;

    // Player animation state
    this.playerX = width / 2;
    this.playerTargetX = width / 2;
    this.playerY = NS_CONFIG.PLAYER_Y;
    this.playerAngle = 0;
    this.playerRecoil = 0;
    this.playerInvulnMs = 0;
    this.thrusterPhase = 0;
    this.starSpeedMult = 1;

    // Backdrop & perimeter
    this.backdrop = NS_SHIPS.createSpaceBackdrop(this, width, height, this.settings.quality);
    this.add.line(0, 0, 56, NS_CONFIG.DEFENSE_LINE_Y, width - 56, NS_CONFIG.DEFENSE_LINE_Y, C.BORDER_HEX, 0.85)
      .setOrigin(0, 0).setDepth(-2);

    // Player ship & targeting reticle
    this.playerRig = NS_SHIPS.createPlayerShip(this, this.playerX, this.playerY, save.selectedShip);
    this.reticle = NS_SHIPS.createReticle(this);
    this.reticleX = this.playerX;
    this.reticleY = height / 2;
    this.reticleRadius = 26;

    // HUD
    this.buildHud();
    if (window.NS_UI) {
      window.NS_UI.showGameHudExtras(this.mode.name);
    }

    // Start mode wave / boss
    if (this.modeId === 'boss_rush') {
      this.time.delayedCall(450, () => { if (!this.finished) this.spawnBoss(); });
    } else {
      this.scheduleNextSpawn(NS_CONFIG.PACING.initialSpawnDelayMs);
      this.enemyManager.spawnWaveEnemy(this.wave, this.modeId);
      this.showBanner(`${this.mode.name}`, C.WHITE, 900);
    }

    // Input wiring with cleanup
    this.onKeyDown = (event) => this.handleKeyDown(event);
    this.input.keyboard.on('keydown', this.onKeyDown, this);
    this.onMobileInput = (event) => this.handleMobileChar(event.detail);
    window.addEventListener('ns-mobile-char', this.onMobileInput);
    this.onPauseToggle = () => this.togglePause();
    window.addEventListener('ns-toggle-pause', this.onPauseToggle);

    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown', this.onKeyDown, this);
      window.removeEventListener('ns-mobile-char', this.onMobileInput);
      window.removeEventListener('ns-toggle-pause', this.onPauseToggle);
      if (this.spawnEvent) this.spawnEvent.remove(false);
      if (this.weapons) this.weapons.clearAll();
    });
  }

  buildHud() {
    const { width, height } = this.scale;
    const C = NS_CONFIG.COLORS;

    this.scoreText = this.add.text(28, 20, 'SCORE  0', {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize: '17px', fontStyle: 'bold', color: C.WHITE
    }).setDepth(20);

    this.metricsText = this.add.text(28, 46, 'WPM 0   ·   ACC 100%', {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize: '11px', color: C.GREY
    }).setDepth(20);

    this.waveText = this.add.text(width / 2, 18, this.mode.timeLimitSec > 0 ? this.formatTime(this.timeLeftMs) : 'WAVE  1', {
      fontFamily: NS_CONFIG.FONT_FAMILY, fontSize: '13px', fontStyle: 'bold', color: C.GREY, letterSpacing: 2.2
    }).setOrigin(0.5, 0).setDepth(20);

    this.waveBarBg = this.add.rectangle(width / 2, 42, 136, 2, 0x1c222d, 1).setDepth(20);
    this.waveBarFill = this.add.rectangle(width / 2 - 68, 42, 0, 2, C.ACCENT_HEX, 0.92).setOrigin(0, 0.5).setDepth(21);

    this.comboText = this.add.text(width / 2, 56, '', {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize: '12px', color: C.ACCENT
    }).setOrigin(0.5, 0).setDepth(20);

    this.livesLabel = this.add.text(width - 28, 20, 'HULL', {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize: '11px', color: C.GREY
    }).setOrigin(1, 0).setDepth(20);

    this.lifePips = [];
    for (let i = 0; i < NS_CONFIG.MAX_LIVES; i++) {
      const pip = this.add.polygon(width - 34 - i * 16, 46, [0, -5, 5, 0, 0, 5, -5, 0], C.ACCENT_HEX, 1).setDepth(20);
      this.lifePips.push(pip);
    }
    this.updateLivesDisplay();

    this.buffText = this.add.text(width - 28, 64, '', {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize: '11px', color: C.ACCENT
    }).setOrigin(1, 0).setDepth(20);

    this.helpText = this.add.text(width / 2, height - 18, 'TYPE TO FIRE  ·  1-5 WEAPONS  ·  TAB CLEAR  ·  P PAUSE', {
      fontFamily: NS_CONFIG.FONT_FAMILY, fontSize: '10px', color: C.GREY_DIM, letterSpacing: 1.4
    }).setOrigin(0.5).setDepth(20);

    // Bottom-left minimal active weapon readout
    this.weaponNameText = this.add.text(28, height - 42, '', {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize: '11px', fontStyle: 'bold', color: C.ACCENT
    }).setDepth(20);

    this.weaponAmmoText = this.add.text(28, height - 24, '', {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize: '10px', color: C.GREY
    }).setDepth(20);

    this.weaponCdBg = this.add.rectangle(195, height - 34, 72, 3, 0x1c222d, 1).setOrigin(0, 0.5).setDepth(20);
    this.weaponCdFill = this.add.rectangle(195, height - 34, 0, 3, C.ACCENT_HEX, 0.9).setOrigin(0, 0.5).setDepth(21);
    this.updateWeaponHud();

    this.bannerText = this.add.text(width / 2, height * 0.42, '', {
      fontFamily: NS_CONFIG.FONT_FAMILY, fontSize: '26px', fontStyle: 'bold', color: C.WHITE, letterSpacing: 5
    }).setOrigin(0.5).setAlpha(0).setDepth(25);
  }

  formatTime(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  getWaveQuota(wave) {
    return 6 + Math.min(wave * 2, 16);
  }

  getSpawnDelay() {
    const P = NS_CONFIG.PACING;
    const diff = NS_CONFIG.DIFFICULTIES[this.settings.difficulty] || NS_CONFIG.DIFFICULTIES.standard;
    if (this.bossActive) return P.bossSpawnCheckMs * diff.spawnMult;

    const wIdx = Math.max(0, this.wave - 1);
    const base = wIdx < P.waveSpawnDelayMs.length
      ? P.waveSpawnDelayMs[wIdx]
      : Math.max(P.minSpawnDelayMs, P.waveSpawnDelayMs[P.waveSpawnDelayMs.length - 1] - (wIdx - P.waveSpawnDelayMs.length + 1) * P.waveSpawnStepAfterMs);
    return base * diff.spawnMult;
  }

  scheduleNextSpawn(delayMs) {
    if (this.spawnEvent) this.spawnEvent.remove(false);
    if (this.finished) return;
    this.spawnEvent = this.time.delayedCall(delayMs, () => {
      if (this.finished || this.paused) {
        this.scheduleNextSpawn(400);
        return;
      }
      if (this.bossActive) {
        // Comets and bosses never fire projectiles or spawn attacking drones.
        this.scheduleNextSpawn(1200);
        return;
      } else if (this.modeId !== 'boss_rush') {
        this.enemyManager.spawnWaveEnemy(this.wave, this.modeId);
      }
      this.scheduleNextSpawn(this.getSpawnDelay());
    });
  }

  spawnBoss() {
    if (this.finished || this.bossActive) return;
    this.bossActive = true;
    this.bossCount++;
    this.enemyManager.spawnBoss(this.wave, this.bossCount);
    NS_AUDIO.bossAppear();
    this.showBanner(`BOSS  WAVE  ${this.wave}`, NS_CONFIG.COLORS.ACCENT, 1400);
    this.cameras.main.shake(190, 0.003);
    this.updateWaveBar();
  }

  togglePause() {
    if (this.finished) return;
    this.paused = !this.paused;
    if (window.NS_UI) {
      if (this.paused) window.NS_UI.showPause();
      else window.NS_UI.hidePause();
    }
  }

  handleKeyDown(event) {
    if (event.key === 'Escape') {
      // Let HTML settings modal handle its own Escape when opened from Pause.
      if (window.NS_UI && window.NS_UI.activeModal === 'settings') {
        return;
      }
      if (this.finished) {
        this.scene.start('MenuScene');
        return;
      }
      if (this.paused) {
        this.togglePause();
        return;
      }
      if (this.settings.clearOnEscape && this.typing.getTarget()) {
        this.typing.clearTarget();
        this.reticle.setVisible(false);
        return;
      }
      this.togglePause();
      return;
    }

    if (this.finished) {
      if (event.key === 'Enter') {
        if (window.NS_UI) window.NS_UI.hideAll();
        this.scene.restart({ mode: this.modeId });
      }
      return;
    }

    if ((event.key === 'p' || event.key === 'P') && event.ctrlKey) {
      event.preventDefault();
      this.togglePause();
      return;
    }

    if (this.paused) return;

    if (event.key === 'Tab' || event.key === 'Backspace') {
      event.preventDefault();
      this.typing.clearTarget();
      this.reticle.setVisible(false);
      return;
    }

    // Quick weapon switch with keys 1-5
    if (/^[1-5]$/.test(event.key) && !event.ctrlKey && !event.altKey && !event.metaKey) {
      const map = { '1': 'pulse', '2': 'triple', '3': 'rapid', '4': 'plasma', '5': 'missile' };
      const chosen = map[event.key];
      if (this.weapons.switchWeapon(chosen)) {
        NS_AUDIO.uiClick();
        this.updateWeaponHud();
        this.showBanner(this.weapons.getActiveDef().name, chosen === 'plasma' || chosen === 'missile' ? NS_CONFIG.COLORS.PURPLE : NS_CONFIG.COLORS.ACCENT, 650);
      }
      return;
    }

    if (event.ctrlKey || event.altKey || event.metaKey || event.key.length !== 1) return;
    this.processTypingChar(event.key);
  }

  handleMobileChar(ch) {
    if (this.finished || this.paused) return;
    if (ch === 'TAB') {
      this.typing.clearTarget();
      this.reticle.setVisible(false);
      return;
    }
    this.processTypingChar(ch);
  }

  processTypingChar(ch) {
    const result = this.typing.processChar(
      ch,
      this.enemyManager.getActive(),
      this.playerX,
      this.settings.caseSensitive
    );
    if (result.status === 'ignore') return;

    if (result.status === 'miss') {
      this.scoring.recordKeystroke(false);
      this.updateCombo();
      this.scoreText.setText(`SCORE  ${this.scoring.score.toLocaleString()}`);
      this.updateMetricsDisplay();
      NS_AUDIO.miss();

      if (result.enemy && result.enemy.active) {
        this.tweens.add({
          targets: result.enemy.labelBg,
          x: 5, duration: 40, yoyo: true, repeat: 2,
          onComplete: () => { if (result.enemy.labelBg) result.enemy.labelBg.x = 0; }
        });
      } else {
        this.cameras.main.shake(50, 0.0016);
      }
      return;
    }

    // Valid hit -> fire real physical projectile!
    const enemy = result.enemy;
    this.scoring.recordKeystroke(true);
    this.enemyManager.updateLabel(enemy, true);
    this.fireProjectile(enemy, result.completed);
    this.updateCombo();
    this.updateWeaponHud();

    if (result.completed) {
      // Do NOT destroy immediately: mark completed & release lock so player can keep typing
      // while the final projectile physically flies to and impacts the comet.
      enemy.completed = true;
      enemy.pendingIsPerfect = result.isPerfect;
      this.typing.clearTarget();
      this.reticle.setVisible(false);
    }
  }

  handleWordComplete(enemy, isPerfect) {
    // Guard against duplicate destruction / duplicate scoring.
    if (!enemy || !enemy.active || enemy.destroyed) return;

    this.scoring.wordsCompleted++;
    if (this.typing.getTarget() === enemy) {
      this.typing.clearTarget();
      this.reticle.setVisible(false);
    }

    if (enemy.isPowerup) {
      enemy.destroyed = true;
      this.activatePowerup(enemy);
      this.enemyManager.remove(enemy);
      return;
    }

    const { total, critBonus } = this.scoring.calculateWordPoints(enemy, isPerfect, this.powerups.isRapidFire());
    this.scoring.addPoints(total);
    this.scoreText.setText(`SCORE  ${this.scoring.score.toLocaleString()}`);

    if (critBonus > 0 && !enemy.isDrone) {
      NS_AUDIO.critical();
      this.spawnPopup(enemy.x, enemy.y - 16, `CRIT +${total}`, NS_CONFIG.COLORS.ACCENT, true);
    } else {
      this.spawnPopup(enemy.x, enemy.y, `+${total}`, NS_CONFIG.COLORS.GREY, false);
    }

    // Multi-HP enemies (Tank & Boss)
    if (enemy.hp > 1) {
      enemy.hp--;
      enemy.progress = 0;
      enemy.completed = false;
      enemy.pendingIsPerfect = false;
      enemy.hadMistake = false;
      enemy.word = this.wordManager.pickWord(enemy.isBoss ? 'boss' : enemy.type, this.wave, this.enemyManager.getActive());
      enemy.y = Math.max(enemy.isBoss ? 78 : 40, enemy.y - (enemy.isBoss ? 36 : 24));
      if (enemy.hpBarFill) {
        enemy.hpBarFill.setDisplaySize(enemy.hpBarWidth * (enemy.hp / enemy.maxHp), enemy.hpBarFill.height);
      }
      this.enemyManager.updateLabel(enemy, false);
      this.spawnExplosion(enemy.x, enemy.y, enemy.isBoss ? 14 : 9, enemy.isBoss ? 1.45 : 1.05);
      NS_AUDIO.destroy(false);
      this.cameras.main.shake(120, 0.003);
      return;
    }

    // Fully destroyed (mark destroyed immediately so it can only explode once).
    enemy.destroyed = true;
    this.scoring.enemiesDestroyed++;
    if (enemy.isBoss) {
      this.scoring.bossesDefeated++;
      this.spawnBossExplosion(enemy.x, enemy.y);
      NS_AUDIO.destroy(true);
      const dropX = enemy.x;
      const dropY = enemy.y;
      this.enemyManager.remove(enemy);
      this.bossActive = false;
      this.enemyManager.spawnPowerup(dropX, Math.max(60, dropY));
      this.advanceWave();
      return;
    }

    const heavy = enemy.type === 'tank' || enemy.type === 'bomber';
    this.spawnExplosion(enemy.x, enemy.y, heavy ? 14 : 9, heavy ? 1.25 : 1);
    NS_AUDIO.destroy(heavy);
    this.enemyManager.remove(enemy);

    if (!enemy.isDrone) {
      this.waveKills++;
      this.updateWaveBar();
      if (!this.bossActive && this.modeId !== 'boss_rush' && this.waveKills >= this.waveQuota) {
        this.advanceWave();
      }
    }

    // Earnable power-up drops
    if (this.powerups.canDrop() && (this.scoring.combo >= 14 || Math.random() < 0.2)) {
      this.powerups.consumeDropCooldown();
      this.enemyManager.spawnPowerup(enemy.x, Math.max(40, enemy.y - 10));
    }
  }

  advanceWave() {
    this.wave++;
    this.waveKills = 0;
    this.waveQuota = this.getWaveQuota(this.wave);
    if (this.mode.timeLimitSec <= 0) {
      this.waveText.setText(`WAVE  ${this.wave}`);
    }
    this.updateWaveBar();

    const bossDue = this.mode.bossEvery > 0 && this.wave % this.mode.bossEvery === 0;
    if (bossDue) {
      this.time.delayedCall(650, () => {
        if (!this.finished) this.spawnBoss();
      });
    } else if (this.modeId !== 'boss_rush') {
      this.showBanner(`WAVE  ${this.wave}`, NS_CONFIG.COLORS.WHITE, 900);
    }
    if (this.modeId !== 'boss_rush') {
      this.scheduleNextSpawn(1150);
    }
  }

  activatePowerup(enemy) {
    const C = NS_CONFIG.COLORS;
    const res = this.powerups.activate(enemy.powerupType);
    NS_AUDIO.powerup();
    this.spawnRing(enemy.x, enemy.y, 12, 96, 360, C.ACCENT_HEX, 0.85);
    this.showBanner(res.label, C.ACCENT, 950);

    if (res.type === 'rapid') {
      this.weapons.grantTempUpgrade('rapid', NS_CONFIG.POWERUPS.RAPID_DURATION_MS);
      this.updateWeaponHud();
    } else if (res.type === 'weapon' && res.weaponId) {
      this.weapons.grantTempUpgrade(res.weaponId, 11000);
      this.updateWeaponHud();
    } else if (res.type === 'shield' && res.bonus) {
      this.scoring.addPoints(NS_CONFIG.POWERUPS.BONUS_FULL_LIFE);
      this.scoreText.setText(`SCORE  ${this.scoring.score.toLocaleString()}`);
    } else if (res.type === 'emp') {
      this.spawnRing(this.playerX, this.playerY, 20, 920, 620, C.ACCENT_HEX, 0.72);
      this.cameras.main.shake(180, 0.004);
      const list = this.enemyManager.getActive();
      for (const t of list) {
        if (t === enemy || t.isPowerup) continue;
        if (t.isBoss) {
          t.hp = Math.max(1, t.hp - 1);
          if (t.hpBarFill) t.hpBarFill.setDisplaySize(t.hpBarWidth * (t.hp / t.maxHp), t.hpBarFill.height);
          this.spawnExplosion(t.x, t.y, 12, 1.3);
        } else {
          if (t.destroyed) continue;
          t.destroyed = true;
          this.scoring.addPoints(t.word.length * 8);
          this.scoring.enemiesDestroyed++;
          this.spawnExplosion(t.x, t.y, 8, 0.9);
          this.enemyManager.remove(t);
          if (!t.isDrone) this.waveKills++;
        }
      }
      this.scoreText.setText(`SCORE  ${this.scoring.score.toLocaleString()}`);
      this.updateWaveBar();
      if (!this.bossActive && this.modeId !== 'boss_rush' && this.waveKills >= this.waveQuota) {
        this.advanceWave();
      }
    }
  }

  fireProjectile(enemy, isFinisher) {
    const dx = enemy.x - this.playerX;
    const dy = enemy.y - this.playerY;
    this.playerAngle = Math.atan2(dy, dx) + Math.PI / 2;
    const def = this.weapons.getActiveDef();
    this.playerRecoil = def.id === 'plasma' ? 9 : def.id === 'missile' ? 7 : 5;
    this.playerTargetX = Phaser.Math.Clamp(this.scale.width / 2 + (enemy.x - this.scale.width / 2) * 0.14, 120, this.scale.width - 120);

    const sx = this.playerX + Math.sin(this.playerAngle) * 26;
    const sy = this.playerY - Math.cos(this.playerAngle) * 26;

    // Subtle muzzle flash tinted to active weapon
    this.playerRig.muzzle.setFillStyle(def.colorHex, 0.95);
    this.playerRig.muzzle.setAlpha(0.95).setScale(def.id === 'plasma' ? 1.65 : 1.15);
    this.tweens.add({ targets: this.playerRig.muzzle, alpha: 0, scale: 0.35, duration: 95 });

    // Launch real physical bullet object(s)
    this.weapons.fire(sx, sy, this.playerAngle, enemy, isFinisher, this.scoring.combo);
  }

  handleProjectileImpact(projectile, enemy, isFinisherHit = false) {
    if (!enemy || !enemy.active || enemy.destroyed) return;
    const heavy = projectile.weaponId === 'plasma' || projectile.weaponId === 'missile';
    enemy.hitFlash = 1;
    enemy.knockY = Math.max(-16, enemy.knockY - (enemy.isBoss ? (heavy ? 5 : 2.5) : (heavy ? 12 : 7)));

    // Subtle impact burst & spark particles
    const impactR = heavy ? 8 : 4;
    const impact = this.add.circle(projectile.x, projectile.y, impactR, projectile.colorHex, 0.88).setDepth(12);
    this.tweens.add({ targets: impact, scale: heavy ? 2.5 : 2.0, alpha: 0, duration: heavy ? 200 : 130, onComplete: () => impact.destroy() });

    const sparkCount = this.settings.quality === 'low' ? 2 : (heavy ? 6 : 3);
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Phaser.Math.Between(10, heavy ? 32 : 20);
      const spark = this.add.rectangle(projectile.x, projectile.y, heavy ? 5 : 3, 1.5, projectile.colorHex, 0.9)
        .setRotation(a).setDepth(12);
      this.tweens.add({
        targets: spark,
        x: projectile.x + Math.cos(a) * d,
        y: projectile.y + Math.sin(a) * d,
        alpha: 0,
        duration: 160,
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy()
      });
    }

    // Only trigger word-completion explosion & scoring once the ACTUAL final projectile hits!
    if (isFinisherHit && enemy.completed && !enemy.destroyed) {
      this.handleWordComplete(enemy, enemy.pendingIsPerfect);
      return;
    }

    // Bonus splash/spread chip damage credit when stray bullets hit another enemy
    if (projectile.targetId !== enemy.id && !enemy.isPowerup) {
      const chip = Math.max(2, Math.round(projectile.damage * 4));
      this.scoring.addPoints(chip);
      this.scoreText.setText(`SCORE  ${this.scoring.score.toLocaleString()}`);
    }

    NS_AUDIO.impact(heavy);
  }

  updateWeaponHud() {
    if (!this.weaponNameText || !this.weapons) return;
    const def = this.weapons.getActiveDef();
    const isPurple = def.id === 'plasma' || def.id === 'missile';
    this.weaponNameText.setText(`[${def.key}] ${def.name}`).setColor(isPurple ? NS_CONFIG.COLORS.PURPLE : NS_CONFIG.COLORS.ACCENT);

    const tempStr = this.weapons.tempWeaponMs > 0 ? `  ·  UPGRADE ${(this.weapons.tempWeaponMs / 1000).toFixed(1)}s` : '';
    this.weaponAmmoText.setText(`AMMO: ${this.weapons.getAmmoText()}  ·  DMG ${def.damage}${tempStr}`);

    const cdPct = 1 - this.weapons.getCooldownPct();
    this.weaponCdFill.setDisplaySize(Math.max(0.01, 72 * cdPct), 3);
    this.weaponCdFill.setFillStyle(def.colorHex, 0.92);
  }

  spawnRing(x, y, startR, endR, duration, color, alpha) {
    const ring = this.add.circle(x, y, startR).setDepth(11);
    ring.setStrokeStyle(1.6, color, alpha);
    this.tweens.add({ targets: ring, scale: endR / startR, alpha: 0, duration, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  }

  spawnExplosion(x, y, count = 9, scale = 1) {
    const C = NS_CONFIG.COLORS;
    this.spawnRing(x, y, 6 * scale, 34 * scale, 260, C.ACCENT_HEX, 0.8);
    const flash = this.add.circle(x, y, 7 * scale, C.WHITE_HEX, 0.9).setDepth(12);
    this.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 165, onComplete: () => flash.destroy() });

    const shards = this.settings.quality === 'low' ? Math.max(4, Math.floor(count / 2)) : count;
    for (let i = 0; i < shards; i++) {
      const a = (Math.PI * 2 * i) / shards + Phaser.Math.FloatBetween(-0.22, 0.22);
      const dist = Phaser.Math.Between(24, 58) * scale;
      const shard = this.add.rectangle(x, y, 6 * scale, 1.8, i % 3 === 0 ? C.ACCENT_HEX : C.WHITE_HEX, 0.9)
        .setRotation(a).setDepth(12);
      this.tweens.add({
        targets: shard, x: x + Math.cos(a) * dist, y: y + Math.sin(a) * dist,
        alpha: 0, scaleX: 0.3, duration: Phaser.Math.Between(220, 380), ease: 'Cubic.easeOut',
        onComplete: () => shard.destroy()
      });
    }
  }

  spawnBossExplosion(x, y) {
    this.cameras.main.shake(320, 0.006);
    this.spawnExplosion(x, y, 22, 2.1);
    this.time.delayedCall(120, () => this.spawnExplosion(x - 28, y + 10, 12, 1.3));
    this.time.delayedCall(220, () => this.spawnExplosion(x + 28, y - 8, 12, 1.3));
  }

  spawnPopup(x, y, text, color, large = false) {
    const popup = this.add.text(x, y, text, {
      fontFamily: NS_CONFIG.MONO_FAMILY, fontSize: large ? '15px' : '12px', fontStyle: 'bold', color
    }).setOrigin(0.5).setDepth(18);
    this.tweens.add({
      targets: popup, y: y - (large ? 40 : 24), alpha: 0, duration: large ? 760 : 500,
      ease: 'Cubic.easeOut', onComplete: () => popup.destroy()
    });
  }

  showBanner(text, color, holdMs = 850) {
    this.tweens.killTweensOf(this.bannerText);
    this.bannerText.setText(text).setColor(color).setAlpha(0).setScale(0.95);
    this.tweens.add({
      targets: this.bannerText, alpha: 0.92, scale: 1, duration: 180, hold: holdMs, yoyo: true, ease: 'Cubic.easeOut'
    });
  }

  updateLivesDisplay() {
    this.lifePips.forEach((pip, i) => pip.setVisible(i < this.lives));
  }

  updateWaveBar() {
    if (this.mode.timeLimitSec > 0) {
      const pct = Phaser.Math.Clamp(this.timeLeftMs / (this.mode.timeLimitSec * 1000), 0, 1);
      this.waveBarFill.setDisplaySize(Math.max(0.01, 136 * pct), 2);
      return;
    }
    const pct = this.bossActive ? 1 : Phaser.Math.Clamp(this.waveKills / Math.max(1, this.waveQuota), 0, 1);
    this.waveBarFill.setDisplaySize(Math.max(0.01, 136 * pct), 2);
  }

  updateCombo() {
    const c = this.scoring.combo;
    if (c >= NS_CONFIG.COMBO.SHOW_AT) {
      const mult = this.scoring.getMultiplier();
      this.comboText.setText(mult > 1 ? `COMBO  ${c}  ·  ×${mult}` : `COMBO  ${c}`);
      this.comboText.setScale(1.12);
      this.tweens.add({ targets: this.comboText, scale: 1, duration: 120 });
    } else {
      this.comboText.setText('');
    }
  }

  updateMetricsDisplay() {
    this.metricsText.setText(`WPM ${this.scoring.getWpm()}   ·   ACC ${this.scoring.getAccuracy()}%`);
  }

  handleBreach(enemy) {
    if (enemy.destroyed || enemy.completed) return;
    if (enemy.isPowerup) {
      this.enemyManager.remove(enemy);
      return;
    }

    const isBoss = enemy.isBoss;
    this.spawnExplosion(enemy.x, enemy.y, 10, isBoss ? 1.5 : 1);
    this.enemyManager.remove(enemy);
    if (isBoss) this.bossActive = false;

    if (this.typing.getTarget() === enemy) {
      this.typing.clearTarget();
      this.reticle.setVisible(false);
    }

    // Shield absorbs one hit!
    if (this.powerups.tryConsumeShield()) {
      this.spawnRing(this.playerX, this.playerY, 24, 96, 360, NS_CONFIG.COLORS.ACCENT_HEX, 0.9);
      this.showBanner('SHIELD ABSORBED HIT', NS_CONFIG.COLORS.ACCENT, 850);
      NS_AUDIO.powerup();
      if (isBoss) this.advanceWave();
      return;
    }

    NS_AUDIO.damage();
    this.lives = Math.max(0, this.lives - (isBoss ? 2 : 1));
    this.updateLivesDisplay();
    this.scoring.combo = 0;
    this.updateCombo();
    this.playerInvulnMs = 950;
    this.cameras.main.shake(230, 0.0055);
    this.spawnRing(this.playerX, this.playerY, 18, 95, 340, NS_CONFIG.COLORS.WHITE_HEX, 0.55);

    if (this.lives <= 0) {
      this.endGame();
    } else if (isBoss) {
      this.advanceWave();
    }
  }

  update(time, delta) {
    const dtMs = Math.min(delta, 50);
    const dt = dtMs / 1000;
    const { width, height } = this.scale;

    const starTarget = this.finished ? 0.35 : this.paused ? 0.15 : this.powerups.slowMs > 0 ? 0.45 : this.bossActive ? 1.5 : 1 + Math.min(this.wave * 0.05, 0.65);
    this.starSpeedMult = Phaser.Math.Linear(this.starSpeedMult, starTarget, dt * 3);
    NS_SHIPS.updateBackdrop(this.backdrop, dt, width, height, this.starSpeedMult);

    if (this.finished || this.paused) return;

    this.survivalMs += dtMs;
    this.scoring.tick(dtMs);
    this.powerups.tick(dtMs);
    this.weapons.tick(dtMs);

    // Timed modes countdown
    if (this.mode.timeLimitSec > 0) {
      this.timeLeftMs = Math.max(0, this.timeLeftMs - dtMs);
      this.waveText.setText(this.formatTime(this.timeLeftMs));
      this.updateWaveBar();
      if (this.timeLeftMs <= 0) {
        this.endGame();
        return;
      }
    }

    this.hudTimer += dtMs;
    if (this.hudTimer >= 120) {
      this.hudTimer = 0;
      this.updateMetricsDisplay();
      this.buffText.setText(this.powerups.getHudSummary());
      this.updateWeaponHud();
    }

    // Player ship rig animation
    this.thrusterPhase += dt * 16;
    const locked = this.typing.getTarget();
    if (!locked) {
      this.playerTargetX = width / 2;
      this.playerAngle = Phaser.Math.Angle.RotateTo(this.playerAngle, 0, dt * 4.5);
    } else {
      const dx = locked.x - this.playerX;
      const dy = locked.y - this.playerY;
      this.playerAngle = Phaser.Math.Angle.RotateTo(this.playerAngle, Math.atan2(dy, dx) + Math.PI / 2, dt * 10);
    }
    this.playerX = Phaser.Math.Linear(this.playerX, this.playerTargetX, dt * 4.5);
    this.playerRecoil = Phaser.Math.Linear(this.playerRecoil, 0, dt * 14);
    this.playerRig.container.setPosition(this.playerX, this.playerY + this.playerRecoil);
    this.playerRig.container.setRotation(this.playerAngle);
    this.playerRig.thruster.scaleY = 0.85 + Math.sin(this.thrusterPhase) * 0.2;
    this.playerRig.shieldRing.setVisible(this.powerups.shieldActive);

    if (this.playerInvulnMs > 0) {
      this.playerInvulnMs = Math.max(0, this.playerInvulnMs - dtMs);
      this.playerRig.container.setAlpha(Math.floor(this.playerInvulnMs / 80) % 2 === 0 ? 0.35 : 1);
    } else {
      this.playerRig.container.setAlpha(1);
    }

    // Enemies update
    this.enemyManager.updateAll(dt, this.powerups.getSpeedFactor(), this.wave, locked, (e) => {
      if (!this.finished) this.handleBreach(e);
    });

    // Real physical projectiles update & swept collision detection
    this.weapons.update(dt, this.enemyManager.getActive(), (p, hitEnemy, isFinisherHit) => {
      this.handleProjectileImpact(p, hitEnemy, isFinisherHit);
    });

    // Reticle tracking
    if (locked && locked.active) {
      this.reticle.setVisible(true);
      this.reticleX = Phaser.Math.Linear(this.reticleX, locked.x, dt * 18);
      this.reticleY = Phaser.Math.Linear(this.reticleY, locked.y + locked.knockY, dt * 18);
      this.reticleRadius = Phaser.Math.Linear(this.reticleRadius, locked.radius + 9, dt * 14);
      NS_SHIPS.drawReticle(this.reticle, this.reticleX, this.reticleY, this.reticleRadius, 0.72 + Math.sin(time * 0.009) * 0.18);
    } else {
      this.reticle.setVisible(false);
    }
  }

  endGame() {
    this.finished = true;
    this.reticle.setVisible(false);
    if (this.spawnEvent) this.spawnEvent.remove(false);
    NS_AUDIO.gameOver();

    const summary = {
      mode: this.modeId,
      score: this.scoring.score,
      wave: this.wave,
      wpm: this.scoring.getWpm(),
      accuracy: this.scoring.getAccuracy(),
      maxCombo: this.scoring.maxCombo,
      words: this.scoring.wordsCompleted,
      enemies: this.scoring.enemiesDestroyed,
      bosses: this.scoring.bossesDefeated,
      criticals: this.scoring.criticals,
      survivalSec: Math.round(this.survivalMs / 1000),
      correctKeystrokes: this.scoring.correctKeystrokes,
      totalKeystrokes: this.scoring.totalKeystrokes
    };

    const result = NS_STORAGE.recordRun(summary);

    if (window.NS_UI) {
      window.NS_UI.showGameOver(summary, result);
    }
  }
}
