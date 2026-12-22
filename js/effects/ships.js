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

    // Helper: draw an irregular rocky polygon with subtle craters & highlight ridge
    const drawRock = (points, fillHex, strokeHex, strokeAlpha = 0.88, strokeW = 1.6, craters = []) => {
      g.fillStyle(fillHex, 1);
      g.lineStyle(strokeW, strokeHex, strokeAlpha);
      g.beginPath();
      points.forEach(([px, py], i) => (i === 0 ? g.moveTo(px, py) : g.lineTo(px, py)));
      g.closePath();
      g.fillPath();
      g.strokePath();

      // Subtle surface craters / fracture details
      for (const [cx, cy, r, cHex] of craters) {
        g.fillStyle(cHex, 0.55);
        g.fillCircle(cx, cy, r);
        g.lineStyle(0.9, strokeHex, 0.28);
        g.strokeCircle(cx, cy, r);
      }
    };

    // Helper: draw a soft upward-trailing comet tail (since comets fall downward)
    const drawCometTail = (colorHex, width, length, alpha = 0.26) => {
      g.fillStyle(colorHex, alpha * 0.45);
      g.fillTriangle(-width * 0.9, 0, width * 0.9, 0, 0, -length);
      g.fillStyle(colorHex, alpha * 0.85);
      g.fillTriangle(-width * 0.45, 2, width * 0.45, 2, 0, -length * 0.68);
    };

    if (type === 'scout') {
      // Small fast icy-blue comet
      drawCometTail(C.ACCENT_HEX, 10, 42, 0.34);
      drawRock(
        [[-10, -6], [-3, -12], [9, -8], [13, 3], [5, 12], [-7, 10], [-12, 2]],
        0x1d2633,
        0x9cc8e6,
        0.92,
        1.5,
        [[-2, 1, 2.5, 0x0f141d], [4, -4, 1.8, 0x0f141d]]
      );
    } else if (type === 'fighter') {
      // Medium rocky slate asteroid
      drawRock(
        [[-16, -9], [-6, -18], [8, -16], [19, -6], [17, 9], [7, 18], [-8, 16], [-19, 5]],
        0x22252e,
        0xa7aebc,
        0.9,
        1.6,
        [[-5, -4, 4, 0x13161c], [7, 5, 3, 0x13161c], [3, -10, 2, 0x13161c]]
      );
    } else if (type === 'tank') {
      // Large heavy iron-bronze asteroid (multi-HP)
      drawRock(
        [[-22, -13], [-10, -24], [8, -23], [22, -14], [27, 2], [20, 18], [4, 24], [-14, 21], [-26, 8]],
        0x262321,
        0xc4b099,
        0.92,
        2.1,
        [[-8, -5, 5.5, 0x141211], [9, 6, 4.5, 0x141211], [6, -12, 3, 0x141211], [-6, 11, 2.8, 0x141211]]
      );
      g.lineStyle(1, 0xd4a872, 0.38);
      g.beginPath();
      g.moveTo(-12, -2);
      g.lineTo(2, 4);
      g.lineTo(14, -4);
      g.strokePath();
    } else if (type === 'stealth') {
      // Medium dark obsidian comet with subtle purple shimmer tail
      drawCometTail(C.PURPLE_HEX, 12, 48, 0.3);
      drawRock(
        [[-14, -8], [-2, -15], [13, -10], [18, 2], [10, 13], [-6, 14], [-17, 4]],
        0x191826,
        C.PURPLE_HEX,
        0.78,
        1.5,
        [[-3, -2, 3.2, 0x0e0d16], [6, 5, 2.2, 0x0e0d16]]
      );
    } else if (type === 'bomber') {
      // Large molten ember comet (warm muted amber tail)
      drawCometTail(C.WARN_HEX, 16, 58, 0.32);
      drawRock(
        [[-20, -10], [-9, -20], [10, -19], [22, -8], [21, 9], [9, 20], [-8, 18], [-22, 6]],
        0x241d19,
        C.WARN_HEX,
        0.9,
        1.8,
        [[-6, -3, 4.5, 0x140f0c], [8, 4, 3.5, 0x140f0c]]
      );
      g.fillStyle(C.WARN_HEX, 0.45);
      g.fillCircle(-3, 5, 2.4);
      g.fillCircle(6, -6, 1.9);
    } else if (type === 'boss') {
      // Colossal super-comet / planetoid boss
      drawCometTail(C.PURPLE_HEX, 46, 130, 0.22);
      drawCometTail(C.ACCENT_HEX, 28, 96, 0.24);
      drawRock(
        [[-46, -24], [-22, -46], [18, -48], [48, -28], [60, 0], [50, 30], [22, 46], [-18, 48], [-48, 32], [-58, 4]],
        0x1f222d,
        C.WHITE_HEX,
        0.92,
        2.3,
        [
          [-18, -14, 11, 0x11131a],
          [19, 10, 9.5, 0x11131a],
          [12, -22, 6.5, 0x11131a],
          [-12, 22, 7.5, 0x11131a],
          [2, 2, 5, 0x141926]
        ]
      );
      // Subtle glowing fissures
      g.lineStyle(1.4, C.ACCENT_HEX, 0.52);
      g.beginPath();
      g.moveTo(-26, -2);
      g.lineTo(-4, 6);
      g.lineTo(18, -8);
      g.moveTo(-4, 6);
      g.lineTo(6, 26);
      g.strokePath();
      g.lineStyle(1.2, C.PURPLE_HEX, 0.45);
      g.strokeCircle(0, 0, 26);
    } else if (type === 'powerup') {
      // Clean crystalline supply capsule
      g.fillStyle(0x101824, 1);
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
