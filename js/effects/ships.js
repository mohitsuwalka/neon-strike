const NS_SHIPS = {
  createSpaceBackdrop(scene, width, height, quality = 'high') {
    const stars = [];
    const density = quality === 'low' ? 0.55 : 1;
    const layers = [
      { count: Math.round(54 * density), minR: 0.6, maxR: 1.0, alpha: 0.22, speed: 9, color: 0x858995 },
      { count: Math.round(32 * density), minR: 0.9, maxR: 1.4, alpha: 0.34, speed: 20, color: 0xb2b8c4 },
      { count: Math.round(16 * density), minR: 1.2, maxR: 1.8, alpha: 0.5, speed: 36, color: 0xf5f5f5 }
    ];

    for (const layer of layers) {
      for (let i = 0; i < layer.count; i++) {
        const star = scene.add.circle(
          Phaser.Math.Between(0, width),
          Phaser.Math.Between(0, height),
          Phaser.Math.FloatBetween(layer.minR, layer.maxR),
          layer.color,
          layer.alpha
        );
        star.setDepth(-15);
        stars.push({ obj: star, speed: layer.speed });
      }
    }

    // Subtle distant planet silhouette for cinematic sci-fi depth.
    const planetGroup = scene.add.container(width * 0.84, height * 0.22).setDepth(-14);
    const body = scene.add.circle(0, 0, 96, 0x0e1118, 0.95);
    body.setStrokeStyle(1, 0x222a38, 0.55);

    const rim = scene.add.graphics();
    rim.lineStyle(1.5, NS_CONFIG.COLORS.ACCENT_HEX, 0.22);
    rim.beginPath();
    rim.arc(0, 0, 96, -Math.PI * 0.78, Math.PI * 0.08);
    rim.strokePath();

    // Subtle inclined ring
    const ring = scene.add.graphics();
    ring.lineStyle(1.1, 0x2f3848, 0.42);
    ring.strokeEllipse(0, 0, 290, 44);
    ring.setRotation(-0.24);

    planetGroup.add([ring, body, rim]);

    // Tiny far moon
    const moon = scene.add.circle(width * 0.14, height * 0.16, 18, 0x10131a, 0.9).setDepth(-14);
    moon.setStrokeStyle(1, 0x262d3a, 0.4);

    return { stars, planetGroup, moon };
  },

  updateBackdrop(backdrop, dt, width, height, speedMult = 1) {
    for (const s of backdrop.stars) {
      s.obj.y += s.speed * speedMult * dt;
      if (s.obj.y > height + 4) {
        s.obj.y = -4;
        s.obj.x = Phaser.Math.Between(0, width);
      }
    }
    if (backdrop.planetGroup) {
      backdrop.planetGroup.y += 1.2 * speedMult * dt;
      if (backdrop.planetGroup.y > height + 140) {
        backdrop.planetGroup.y = -140;
      }
    }
    if (backdrop.moon) {
      backdrop.moon.y += 2.2 * speedMult * dt;
      if (backdrop.moon.y > height + 40) {
        backdrop.moon.y = -40;
      }
    }
  },

  createPlayerShip(scene, x, y, shipId = 'vanguard') {
    const container = scene.add.container(x, y).setDepth(10);
    const C = NS_CONFIG.COLORS;

    // Thruster flame
    const thruster = scene.add.graphics();
    thruster.fillStyle(C.ACCENT_HEX, 0.72);
    thruster.fillTriangle(-5, 16, 5, 16, 0, 32);
    thruster.fillStyle(C.WHITE_HEX, 0.65);
    thruster.fillTriangle(-2.5, 16, 2.5, 16, 0, 24);

    const hull = scene.add.graphics();
    hull.fillStyle(0x131720, 1);
    hull.lineStyle(1.8, C.WHITE_HEX, 0.94);

    if (shipId === 'valkyrie') {
      // Swept twin-wing striker
      hull.beginPath();
      hull.moveTo(0, -26);
      hull.lineTo(7, -8);
      hull.lineTo(24, 12);
      hull.lineTo(15, 15);
      hull.lineTo(6, 7);
      hull.lineTo(0, 16);
      hull.lineTo(-6, 7);
      hull.lineTo(-15, 15);
      hull.lineTo(-24, 12);
      hull.lineTo(-7, -8);
      hull.closePath();
      hull.fillPath();
      hull.strokePath();
      hull.fillStyle(C.ACCENT_HEX, 1);
      hull.fillTriangle(0, -16, -3, 2, 3, 2);
    } else if (shipId === 'phantom') {
      // Low-profile stealth dart
      hull.beginPath();
      hull.moveTo(0, -27);
      hull.lineTo(20, 14);
      hull.lineTo(0, 6);
      hull.lineTo(-20, 14);
      hull.closePath();
      hull.fillPath();
      hull.strokePath();
      hull.lineStyle(1, C.ACCENT_HEX, 0.65);
      hull.beginPath();
      hull.moveTo(0, -20);
      hull.lineTo(10, 9);
      hull.moveTo(0, -20);
      hull.lineTo(-10, 9);
      hull.strokePath();
      hull.fillStyle(C.ACCENT_HEX, 1);
      hull.fillCircle(0, -2, 2.8);
    } else if (shipId === 'sentinel') {
      // Heavy orbital command hull
      hull.beginPath();
      hull.moveTo(0, -25);
      hull.lineTo(10, -12);
      hull.lineTo(22, 0);
      hull.lineTo(18, 15);
      hull.lineTo(7, 13);
      hull.lineTo(0, 17);
      hull.lineTo(-7, 13);
      hull.lineTo(-18, 15);
      hull.lineTo(-22, 0);
      hull.lineTo(-10, -12);
      hull.closePath();
      hull.fillPath();
      hull.strokePath();
      hull.lineStyle(1, C.GREY_HEX, 0.75);
      hull.strokeRect(-7, -6, 14, 12);
      hull.fillStyle(C.ACCENT_HEX, 1);
      hull.fillCircle(0, 0, 3.2);
    } else {
      // Default Vanguard interceptor
      hull.beginPath();
      hull.moveTo(0, -25);
      hull.lineTo(18, 14);
      hull.lineTo(8, 10);
      hull.lineTo(0, 16);
      hull.lineTo(-8, 10);
      hull.lineTo(-18, 14);
      hull.closePath();
      hull.fillPath();
      hull.strokePath();
      hull.lineStyle(1, C.GREY_HEX, 0.7);
      hull.beginPath();
      hull.moveTo(-6, -4);
      hull.lineTo(-12, 11);
      hull.moveTo(6, -4);
      hull.lineTo(12, 11);
      hull.strokePath();
      hull.fillStyle(C.ACCENT_HEX, 1);
      hull.fillTriangle(0, -14, -3.5, 1, 3.5, 1);
    }

    // Energy shield ring (shown when Shield power-up active)
    const shieldRing = scene.add.circle(0, 0, 31);
    shieldRing.setStrokeStyle(1.6, C.ACCENT_HEX, 0.85);
    shieldRing.setFillStyle(C.ACCENT_HEX, 0.08);
    shieldRing.setVisible(false);

    // Muzzle flash node
    const muzzle = scene.add.circle(0, -27, 4.5, C.ACCENT_HEX, 0);

    container.add([thruster, hull, shieldRing, muzzle]);
    return { container, thruster, hull, shieldRing, muzzle };
  },

  createEnemyGraphic(scene, type) {
    const g = scene.add.graphics();
    const C = NS_CONFIG.COLORS;

    if (type === 'scout') {
      // Small fast arrow dart
      g.fillStyle(0x131720, 1);
      g.lineStyle(1.5, 0xcfd5df, 0.9);
      g.beginPath();
      g.moveTo(0, 14);
      g.lineTo(-11, -10);
      g.lineTo(0, -5);
      g.lineTo(11, -10);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.fillStyle(C.GREY_HEX, 0.85);
      g.fillCircle(0, -1, 2);
    } else if (type === 'fighter') {
      // Standard twin-wing fighter
      g.fillStyle(0x151922, 1);
      g.lineStyle(1.6, C.WHITE_HEX, 0.92);
      g.beginPath();
      g.moveTo(0, 17);
      g.lineTo(-7, 4);
      g.lineTo(-19, -4);
      g.lineTo(-13, -13);
      g.lineTo(-4, -8);
      g.lineTo(0, -12);
      g.lineTo(4, -8);
      g.lineTo(13, -13);
      g.lineTo(19, -4);
      g.lineTo(7, 4);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.fillStyle(C.ACCENT_HEX, 0.85);
      g.fillTriangle(0, 8, -3, -2, 3, -2);
    } else if (type === 'tank') {
      // Slow armored hex cruiser (multi-HP)
      g.fillStyle(0x151a24, 1);
      g.lineStyle(2.2, C.WHITE_HEX, 0.96);
      g.beginPath();
      g.moveTo(0, 22);
      g.lineTo(-18, 13);
      g.lineTo(-26, -3);
      g.lineTo(-16, -18);
      g.lineTo(16, -18);
      g.lineTo(26, -3);
      g.lineTo(18, 13);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.lineStyle(1.2, C.GREY_HEX, 0.75);
      g.strokeRect(-12, -9, 24, 15);
      g.fillStyle(C.ACCENT_HEX, 0.75);
      g.fillRect(-6, -3, 12, 4);
    } else if (type === 'stealth') {
      // Sleek angular stealth silhouette (subtle dashed feel)
      g.fillStyle(0x10141d, 0.85);
      g.lineStyle(1.4, C.ACCENT_HEX, 0.72);
      g.beginPath();
      g.moveTo(0, 15);
      g.lineTo(-20, -2);
      g.lineTo(-8, -11);
      g.lineTo(0, -6);
      g.lineTo(8, -11);
      g.lineTo(20, -2);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.fillStyle(C.ACCENT_HEX, 0.55);
      g.fillCircle(0, 0, 2.5);
    } else if (type === 'bomber') {
      // Broad wing bomber with payload pods
      g.fillStyle(0x18171c, 1);
      g.lineStyle(1.7, C.WARN_HEX, 0.9);
      g.beginPath();
      g.moveTo(0, 16);
      g.lineTo(-10, 8);
      g.lineTo(-24, 8);
      g.lineTo(-26, -6);
      g.lineTo(-12, -13);
      g.lineTo(12, -13);
      g.lineTo(26, -6);
      g.lineTo(24, 8);
      g.lineTo(10, 8);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.fillStyle(C.WARN_HEX, 0.85);
      g.fillCircle(-17, 1, 3);
      g.fillCircle(17, 1, 3);
      g.fillCircle(0, -2, 3);
    } else if (type === 'boss') {
      // Large dreadnought boss
      g.fillStyle(0x10141c, 1);
      g.lineStyle(2.2, C.WHITE_HEX, 0.96);
      g.beginPath();
      g.moveTo(0, 36);
      g.lineTo(-24, 25);
      g.lineTo(-58, 12);
      g.lineTo(-72, -6);
      g.lineTo(-52, -30);
      g.lineTo(-20, -22);
      g.lineTo(0, -34);
      g.lineTo(20, -22);
      g.lineTo(52, -30);
      g.lineTo(72, -6);
      g.lineTo(58, 12);
      g.lineTo(24, 25);
      g.closePath();
      g.fillPath();
      g.strokePath();

      g.lineStyle(1.2, C.GREY_HEX, 0.65);
      g.beginPath();
      g.moveTo(-42, -12);
      g.lineTo(-24, 14);
      g.lineTo(0, 20);
      g.lineTo(24, 14);
      g.lineTo(42, -12);
      g.strokePath();

      g.fillStyle(C.ACCENT_HEX, 0.6);
      g.fillRect(-52, -4, 14, 3);
      g.fillRect(38, -4, 14, 3);
      g.lineStyle(1.6, C.ACCENT_HEX, 0.95);
      g.strokeCircle(0, -2, 11);
      g.fillStyle(C.ACCENT_HEX, 0.95);
      g.fillCircle(0, -2, 4.5);
    } else if (type === 'drone') {
      g.fillStyle(0x16171d, 1);
      g.lineStyle(1.4, C.WARN_HEX, 0.9);
      g.beginPath();
      g.moveTo(0, 9);
      g.lineTo(-9, 0);
      g.lineTo(0, -9);
      g.lineTo(9, 0);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.fillStyle(C.WARN_HEX, 0.8);
      g.fillCircle(0, 0, 2);
    } else if (type === 'powerup') {
      g.fillStyle(0x0f1620, 1);
      g.lineStyle(1.8, C.ACCENT_HEX, 0.95);
      g.beginPath();
      const r = 13;
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.fillStyle(C.ACCENT_HEX, 0.95);
      g.fillCircle(0, 0, 3);
    }
    return g;
  },

  createReticle(scene) {
    const g = scene.add.graphics().setDepth(8).setVisible(false);
    return g;
  },

  drawReticle(g, x, y, radius, alpha = 0.85) {
    g.clear();
    g.lineStyle(1.6, NS_CONFIG.COLORS.ACCENT_HEX, alpha);
    const len = Math.max(7, Math.min(15, radius * 0.4));
    const r = radius;
    const corners = [
      [-r, -r, 1, 1],
      [r, -r, -1, 1],
      [-r, r, 1, -1],
      [r, r, -1, -1]
    ];
    g.beginPath();
    for (const [cx, cy, dx, dy] of corners) {
      g.moveTo(x + cx + dx * len, y + cy);
      g.lineTo(x + cx, y + cy);
      g.lineTo(x + cx, y + cy + dy * len);
    }
    g.strokePath();
  }
};
