class MenuScene extends Phaser.Scene {
  constructor() { super('MenuScene'); }

  init(data) {
    this.openModal = data && data.openModal ? data.openModal : null;
  }

  create() {
    const { width, height } = this.scale;
    const save = NS_STORAGE.load();
    this.cameras.main.setBackgroundColor(NS_CONFIG.COLORS.BG);

    this.backdrop = NS_SHIPS.createSpaceBackdrop(this, width, height, save.settings.quality);

    // Subtle animated player ship hovering below the menu focal area.
    this.shipRig = NS_SHIPS.createPlayerShip(this, width / 2, height * 0.84, save.selectedShip);
    this.shipBaseY = height * 0.84;
    this.hoverPhase = 0;

    // Show the HTML main menu overlay synced with live save state.
    if (window.NS_UI) {
      window.NS_UI.hideGameHudExtras();
      if (this.openModal === 'modes') window.NS_UI.showModes();
      else window.NS_UI.showMenu();
    }

    this.onShipChanged = (event) => {
      const shipId = event.detail || NS_STORAGE.load().selectedShip;
      if (this.shipRig && this.shipRig.container) {
        this.shipRig.container.destroy();
      }
      this.shipRig = NS_SHIPS.createPlayerShip(this, this.scale.width / 2, this.shipBaseY, shipId);
    };
    window.addEventListener('ns-ship-changed', this.onShipChanged);

    this.events.once('shutdown', () => {
      window.removeEventListener('ns-ship-changed', this.onShipChanged);
    });
  }

  startMode(modeId = 'classic') {
    if (window.NS_UI) window.NS_UI.hideAll();
    NS_AUDIO.ensureContext();
    NS_AUDIO.startMusic();
    this.scene.start('GameScene', { mode: modeId });
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const { width, height } = this.scale;
    NS_SHIPS.updateBackdrop(this.backdrop, dt, width, height, 0.9);

    this.hoverPhase += dt * 1.9;
    if (this.shipRig && this.shipRig.container) {
      this.shipRig.container.y = this.shipBaseY + Math.sin(this.hoverPhase) * 5;
      this.shipRig.container.x = width / 2 + Math.sin(this.hoverPhase * 0.55) * 18;
      this.shipRig.container.setRotation(Math.cos(this.hoverPhase * 0.55) * 0.045);
      this.shipRig.thruster.scaleY = 0.85 + Math.sin(this.hoverPhase * 5.2) * 0.16;
    }
  }
}
