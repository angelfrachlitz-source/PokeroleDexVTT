import Phaser from 'phaser';
import type { MapToken } from '../features/campaign/api';

interface MapConfig {
  imageUrl: string | null;
  cellSize: number;
  width: number;
  height: number;
}

const TYPE_COLOR: Record<MapToken['type'], number> = {
  trainer: 0x4a90d9,
  pokemon: 0x5cb85c,
  npc: 0xe74c3c,
};

/**
 * Renders a campaign battle/exploration map: background image, grid overlay and
 * draggable tokens that snap to grid cells. Communicates with React through the
 * injected emitter (vttEvents):
 *   in : set-map, set-tokens, upsert-token, remove-token
 *   out: token-move { id, x, y }, token-select { id }
 */
export class VttMapScene extends Phaser.Scene {
  private events$!: Phaser.Events.EventEmitter;
  private canMove!: (token: MapToken) => boolean;
  private cfg: MapConfig = { imageUrl: null, cellSize: 64, width: 20, height: 20 };
  private tokens = new Map<string, Phaser.GameObjects.Container>();
  private tokenData = new Map<string, MapToken>();
  private gridLayer?: Phaser.GameObjects.Graphics;
  private bg?: Phaser.GameObjects.Image;

  constructor() {
    super('VttMapScene');
  }

  init() {
    this.events$ = this.game.registry.get('vttEvents') as Phaser.Events.EventEmitter;
    this.canMove = this.game.registry.get('vttCanMove') as (t: MapToken) => boolean;
  }

  create() {
    this.cameras.main.setBackgroundColor('#0f1626');

    this.events$.on('set-map', this.setMap, this);
    this.events$.on('set-tokens', this.setTokens, this);
    this.events$.on('upsert-token', this.upsertToken, this);
    this.events$.on('remove-token', this.removeToken, this);

    this.drawGrid();

    this.input.on(
      'drag',
      (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Container, dragX: number, dragY: number) => {
        obj.x = dragX;
        obj.y = dragY;
      },
    );
    this.input.on('dragend', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Container) => {
      const id = obj.getData('id') as string;
      const cell = this.cfg.cellSize;
      const gx = Phaser.Math.Clamp(Math.floor(obj.x / cell), 0, this.cfg.width - 1);
      const gy = Phaser.Math.Clamp(Math.floor(obj.y / cell), 0, this.cfg.height - 1);
      obj.x = gx * cell + cell / 2;
      obj.y = gy * cell + cell / 2;
      this.events$.emit('token-move', { id, x: gx, y: gy });
    });

    this.events$.emit('scene-ready');

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events$.off('set-map', this.setMap, this);
      this.events$.off('set-tokens', this.setTokens, this);
      this.events$.off('upsert-token', this.upsertToken, this);
      this.events$.off('remove-token', this.removeToken, this);
    });
  }

  private setMap(cfg: MapConfig) {
    this.cfg = { ...this.cfg, ...cfg };
    if (cfg.imageUrl) {
      const key = `map-${Phaser.Math.RND.uuid()}`;
      this.load.image(key, cfg.imageUrl);
      this.load.once(Phaser.Loader.Events.COMPLETE, () => {
        this.bg?.destroy();
        this.bg = this.add.image(0, 0, key).setOrigin(0, 0).setDepth(-10);
        const tex = this.textures.get(key).getSourceImage();
        this.cfg.width = Math.max(1, Math.round(tex.width / this.cfg.cellSize));
        this.cfg.height = Math.max(1, Math.round(tex.height / this.cfg.cellSize));
        this.drawGrid();
      });
      this.load.start();
    } else {
      this.drawGrid();
    }
  }

  private drawGrid() {
    this.gridLayer?.destroy();
    const g = this.add.graphics();
    g.setDepth(-5);
    g.lineStyle(1, 0xffffff, 0.12);
    const { cellSize, width, height } = this.cfg;
    for (let x = 0; x <= width; x++) {
      g.lineBetween(x * cellSize, 0, x * cellSize, height * cellSize);
    }
    for (let y = 0; y <= height; y++) {
      g.lineBetween(0, y * cellSize, width * cellSize, y * cellSize);
    }
    this.gridLayer = g;
  }

  private setTokens(tokens: MapToken[]) {
    for (const c of this.tokens.values()) c.destroy();
    this.tokens.clear();
    this.tokenData.clear();
    for (const t of tokens) this.upsertToken(t);
  }

  private upsertToken(token: MapToken) {
    this.tokenData.set(token.id, token);
    const cell = this.cfg.cellSize;
    const px = token.x * cell + cell / 2;
    const py = token.y * cell + cell / 2;

    let container = this.tokens.get(token.id);
    if (!container) {
      container = this.add.container(px, py);
      container.setData('id', token.id);
      const size = cell * 0.7;

      const body = this.add.graphics();
      body.fillStyle(TYPE_COLOR[token.type], 1);
      body.lineStyle(3, 0x2c3e50, 1);
      body.fillCircle(0, 0, size / 2);
      body.strokeCircle(0, 0, size / 2);
      container.add(body);

      const label = this.add.text(0, size / 2 + 2, token.label ?? '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#ffffff',
        align: 'center',
      });
      label.setOrigin(0.5, 0);
      label.setShadow(1, 1, '#000', 2);
      container.add(label);

      container.setSize(size, size);
      this.tokens.set(token.id, container);

      if (this.canMove(token)) {
        container.setInteractive(
          new Phaser.Geom.Circle(0, 0, size / 2),
          Phaser.Geom.Circle.Contains,
        );
        this.input.setDraggable(container);
        container.on('pointerdown', () =>
          this.events$.emit('token-select', { id: token.id }),
        );
      }
    } else {
      this.tweens.add({ targets: container, x: px, y: py, duration: 150, ease: 'Quad.out' });
    }
  }

  private removeToken(id: string) {
    this.tokens.get(id)?.destroy();
    this.tokens.delete(id);
    this.tokenData.delete(id);
  }
}
