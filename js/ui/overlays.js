const NS_UI = {
  initialized: false,
  root: null,
  activeModal: null,
  soundBtn: null,
  gameSoundBtn: null,
  menuSoundBar: null,
  siteBrandBar: null,
  gameBrandMini: null,
  gameBar: null,
  mobileInput: null,

  init() {
    if (this.initialized) return;
    this.root = document.getElementById('ui-layer');
    if (!this.root) return;
    this.initialized = true;

    this.soundBtn = document.getElementById('btn-global-sound');
    this.gameSoundBtn = document.getElementById('btn-game-sound');
    this.menuSoundBar = document.getElementById('menu-sound-bar');
    this.siteBrandBar = document.getElementById('site-brand-bar');
    this.gameBrandMini = document.getElementById('game-brand-mini');
    this.gameBar = document.getElementById('game-quick-bar');
    this.mobileInput = document.getElementById('mobile-typing-input');

    const brandLink = document.getElementById('brand-home-link');
    if (brandLink) {
      brandLink.addEventListener('click', (e) => {
        e.preventDefault();
        NS_AUDIO.uiClick();
        if (this.activeModal && this.activeModal !== 'menu') {
          this.showMenu();
        }
      });
    }

    this.updateSoundButton();

    const toggleMute = () => {
      const s = NS_STORAGE.getSettings();
      NS_STORAGE.updateSettings({ muted: !s.muted });
      this.updateSoundButton();
      NS_AUDIO.uiClick();
    };
    if (this.soundBtn) this.soundBtn.addEventListener('click', toggleMute);
    if (this.gameSoundBtn) this.gameSoundBtn.addEventListener('click', toggleMute);

    const pauseBtn = document.getElementById('btn-game-pause');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('ns-toggle-pause'));
      });
    }

    const kbBtn = document.getElementById('btn-mobile-kb');
    if (kbBtn && this.mobileInput) {
      kbBtn.addEventListener('click', () => {
        this.mobileInput.focus();
      });
    }

    if (this.mobileInput) {
      this.mobileInput.addEventListener('input', () => {
        const val = this.mobileInput.value;
        if (val) {
          for (const ch of val) {
            window.dispatchEvent(new CustomEvent('ns-mobile-char', { detail: ch }));
          }
          this.mobileInput.value = '';
        }
      });
      this.mobileInput.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' || e.key === 'Tab') {
          window.dispatchEvent(new CustomEvent('ns-mobile-char', { detail: 'TAB' }));
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.activeModal === 'menu') {
        e.preventDefault();
        NS_AUDIO.uiClick();
        this.getMenuScene()?.startMode('classic');
        return;
      }
      if (e.key === 'Escape' && ['modes', 'hangar', 'howto', 'stats', 'settings'].includes(this.activeModal)) {
        NS_AUDIO.uiClick();
        if (this.activeModal === 'settings' && this.getGameScene()?.paused) {
          this.showPause();
        } else {
          this.showMenu();
        }
      }
    });
  },

  updateSoundButton() {
    const muted = NS_STORAGE.getSettings().muted;
    if (this.soundBtn) this.soundBtn.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
    if (this.gameSoundBtn) this.gameSoundBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
  },

  getMenuScene() {
    return window.neonStrikeGame?.scene?.getScene('MenuScene');
  },

  getGameScene() {
    return window.neonStrikeGame?.scene?.getScene('GameScene');
  },

  showGameHudExtras() {
    this.init();
    if (this.menuSoundBar) this.menuSoundBar.style.display = 'none';
    if (this.siteBrandBar) this.siteBrandBar.style.display = 'none';
    if (this.gameBrandMini) this.gameBrandMini.classList.add('is-visible');
    if (this.gameBar) this.gameBar.classList.add('is-visible');
  },

  hideGameHudExtras() {
    this.init();
    if (this.menuSoundBar) this.menuSoundBar.style.display = 'flex';
    if (this.siteBrandBar) this.siteBrandBar.style.display = 'flex';
    if (this.gameBrandMini) this.gameBrandMini.classList.remove('is-visible');
    if (this.gameBar) this.gameBar.classList.remove('is-visible');
  },

  hideAll() {
    this.init();
    if (!this.root) return;
    this.root.classList.remove('is-visible', 'ns-scrim');
    this.root.innerHTML = '';
    this.activeModal = null;
  },

  render(html, useScrim = false) {
    this.init();
    if (!this.root) return;
    this.root.innerHTML = html;
    this.root.classList.toggle('ns-scrim', useScrim);
    this.root.classList.add('is-visible');
  },

  // -------------------- MAIN MENU --------------------

  showMenu() {
    this.activeModal = 'menu';
    const save = NS_STORAGE.load();
    const xpNeeded = NS_STORAGE.xpForLevel(save.level);
    const xpPct = Math.min(100, Math.round((save.xp / xpNeeded) * 100));
    const dailyDone = NS_STORAGE.isDailyCompleted();

    this.render(`
      <div class="ns-menu-wrap">
        <div class="ns-menu-logo-frame">
          <img src="assets/neon-strike-logo.png" alt="NEON STRIKE" class="ns-menu-logo-img" />
        </div>
        <div class="ns-brand-eyebrow">TYPING SPACE DEFENCE</div>

        <div class="ns-meta-strip">
          <span>BEST <strong>${save.stats.bestScore.toLocaleString()}</strong></span>
          <span>·</span>
          <span>BEST WPM <strong class="accent">${save.stats.bestWpm}</strong></span>
          <span>·</span>
          <span>COINS <strong class="accent">${save.coins}</strong></span>
          <span>·</span>
          <span>LVL <strong>${save.level}</strong></span>
        </div>

        <div class="ns-xp-mini">
          <span>LVL ${save.level}</span>
          <div class="ns-bar-track"><div class="ns-bar-fill" style="width:${xpPct}%"></div></div>
          <span>${save.xp}/${xpNeeded} XP</span>
        </div>

        <div class="ns-menu-actions">
          <button class="ns-btn ns-btn-primary" id="ui-play">PLAY GAME</button>

          <button class="ns-btn ns-btn-daily" id="ui-daily">
            <span>DAILY CHALLENGE</span>
            <span class="ns-badge ${dailyDone ? 'ns-badge-muted' : ''}">${dailyDone ? 'COMPLETED' : '+150 XP'}</span>
          </button>

          <div class="ns-menu-grid">
            <button class="ns-btn" id="ui-modes">GAME MODES</button>
            <button class="ns-btn" id="ui-hangar">ARMORY &amp; SHIPS</button>
            <button class="ns-btn" id="ui-stats">STATISTICS</button>
            <button class="ns-btn" id="ui-settings">SETTINGS</button>
          </div>
          <button class="ns-btn ns-btn-ghost" id="ui-howto" style="width:100%">HOW TO PLAY</button>
        </div>
      </div>
    `, false);

    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('mouseenter', () => NS_AUDIO.uiHover());
      el.addEventListener('click', () => { NS_AUDIO.uiClick(); fn(); });
    };

    bind('ui-play', () => this.getMenuScene()?.startMode('classic'));
    bind('ui-daily', () => this.getMenuScene()?.startMode('daily'));
    bind('ui-modes', () => this.showModes());
    bind('ui-hangar', () => this.showHangar());
    bind('ui-stats', () => this.showStats());
    bind('ui-settings', () => this.showSettings('menu'));
    bind('ui-howto', () => this.showHowToPlay());
  },

  // -------------------- GAME MODES --------------------

  showModes() {
    this.activeModal = 'modes';
    const save = NS_STORAGE.load();
    const cards = Object.values(NS_CONFIG.MODES).map(m => {
      const best = (save.highScores[m.id] && save.highScores[m.id][0]) ? save.highScores[m.id][0].score : 0;
      const extra = m.timeLimitSec > 0 ? `${m.timeLimitSec}s LIMIT` : `${m.lives} HULL`;
      return `
        <button class="ns-card" data-mode="${m.id}">
          <div class="ns-card-title">
            <span>${m.name}</span>
            <span class="ns-badge ns-badge-muted">${extra}</span>
          </div>
          <div class="ns-card-desc">${m.desc}</div>
          <div class="ns-card-meta">BEST: ${best.toLocaleString()}</div>
        </button>
      `;
    }).join('');

    this.render(`
      <div class="ns-panel">
        <div class="ns-panel-head">
          <h2 class="ns-panel-title">GAME MODES</h2>
          <button class="ns-icon-btn" id="ui-close">ESC / BACK</button>
        </div>
        <div class="ns-panel-body">
          <div class="ns-cards">${cards}</div>
        </div>
      </div>
    `, true);

    document.getElementById('ui-close').addEventListener('click', () => { NS_AUDIO.uiClick(); this.showMenu(); });
    this.root.querySelectorAll('[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        NS_AUDIO.uiClick();
        this.getMenuScene()?.startMode(btn.dataset.mode);
      });
    });
  },

  // -------------------- HANGAR & ACHIEVEMENTS --------------------

  shipSvg(id) {
    if (id === 'valkyrie') {
      return `<svg width="42" height="42" viewBox="-26 -28 52 50"><path d="M0-24 L7-6 L22 12 L14 15 L6 7 L0 15 L-6 7 L-14 15 L-22 12 L-7-6 Z" fill="#131720" stroke="#F5F5F5" stroke-width="1.6"/><polygon points="0,-14 -3,2 3,2" fill="#70C8FF"/></svg>`;
    }
    if (id === 'phantom') {
      return `<svg width="42" height="42" viewBox="-26 -28 52 50"><path d="M0-25 L19 14 L0 6 L-19 14 Z" fill="#131720" stroke="#F5F5F5" stroke-width="1.6"/><circle cx="0" cy="-2" r="2.8" fill="#70C8FF"/></svg>`;
    }
    if (id === 'sentinel') {
      return `<svg width="42" height="42" viewBox="-26 -28 52 50"><path d="M0-23 L10-12 L20 0 L17 15 L7 13 L0 16 L-7 13 L-17 15 L-20 0 L-10-12 Z" fill="#131720" stroke="#F5F5F5" stroke-width="1.6"/><rect x="-6" y="-6" width="12" height="10" fill="none" stroke="#858995" stroke-width="1"/><circle cx="0" cy="-1" r="3" fill="#70C8FF"/></svg>`;
    }
    return `<svg width="42" height="42" viewBox="-26 -28 52 50"><path d="M0-24 L17 14 L8 10 L0 15 L-8 10 L-17 14 Z" fill="#131720" stroke="#F5F5F5" stroke-width="1.6"/><polygon points="0,-13 -3,1 3,1" fill="#70C8FF"/></svg>`;
  },

  showHangar() {
    this.activeModal = 'hangar';
    const save = NS_STORAGE.load();

    const shipCards = NS_CONFIG.SHIPS.map(sh => {
      const unlocked = save.unlockedShips.includes(sh.id);
      const selected = save.selectedShip === sh.id;
      return `
        <button class="ns-card ${selected ? 'is-selected' : ''} ${!unlocked ? 'is-locked' : ''}" data-ship="${sh.id}">
          <div class="ns-ship-preview">${this.shipSvg(sh.id)}</div>
          <div class="ns-card-title">
            <span>${sh.name}</span>
            ${selected ? '<span class="ns-badge">EQUIPPED</span>' : unlocked ? '<span class="ns-badge ns-badge-muted">EQUIP</span>' : '<span class="ns-badge ns-badge-muted">LOCKED</span>'}
          </div>
          <div class="ns-card-desc">${sh.desc}</div>
          <div class="ns-card-meta">${unlocked ? 'READY FOR DEPLOYMENT' : sh.unlockText}</div>
        </button>
      `;
    }).join('');

    const badges = NS_CONFIG.ACHIEVEMENTS.map(a => {
      const done = save.achievements.includes(a.id);
      return `
        <div class="ns-guide-item" style="opacity:${done ? 1 : 0.45}">
          <strong style="color:${done ? '#70C8FF' : '#858995'}">${done ? '✓ ' : ''}${a.name}</strong>
          <span>${a.desc}</span>
        </div>
      `;
    }).join('');

    const weaponCards = Object.values(NS_CONFIG.WEAPONS).map(w => {
      const unlocked = save.unlockedWeapons.includes(w.id);
      const selected = save.selectedWeapon === w.id;
      const canAfford = save.coins >= w.cost;
      const accentColor = (w.id === 'plasma' || w.id === 'missile') ? '#9B87F5' : '#70C8FF';
      return `
        <button class="ns-card ${selected ? 'is-selected' : ''} ${!unlocked && !canAfford ? 'is-locked' : ''}" data-weapon="${w.id}">
          <div class="ns-card-title">
            <span style="color:${accentColor}">[${w.key}] ${w.name}</span>
            ${selected ? '<span class="ns-badge">EQUIPPED</span>' : unlocked ? '<span class="ns-badge ns-badge-muted">EQUIP</span>' : `<span class="ns-badge">${w.cost} CR</span>`}
          </div>
          <div class="ns-card-desc">${w.desc}</div>
          <div class="ns-card-meta">DMG ${w.damage} · AMMO ${w.ammo < 0 ? 'INF' : w.ammo} · ${unlocked ? 'UNLOCKED' : canAfford ? 'CLICK TO UNLOCK' : 'NEED MORE COINS'}</div>
        </button>
      `;
    }).join('');

    this.render(`
      <div class="ns-panel">
        <div class="ns-panel-head">
          <h2 class="ns-panel-title">ARMORY, SHIPS &amp; BADGES</h2>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="ns-badge">${save.coins} COINS</span>
            <button class="ns-icon-btn" id="ui-close">BACK</button>
          </div>
        </div>
        <div class="ns-panel-body">
          <div class="ns-chart-title">WEAPONS (SWITCH IN-GAME WITH 1–5)</div>
          <div class="ns-cards">${weaponCards}</div>
          <div class="ns-chart-title" style="margin-top:8px">SHIPS</div>
          <div class="ns-cards">${shipCards}</div>
          <div class="ns-chart-title" style="margin-top:6px">ACHIEVEMENTS (${save.achievements.length}/${NS_CONFIG.ACHIEVEMENTS.length})</div>
          <div class="ns-guide-list">${badges}</div>
        </div>
      </div>
    `, true);

    document.getElementById('ui-close').addEventListener('click', () => { NS_AUDIO.uiClick(); this.showMenu(); });
    this.root.querySelectorAll('[data-weapon]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.weapon;
        const unlocked = NS_STORAGE.load().unlockedWeapons.includes(id);
        if (unlocked) {
          NS_STORAGE.selectWeapon(id);
          NS_AUDIO.uiClick();
          this.showHangar();
        } else {
          const res = NS_STORAGE.unlockWeapon(id);
          if (res.ok) {
            NS_AUDIO.powerup();
            this.showHangar();
          } else {
            NS_AUDIO.miss();
          }
        }
      });
    });
    this.root.querySelectorAll('[data-ship]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.ship;
        if (NS_STORAGE.selectShip(id)) {
          NS_AUDIO.uiClick();
          window.dispatchEvent(new CustomEvent('ns-ship-changed', { detail: id }));
          this.showHangar();
        }
      });
    });
  },

  // -------------------- HOW TO PLAY --------------------

  showHowToPlay() {
    this.activeModal = 'howto';
    this.render(`
      <div class="ns-panel">
        <div class="ns-panel-head">
          <h2 class="ns-panel-title">HOW TO PLAY</h2>
          <button class="ns-icon-btn" id="ui-close">BACK</button>
        </div>
        <div class="ns-panel-body">
          <div class="ns-guide-list">
            <div class="ns-guide-item"><strong>TYPING &amp; LOCK-ON</strong><span>Type a ship's word to fire. The reticle locks onto the closest threat automatically.</span></div>
            <div class="ns-guide-item"><strong>CONTROLS</strong><span>TAB / BACKSPACE clears lock. P or ESC pauses. ENTER restarts on game over.</span></div>
            <div class="ns-guide-item"><strong>CRITICAL SHOTS</strong><span>Complete any word with zero mistakes for a +35% bonus score reward.</span></div>
            <div class="ns-guide-item"><strong>COMBO STREAKS</strong><span>Consecutive hits scale score multipliers up to ×4 and earn power-ups faster.</span></div>
          </div>

          <div class="ns-chart-title">COMETS &amp; ASTEROIDS</div>
          <div class="ns-guide-list">
            <div class="ns-guide-item"><strong>ICE COMET</strong><span>Small, fast blue comet with glowing tail.</span></div>
            <div class="ns-guide-item"><strong>ASTEROID</strong><span>Medium tumbling slate rock.</span></div>
            <div class="ns-guide-item"><strong>IRON BOULDER</strong><span>Large heavy rock requiring 2 words.</span></div>
            <div class="ns-guide-item"><strong>SHADOW COMET</strong><span>Phases its word visibility until locked.</span></div>
            <div class="ns-guide-item"><strong>EMBER COMET</strong><span>Large glowing amber comet; high score reward.</span></div>
            <div class="ns-guide-item"><strong>SUPER-COMET</strong><span>Colossal multi-stage boss planetoid.</span></div>
          </div>

          <div class="ns-chart-title">POWER-UPS (TYPE TO ACTIVATE)</div>
          <div class="ns-guide-list">
            <div class="ns-guide-item"><strong>SLOW</strong><span>Reduces enemy speed for 6.5s.</span></div>
            <div class="ns-guide-item"><strong>EMP</strong><span>Destroys normal enemies and damages bosses.</span></div>
            <div class="ns-guide-item"><strong>SHIELD</strong><span>Absorbs one enemy breach hit.</span></div>
            <div class="ns-guide-item"><strong>RAPID</strong><span>Boosted lasers &amp; +50% points for 8s.</span></div>
          </div>
        </div>
      </div>
    `, true);

    document.getElementById('ui-close').addEventListener('click', () => { NS_AUDIO.uiClick(); this.showMenu(); });
  },

  // -------------------- STATISTICS & SVG CHARTS --------------------

  buildWpmChart(history) {
    if (!history.length) {
      return `<div style="font-family:var(--mono);font-size:11px;color:#565A66;padding:18px 0;text-align:center">PLAY A RUN TO RECORD WPM TREND</div>`;
    }
    const w = 580;
    const h = 110;
    const pad = 16;
    const maxWpm = Math.max(40, ...history.map(d => d.wpm || 0));
    const stepX = history.length > 1 ? (w - pad * 2) / (history.length - 1) : 0;

    const pts = history.map((d, i) => {
      const x = history.length > 1 ? pad + i * stepX : w / 2;
      const y = h - pad - ((d.wpm || 0) / maxWpm) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    const circles = history.map((d, i) => {
      const x = history.length > 1 ? pad + i * stepX : w / 2;
      const y = h - pad - ((d.wpm || 0) / maxWpm) * (h - pad * 2);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8" fill="#70C8FF"/>`;
    }).join('');

    return `
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="110" style="display:block">
        <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#252832" stroke-width="1"/>
        <line x1="${pad}" y1="${pad}" x2="${w - pad}" y2="${pad}" stroke="#252832" stroke-width="1" stroke-dasharray="3 4"/>
        <polyline fill="none" stroke="#70C8FF" stroke-width="2" points="${pts}"/>
        ${circles}
        <text x="${pad}" y="11" fill="#858995" font-size="9" font-family="monospace">${maxWpm} WPM</text>
      </svg>
    `;
  },

  buildScoreBars(history) {
    if (!history.length) return '';
    const w = 580;
    const h = 86;
    const maxS = Math.max(100, ...history.map(d => d.score || 0));
    const slot = (w - 24) / Math.max(1, history.length);
    const barW = Math.min(28, Math.max(6, slot * 0.65));

    const bars = history.map((d, i) => {
      const bh = Math.max(3, ((d.score || 0) / maxS) * (h - 20));
      const x = 12 + i * slot + (slot - barW) / 2;
      const y = h - 8 - bh;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="#70C8FF" opacity="0.72"/>`;
    }).join('');

    return `
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="86" style="display:block">
        <line x1="12" y1="${h - 8}" x2="${w - 12}" y2="${h - 8}" stroke="#252832" stroke-width="1"/>
        ${bars}
      </svg>
    `;
  },

  formatDuration(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m ${s}s`;
  },

  showStats() {
    this.activeModal = 'stats';
    const save = NS_STORAGE.load();
    const st = save.stats;
    const avgAcc = st.totalKeystrokes > 0 ? Math.round((st.totalCorrectKeys / st.totalKeystrokes) * 100) : 100;

    this.render(`
      <div class="ns-panel">
        <div class="ns-panel-head">
          <h2 class="ns-panel-title">STATISTICS</h2>
          <button class="ns-icon-btn" id="ui-close">BACK</button>
        </div>
        <div class="ns-panel-body">
          <div class="ns-stat-grid">
            <div class="ns-stat-box"><div class="ns-stat-label">BEST SCORE</div><div class="ns-stat-value accent">${st.bestScore.toLocaleString()}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">BEST WPM</div><div class="ns-stat-value accent">${st.bestWpm}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">AVG ACCURACY</div><div class="ns-stat-value">${avgAcc}%</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">WORDS COMPLETED</div><div class="ns-stat-value">${st.totalWords.toLocaleString()}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">ENEMIES DESTROYED</div><div class="ns-stat-value">${st.totalEnemies.toLocaleString()}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">HIGHEST COMBO</div><div class="ns-stat-value">${st.highestCombo}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">BEST SURVIVAL</div><div class="ns-stat-value">${this.formatDuration(st.bestSurvivalSec)}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">TOTAL PLAYTIME</div><div class="ns-stat-value">${this.formatDuration(st.totalPlaytimeSec)}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">TOTAL RUNS</div><div class="ns-stat-value">${st.totalRuns}</div></div>
          </div>

          <div class="ns-chart-box">
            <div class="ns-chart-title">RECENT WPM HISTORY</div>
            ${this.buildWpmChart(save.history)}
          </div>

          ${save.history.length ? `
          <div class="ns-chart-box">
            <div class="ns-chart-title">RECENT SCORES</div>
            ${this.buildScoreBars(save.history)}
          </div>` : ''}
        </div>
      </div>
    `, true);

    document.getElementById('ui-close').addEventListener('click', () => { NS_AUDIO.uiClick(); this.showMenu(); });
  },

  // -------------------- SETTINGS --------------------

  showSettings(returnTo = 'menu') {
    this.activeModal = 'settings';
    const s = NS_STORAGE.getSettings();

    this.render(`
      <div class="ns-panel ns-panel-sm">
        <div class="ns-panel-head">
          <h2 class="ns-panel-title">SETTINGS</h2>
          <button class="ns-icon-btn" id="ui-close">BACK</button>
        </div>
        <div class="ns-panel-body">
          <div class="ns-setting-row">
            <div><div class="ns-setting-label">Audio</div><div class="ns-setting-sub">Master mute toggle</div></div>
            <div class="ns-seg">
              <button data-mute="false" class="${!s.muted ? 'is-active' : ''}">ON</button>
              <button data-mute="true" class="${s.muted ? 'is-active' : ''}">OFF</button>
            </div>
          </div>

          <div class="ns-setting-row">
            <div><div class="ns-setting-label">Music Volume</div><div class="ns-setting-sub" id="lbl-music">${Math.round(s.musicVolume * 100)}%</div></div>
            <input class="ns-range" type="range" min="0" max="100" value="${Math.round(s.musicVolume * 100)}" id="rng-music" />
          </div>

          <div class="ns-setting-row">
            <div><div class="ns-setting-label">Effects Volume</div><div class="ns-setting-sub" id="lbl-sfx">${Math.round(s.sfxVolume * 100)}%</div></div>
            <input class="ns-range" type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}" id="rng-sfx" />
          </div>

          <div class="ns-setting-row">
            <div><div class="ns-setting-label">Difficulty</div><div class="ns-setting-sub">Affects speed &amp; score</div></div>
            <div class="ns-seg">
              ${['recruit', 'standard', 'veteran'].map(d => `<button data-diff="${d}" class="${s.difficulty === d ? 'is-active' : ''}">${d.toUpperCase()}</button>`).join('')}
            </div>
          </div>

          <div class="ns-setting-row">
            <div><div class="ns-setting-label">Animation Quality</div><div class="ns-setting-sub">Star density &amp; debris</div></div>
            <div class="ns-seg">
              <button data-qual="high" class="${s.quality === 'high' ? 'is-active' : ''}">HIGH</button>
              <button data-qual="low" class="${s.quality === 'low' ? 'is-active' : ''}">LOW</button>
            </div>
          </div>

          <div class="ns-setting-row">
            <div><div class="ns-setting-label">ESC Behavior</div><div class="ns-setting-sub">Clear lock before pause</div></div>
            <div class="ns-seg">
              <button data-esc="false" class="${!s.clearOnEscape ? 'is-active' : ''}">PAUSE</button>
              <button data-esc="true" class="${s.clearOnEscape ? 'is-active' : ''}">CLEAR</button>
            </div>
          </div>

          <div class="ns-setting-row">
            <div><div class="ns-setting-label">Reset Saved Progress</div><div class="ns-setting-sub">Clears scores, XP &amp; stats</div></div>
            <button class="ns-btn ns-btn-danger" id="btn-reset-save" style="padding:8px 12px;font-size:11px">RESET</button>
          </div>
        </div>
      </div>
    `, true);

    document.getElementById('ui-close').addEventListener('click', () => {
      NS_AUDIO.uiClick();
      if (returnTo === 'pause') this.showPause();
      else this.showMenu();
    });

    this.root.querySelectorAll('[data-mute]').forEach(b => b.addEventListener('click', () => {
      NS_STORAGE.updateSettings({ muted: b.dataset.mute === 'true' });
      this.updateSoundButton();
      NS_AUDIO.uiClick();
      this.showSettings(returnTo);
    }));

    this.root.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => {
      NS_STORAGE.updateSettings({ difficulty: b.dataset.diff });
      NS_AUDIO.uiClick();
      this.showSettings(returnTo);
    }));

    this.root.querySelectorAll('[data-qual]').forEach(b => b.addEventListener('click', () => {
      NS_STORAGE.updateSettings({ quality: b.dataset.qual });
      NS_AUDIO.uiClick();
      this.showSettings(returnTo);
    }));

    this.root.querySelectorAll('[data-esc]').forEach(b => b.addEventListener('click', () => {
      NS_STORAGE.updateSettings({ clearOnEscape: b.dataset.esc === 'true' });
      NS_AUDIO.uiClick();
      this.showSettings(returnTo);
    }));

    const rm = document.getElementById('rng-music');
    rm.addEventListener('input', () => {
      document.getElementById('lbl-music').textContent = `${rm.value}%`;
      NS_STORAGE.updateSettings({ musicVolume: Number(rm.value) / 100 });
    });

    const rs = document.getElementById('rng-sfx');
    rs.addEventListener('input', () => {
      document.getElementById('lbl-sfx').textContent = `${rs.value}%`;
      NS_STORAGE.updateSettings({ sfxVolume: Number(rs.value) / 100 });
    });

    document.getElementById('btn-reset-save').addEventListener('click', () => {
      if (window.confirm('Reset all NEON STRIKE scores, XP, ships, and statistics?')) {
        NS_STORAGE.resetAll();
        this.updateSoundButton();
        this.showSettings(returnTo);
      }
    });
  },

  // -------------------- PAUSE OVERLAY --------------------

  showPause() {
    this.activeModal = 'pause';
    this.render(`
      <div class="ns-panel ns-panel-sm">
        <div class="ns-panel-head">
          <h2 class="ns-panel-title">PAUSED</h2>
        </div>
        <div class="ns-panel-body" style="gap:10px">
          <button class="ns-btn ns-btn-primary" id="ui-resume">RESUME</button>
          <button class="ns-btn" id="ui-restart">RESTART RUN</button>
          <button class="ns-btn" id="ui-pause-settings">SETTINGS</button>
          <button class="ns-btn ns-btn-ghost" id="ui-pause-menu">MAIN MENU</button>
        </div>
      </div>
    `, true);

    document.getElementById('ui-resume').addEventListener('click', () => {
      NS_AUDIO.uiClick();
      this.getGameScene()?.togglePause();
    });
    document.getElementById('ui-restart').addEventListener('click', () => {
      NS_AUDIO.uiClick();
      const gs = this.getGameScene();
      const mode = gs ? gs.modeId : 'classic';
      this.hideAll();
      gs?.scene.restart({ mode });
    });
    document.getElementById('ui-pause-settings').addEventListener('click', () => {
      NS_AUDIO.uiClick();
      this.showSettings('pause');
    });
    document.getElementById('ui-pause-menu').addEventListener('click', () => {
      NS_AUDIO.uiClick();
      this.hideGameHudExtras();
      this.getGameScene()?.scene.start('MenuScene');
    });
  },

  hidePause() {
    this.hideAll();
  },

  // -------------------- GAME OVER --------------------

  showGameOver(summary, result) {
    this.activeModal = 'gameover';
    this.hideGameHudExtras();
    const xpPct = Math.min(100, Math.round((result.xp / result.xpNeeded) * 100));
    const modeName = NS_CONFIG.MODES[summary.mode]?.name || 'CLASSIC';

    const rows = result.scores.map((e, i) => `
      <tr class="${e.id === result.recordId ? 'is-current' : ''}">
        <td>#${i + 1}</td>
        <td>${e.score.toLocaleString()}</td>
        <td>W${e.wave}</td>
        <td>${e.wpm} WPM</td>
        <td style="text-align:right">${e.accuracy}%</td>
      </tr>
    `).join('');

    const unlocksHtml = [
      ...result.newlyUnlockedShips.map(sh => `<span class="ns-badge">SHIP UNLOCKED: ${sh.name}</span>`),
      ...result.unlockedAchievements.map(a => `<span class="ns-badge">BADGE: ${a.name}</span>`)
    ].join(' ');

    this.render(`
      <div class="ns-panel">
        <div class="ns-panel-head">
          <h2 class="ns-panel-title">${summary.mode === 'time_60' || summary.mode === 'time_120' || summary.mode === 'daily' ? 'RUN COMPLETE' : 'MISSION FAILED'}</h2>
          <span class="ns-badge ${result.isNewModeBest ? '' : 'ns-badge-muted'}">${result.isNewModeBest ? 'NEW BEST' : modeName}</span>
        </div>
        <div class="ns-panel-body">
          <div class="ns-stat-grid">
            <div class="ns-stat-box"><div class="ns-stat-label">FINAL SCORE</div><div class="ns-stat-value accent">${summary.score.toLocaleString()}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">WPM</div><div class="ns-stat-value accent">${summary.wpm}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">ACCURACY</div><div class="ns-stat-value">${summary.accuracy}%</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">MAX COMBO</div><div class="ns-stat-value">${summary.maxCombo}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">CRITICALS</div><div class="ns-stat-value">${summary.criticals}</div></div>
            <div class="ns-stat-box"><div class="ns-stat-label">WORDS / WAVE</div><div class="ns-stat-value">${summary.words} / ${summary.wave}</div></div>
          </div>

          <div class="ns-chart-box">
            <div class="ns-chart-title" style="display:flex;justify-content:space-between">
              <span>${result.leveledUp ? `LEVEL UP → LVL ${result.level}` : `LEVEL ${result.level}`}</span>
              <span style="color:#70C8FF">+${result.xpGained} XP  ·  +${result.coinsEarned || 0} COINS</span>
            </div>
            <div class="ns-bar-track"><div class="ns-bar-fill" style="width:${xpPct}%"></div></div>
            ${unlocksHtml ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">${unlocksHtml}</div>` : ''}
          </div>

          <div class="ns-chart-box">
            <div class="ns-chart-title">${modeName} TOP SCORES</div>
            <table class="ns-table">
              <thead><tr><th>RANK</th><th>SCORE</th><th>WAVE</th><th>WPM</th><th style="text-align:right">ACC</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
        <div class="ns-panel-foot">
          <button class="ns-btn ns-btn-ghost" id="ui-go-menu">MAIN MENU</button>
          <button class="ns-btn" id="ui-go-modes">MODES</button>
          <button class="ns-btn ns-btn-primary" id="ui-go-retry" style="width:auto">PLAY AGAIN</button>
        </div>
      </div>
    `, true);

    document.getElementById('ui-go-retry').addEventListener('click', () => {
      NS_AUDIO.uiClick();
      this.hideAll();
      this.getGameScene()?.scene.restart({ mode: summary.mode });
    });
    document.getElementById('ui-go-modes').addEventListener('click', () => {
      NS_AUDIO.uiClick();
      this.getGameScene()?.scene.start('MenuScene', { openModal: 'modes' });
    });
    document.getElementById('ui-go-menu').addEventListener('click', () => {
      NS_AUDIO.uiClick();
      this.getGameScene()?.scene.start('MenuScene');
    });
  }
};

window.NS_UI = NS_UI;
document.addEventListener('DOMContentLoaded', () => NS_UI.init());
