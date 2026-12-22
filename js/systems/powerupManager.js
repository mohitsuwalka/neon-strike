class PowerupManager {
  constructor() {
    this.slowMs = 0;
    this.rapidMs = 0;
    this.shieldActive = false;
    this.spawnCooldownMs = 13500;
    this.streakCharges = 0;
  }

  reset() {
    this.slowMs = 0;
    this.rapidMs = 0;
    this.shieldActive = false;
    this.spawnCooldownMs = 13500;
    this.streakCharges = 0;
  }

  tick(dtMs) {
    if (this.slowMs > 0) this.slowMs = Math.max(0, this.slowMs - dtMs);
    if (this.rapidMs > 0) this.rapidMs = Math.max(0, this.rapidMs - dtMs);
    if (this.spawnCooldownMs > 0) this.spawnCooldownMs -= dtMs;
  }

  getSpeedFactor() {
    return this.slowMs > 0 ? NS_CONFIG.POWERUPS.SLOW_FACTOR : 1;
  }

  isRapidFire() {
    return this.rapidMs > 0;
  }

  canDrop() {
    return this.spawnCooldownMs <= 0;
  }

  consumeDropCooldown() {
    this.spawnCooldownMs = 18500;
  }

  activate(type) {
    if (type === 'slow') {
      this.slowMs = NS_CONFIG.POWERUPS.SLOW_DURATION_MS;
      return { label: 'SLOW MOTION', type: 'slow' };
    }
    if (type === 'rapid') {
      this.rapidMs = NS_CONFIG.POWERUPS.RAPID_DURATION_MS;
      return { label: 'RAPID FIRE', type: 'rapid' };
    }
    if (type === 'shield') {
      if (!this.shieldActive) {
        this.shieldActive = true;
        return { label: 'SHIELD ONLINE', type: 'shield', bonus: false };
      }
      return { label: 'SHIELD FULL +200', type: 'shield', bonus: true };
    }
    if (type === 'emp') {
      return { label: 'EMP PULSE', type: 'emp' };
    }
    if (type === 'weapon_triple') {
      return { label: 'TRIPLE SHOT (11s)', type: 'weapon', weaponId: 'triple' };
    }
    if (type === 'weapon_plasma') {
      return { label: 'PLASMA CANNON (11s)', type: 'weapon', weaponId: 'plasma' };
    }
    if (type === 'weapon_missile') {
      return { label: 'HOMING MISSILES +12', type: 'weapon', weaponId: 'missile' };
    }
    return { label: 'BOOST', type };
  }

  tryConsumeShield() {
    if (this.shieldActive) {
      this.shieldActive = false;
      return true;
    }
    return false;
  }

  getHudSummary() {
    const parts = [];
    if (this.shieldActive) parts.push('SHIELD');
    if (this.slowMs > 0) parts.push(`SLOW ${(this.slowMs / 1000).toFixed(1)}s`);
    if (this.rapidMs > 0) parts.push(`RAPID ${(this.rapidMs / 1000).toFixed(1)}s`);
    return parts.join('  ·  ');
  }
}
