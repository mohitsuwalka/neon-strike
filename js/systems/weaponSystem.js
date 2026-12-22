/**
 * Physical Projectile & Multi-Weapon Combat System
 * Replaces the old ray/beam laser with real moving bullet entities featuring
 * position, velocity, homing steering, swept segment-circle collision detection,
 * impact effects, ammo, cooldowns, and temporary upgrade support.
 */
class WeaponSystem {
  constructor(scene, initialWeaponId = 'pulse', unlockedWeapons = ['pulse']) {
    this.scene = scene;
    this.unlocked = new Set(unlockedWeapons && unlockedWeapons.length ? unlockedWeapons : ['pulse']);
    this.baseWeaponId = NS_CONFIG.WEAPONS[initialWeaponId] && this.unlocked.has(initialWeaponId) ? initialWeaponId : 'pulse';
    this.activeWeaponId = this.baseWeaponId;
    this.tempWeaponId = null;
    this.tempWeaponMs = 0;

    this.cooldownMs = 0;
    this.ammo = {
      missile: NS_CONFIG.WEAPONS.missile.ammo
    };
    this.barrelToggle = 1;
    this.projectiles = [];
  }

  getActiveDef() {
    return NS_CONFIG.WEAPONS[this.activeWeaponId] || NS_CONFIG.WEAPONS.pulse;
  }

  getAmmoText() {
    if (this.activeWeaponId === 'missile') return `${this.ammo.missile}`;
    return 'INF';
  }

  getCooldownPct() {
    const def = this.getActiveDef();
    if (!def.cooldownMs) return 0;
    return Math.max(0, Math.min(1, this.cooldownMs / def.cooldownMs));
  }

  canSwitchTo(weaponId) {
    if (!NS_CONFIG.WEAPONS[weaponId]) return false;
    if (!this.unlocked.has(weaponId)) return false;
    if (weaponId === 'missile' && this.ammo.missile <= 0) return false;
    return true;
  }

  switchWeapon(weaponId) {
    if (!this.canSwitchTo(weaponId)) return false;
    this.baseWeaponId = weaponId;
    this.tempWeaponId = null;
    this.tempWeaponMs = 0;
    this.activeWeaponId = weaponId;
    return true;
  }

  grantTempUpgrade(weaponId, durationMs = 11000) {
    if (!NS_CONFIG.WEAPONS[weaponId]) return false;
    if (weaponId === 'missile') {
      this.ammo.missile = Math.min(36, this.ammo.missile + 12);
    }
    this.tempWeaponId = weaponId;
    this.tempWeaponMs = durationMs;
    this.activeWeaponId = weaponId;
    return true;
  }

  tick(dtMs) {
    if (this.cooldownMs > 0) this.cooldownMs = Math.max(0, this.cooldownMs - dtMs);
    if (this.tempWeaponMs > 0) {
      this.tempWeaponMs = Math.max(0, this.tempWeaponMs - dtMs);
      if (this.tempWeaponMs <= 0) {
        this.tempWeaponId = null;
        this.activeWeaponId = this.baseWeaponId;
        if (this.activeWeaponId === 'missile' && this.ammo.missile <= 0) {
          this.activeWeaponId = 'pulse';
          this.baseWeaponId = 'pulse';
        }
      }
    }
  }

  fire(originX, originY, shipAngle, targetEnemy, isFinisher = false, combo = 0) {
    // Auto-fallback if missile ammo depleted.
    if (this.activeWeaponId === 'missile' && this.ammo.missile <= 0) {
      this.activeWeaponId = this.unlocked.has('pulse') ? 'pulse' : this.baseWeaponId;
      if (this.tempWeaponId === 'missile') {
        this.tempWeaponId = null;
        this.tempWeaponMs = 0;
      }
    }

    const def = this.getActiveDef();
    // Typing responsiveness: never drop a valid player letter!
    // Reset cooldown bar visually when firing.
    this.cooldownMs = def.cooldownMs;

    const dx = targetEnemy.x - originX;
    const dy = targetEnemy.y - originY;
    const baseAngle = Math.atan2(dy, dx);

    const spawned = [];

    if (def.id === 'triple') {
      const spreads = [-0.22, 0, 0.22];
      spreads.forEach((offset, idx) => {
        spawned.push(this.spawnProjectile({
          x: originX,
          y: originY,
          angle: baseAngle + offset,
          speed: def.speed,
          radius: def.radius,
          damage: def.damage,
          weaponId: 'triple',
          target: idx === 1 ? targetEnemy : null,
          isFinisher: idx === 1 ? isFinisher : false,
          colorHex: def.colorHex
        }));
      });
    } else if (def.id === 'rapid') {
      this.barrelToggle *= -1;
      const sideX = -Math.sin(baseAngle) * 7 * this.barrelToggle;
      const sideY = Math.cos(baseAngle) * 7 * this.barrelToggle;
      spawned.push(this.spawnProjectile({
        x: originX + sideX,
        y: originY + sideY,
        angle: baseAngle,
        speed: def.speed,
        radius: def.radius,
        damage: def.damage,
        weaponId: 'rapid',
        target: targetEnemy,
        isFinisher,
        colorHex: def.colorHex
      }));
    } else if (def.id === 'plasma') {
      spawned.push(this.spawnProjectile({
        x: originX,
        y: originY,
        angle: baseAngle,
        speed: def.speed,
        radius: def.radius,
        damage: def.damage,
        weaponId: 'plasma',
        target: targetEnemy,
        isFinisher,
        colorHex: def.colorHex
      }));
    } else if (def.id === 'missile') {
      this.ammo.missile = Math.max(0, this.ammo.missile - 1);
      spawned.push(this.spawnProjectile({
        x: originX,
        y: originY,
        angle: baseAngle + (this.barrelToggle * 0.28),
        speed: def.speed,
        radius: def.radius,
        damage: def.damage,
        weaponId: 'missile',
        target: targetEnemy,
        isHoming: true,
        isFinisher,
        colorHex: def.colorHex
      }));
      this.barrelToggle *= -1;
    } else {
      // Pulse Blaster (default)
      spawned.push(this.spawnProjectile({
        x: originX,
        y: originY,
        angle: baseAngle,
        speed: def.speed,
        radius: def.radius,
        damage: def.damage,
        weaponId: 'pulse',
        target: targetEnemy,
        isFinisher,
        colorHex: def.colorHex
      }));
    }

    NS_AUDIO.weaponFire(def.id, combo);
    return spawned;
  }

  createProjectileGraphic(weaponId, colorHex) {
    const g = this.scene.add.graphics().setDepth(9);
    const C = NS_CONFIG.COLORS;

    if (weaponId === 'plasma') {
      g.fillStyle(colorHex, 0.28);
      g.fillCircle(0, 0, 12);
      g.fillStyle(colorHex, 0.85);
      g.fillCircle(0, 0, 7);
      g.fillStyle(C.WHITE_HEX, 0.95);
      g.fillCircle(0, 0, 3.2);
    } else if (weaponId === 'missile') {
      g.fillStyle(0x1f1d2e, 1);
      g.lineStyle(1.4, colorHex, 0.95);
      g.beginPath();
      g.moveTo(9, 0);
      g.lineTo(-6, -4);
      g.lineTo(-4, 0);
      g.lineTo(-6, 4);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.fillStyle(C.ACCENT_HEX, 0.9);
      g.fillCircle(-6, 0, 2.2);
    } else if (weaponId === 'rapid') {
      g.fillStyle(colorHex, 0.95);
      g.fillRect(-7, -1.6, 14, 3.2);
    } else if (weaponId === 'triple') {
      g.fillStyle(colorHex, 0.35);
      g.fillCircle(0, 0, 6);
      g.fillStyle(C.WHITE_HEX, 0.95);
      g.fillCircle(0, 0, 2.6);
    } else {
      // Pulse bolt
      g.fillStyle(colorHex, 0.34);
      g.fillRect(-10, -4, 20, 8);
      g.fillStyle(colorHex, 0.95);
      g.fillRect(-8, -2, 16, 4);
      g.fillStyle(C.WHITE_HEX, 0.95);
      g.fillRect(-3, -1.2, 10, 2.4);
    }
    return g;
  }

  spawnProjectile(opts) {
    const graphic = this.createProjectileGraphic(opts.weaponId, opts.colorHex);
    graphic.setPosition(opts.x, opts.y);
    graphic.setRotation(opts.angle);

    const p = {
      x: opts.x,
      y: opts.y,
      prevX: opts.x,
      prevY: opts.y,
      angle: opts.angle,
      speed: opts.speed,
      vx: Math.cos(opts.angle) * opts.speed,
      vy: Math.sin(opts.angle) * opts.speed,
      radius: opts.radius,
      damage: opts.damage,
      weaponId: opts.weaponId,
      target: opts.target || null,
      targetId: opts.target ? opts.target.id : null,
      isHoming: Boolean(opts.isHoming),
      isFinisher: Boolean(opts.isFinisher),
      colorHex: opts.colorHex,
      life: 0,
      maxLife: opts.isHoming ? 3.2 : 1.6,
      trailTimer: 0,
      active: true,
      graphic
    };

    this.projectiles.push(p);
    return p;
  }

  pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    return (px - cx) * (px - cx) + (py - cy) * (py - cy);
  }

  spawnTrailDot(p) {
    const dot = this.scene.add.circle(p.x, p.y, p.weaponId === 'plasma' ? 4 : 2.2, p.colorHex, 0.45).setDepth(8);
    this.scene.tweens.add({
      targets: dot,
      alpha: 0,
      scale: 0.3,
      duration: p.weaponId === 'missile' ? 220 : 120,
      onComplete: () => dot.destroy()
    });
  }

  update(dt, enemies, onImpact) {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.active) {
        this.projectiles.splice(i, 1);
        continue;
      }

      p.life += dt;
      // Finisher projectiles must NOT expire while their exact target comet is still active.
      if (p.isFinisher && p.targetId !== null) {
        const aliveTarget = (p.target && p.target.active && !p.target.destroyed && p.target.id === p.targetId)
          ? p.target
          : enemies.find(e => e.active && !e.destroyed && e.id === p.targetId);
        if (!aliveTarget) {
          this.destroyProjectile(p);
          this.projectiles.splice(i, 1);
          continue;
        }
        p.target = aliveTarget;
      } else if (p.life >= p.maxLife || p.x < -40 || p.x > width + 40 || p.y < -40 || p.y > height + 40) {
        this.destroyProjectile(p);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Homing missile steering
      if (p.isHoming) {
        if (!p.isFinisher && (!p.target || !p.target.active || p.target.destroyed)) {
          let best = null;
          let bestD = Infinity;
          for (const e of enemies) {
            if (!e.active || e.destroyed) continue;
            const d = (e.x - p.x) * (e.x - p.x) + (e.y - p.y) * (e.y - p.y);
            if (d < bestD) { bestD = d; best = e; }
          }
          p.target = best;
          p.targetId = best ? best.id : null;
        }
        if (p.target && p.target.active && !p.target.destroyed) {
          const desired = Math.atan2(p.target.y - p.y, p.target.x - p.x);
          const turnRate = p.isFinisher ? 20 : 8.5;
          p.angle = Phaser.Math.Angle.RotateTo(p.angle, desired, dt * turnRate);
          p.vx = Math.cos(p.angle) * p.speed;
          p.vy = Math.sin(p.angle) * p.speed;
        }
      } else if (p.target && p.target.active && !p.target.destroyed) {
        // Finisher shots track strongly so the final bullet always intercepts moving comets.
        const desired = Math.atan2(p.target.y - p.y, p.target.x - p.x);
        const turnRate = p.isFinisher ? 18 : 3.8;
        p.angle = Phaser.Math.Angle.RotateTo(p.angle, desired, dt * turnRate);
        p.vx = Math.cos(p.angle) * p.speed;
        p.vy = Math.sin(p.angle) * p.speed;
      }

      p.prevX = p.x;
      p.prevY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.graphic) {
        p.graphic.setPosition(p.x, p.y);
        p.graphic.setRotation(p.angle);
      }

      p.trailTimer += dt;
      if ((p.isHoming || p.weaponId === 'plasma') && p.trailTimer >= 0.032) {
        p.trailTimer = 0;
        this.spawnTrailDot(p);
      }

      // Swept segment-vs-circle collision detection.
      // Finisher bullets must hit their exact targetId (never intercepted early by another comet).
      let hitEnemy = null;
      if (p.targetId !== null) {
        const target = (p.target && p.target.active && p.target.id === p.targetId)
          ? p.target
          : enemies.find(e => e.active && e.id === p.targetId);
        if (target && !target.destroyed) {
          const hitR = target.radius + p.radius + (p.isFinisher ? 6 : 4);
          if (this.pointToSegmentDistSq(target.x, target.y, p.prevX, p.prevY, p.x, p.y) <= hitR * hitR) {
            hitEnemy = target;
          }
        }
      }
      if (!hitEnemy && !p.isFinisher) {
        for (const e of enemies) {
          if (!e.active || e.destroyed) continue;
          const hitR = e.radius + p.radius;
          if (this.pointToSegmentDistSq(e.x, e.y, p.prevX, p.prevY, p.x, p.y) <= hitR * hitR) {
            hitEnemy = e;
            break;
          }
        }
      }

      if (hitEnemy) {
        const wasFinisher = p.isFinisher && hitEnemy.id === p.targetId;
        this.destroyProjectile(p);
        this.projectiles.splice(i, 1);
        onImpact(p, hitEnemy, wasFinisher);
      }
    }
  }

  destroyProjectile(p) {
    if (!p.active) return;
    p.active = false;
    if (p.graphic) {
      p.graphic.destroy();
      p.graphic = null;
    }
  }

  clearAll() {
    for (const p of this.projectiles) {
      if (p.graphic) p.graphic.destroy();
    }
    this.projectiles = [];
  }
}

if (typeof window !== 'undefined') {
  window.WeaponSystem = WeaponSystem;
}
