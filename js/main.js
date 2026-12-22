const gameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: NS_CONFIG.COLORS.BG,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: NS_CONFIG.WIDTH,
    height: NS_CONFIG.HEIGHT
  },
  render: { antialias: true, pixelArt: false },
  scene: [MenuScene, GameScene]
};

window.neonStrikeGame = new Phaser.Game(gameConfig);
