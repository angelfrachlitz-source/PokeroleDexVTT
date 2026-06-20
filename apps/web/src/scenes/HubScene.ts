import Phaser from 'phaser';
import type { HotspotId } from '../store/hubStore';

export interface HubSceneEvents extends Phaser.Events.EventEmitter {}

interface Furniture {
  id: HotspotId;
  tileX: number;
  tileY: number;
  draw: (g: Phaser.GameObjects.Graphics) => void;
  width: number;
  height: number;
}

const TILE_W = 96;
const TILE_H = 48;
const GRID = 7;

/**
 * Playful isometric "trainer room" rendered procedurally (no external assets).
 * Emits hotspot:over / hotspot:out / hotspot:select through the injected emitter
 * so the React HUD can show tooltips and route navigation.
 */
export class HubScene extends Phaser.Scene {
  private events$!: HubSceneEvents;
  private originX = 0;
  private originY = 0;

  constructor() {
    super('HubScene');
  }

  init() {
    this.events$ = this.game.registry.get('hubEvents') as HubSceneEvents;
  }

  create() {
    const { width, height } = this.scale;
    this.originX = width / 2;
    this.originY = height / 2 - (GRID * TILE_H) / 2 + 40;

    this.drawRoom();
    this.drawFurniture();
    this.drawTrainer();

    this.scale.on('resize', this.handleResize, this);
  }

  private isoToScreen(tx: number, ty: number) {
    return {
      x: this.originX + (tx - ty) * (TILE_W / 2),
      y: this.originY + (tx + ty) * (TILE_H / 2),
    };
  }

  private drawRoom() {
    const floor = this.add.graphics();
    for (let x = 0; x < GRID; x++) {
      for (let y = 0; y < GRID; y++) {
        const { x: sx, y: sy } = this.isoToScreen(x, y);
        const light = (x + y) % 2 === 0;
        floor.fillStyle(light ? 0x6fae6f : 0x5c9a5c, 1);
        floor.lineStyle(1, 0x3d8b3d, 0.6);
        floor.beginPath();
        floor.moveTo(sx, sy);
        floor.lineTo(sx + TILE_W / 2, sy + TILE_H / 2);
        floor.lineTo(sx, sy + TILE_H);
        floor.lineTo(sx - TILE_W / 2, sy + TILE_H / 2);
        floor.closePath();
        floor.fillPath();
        floor.strokePath();
      }
    }

    // Back walls (left + right) for depth
    const wallH = 110;
    const back = this.isoToScreen(0, 0);
    const rightTop = this.isoToScreen(GRID, 0);
    const leftTop = this.isoToScreen(0, GRID);

    const walls = this.add.graphics();
    // left wall
    walls.fillStyle(0x4a6fa5, 1);
    walls.beginPath();
    walls.moveTo(back.x, back.y);
    walls.lineTo(leftTop.x, leftTop.y);
    walls.lineTo(leftTop.x, leftTop.y - wallH);
    walls.lineTo(back.x, back.y - wallH);
    walls.closePath();
    walls.fillPath();
    // right wall
    walls.fillStyle(0x5a82bd, 1);
    walls.beginPath();
    walls.moveTo(back.x, back.y);
    walls.lineTo(rightTop.x, rightTop.y);
    walls.lineTo(rightTop.x, rightTop.y - wallH);
    walls.lineTo(back.x, back.y - wallH);
    walls.closePath();
    walls.fillPath();
  }

  private drawFurniture() {
    const items: Furniture[] = [
      {
        id: 'pc',
        tileX: 1,
        tileY: 0,
        width: 70,
        height: 80,
        draw: (g) => {
          g.fillStyle(0x2c3e50, 1);
          g.fillRect(-26, -52, 52, 38); // monitor
          g.fillStyle(0x4a90d9, 1);
          g.fillRect(-22, -48, 44, 30); // screen
          g.fillStyle(0xb8c4d0, 1);
          g.fillRect(-18, -12, 36, 12); // keyboard
        },
      },
      {
        id: 'suitcase',
        tileX: 5,
        tileY: 1,
        width: 64,
        height: 60,
        draw: (g) => {
          g.fillStyle(0x8b5a2b, 1);
          g.fillRect(-24, -34, 48, 34);
          g.fillStyle(0xf39c12, 1);
          g.fillRect(-24, -22, 48, 6); // strap
          g.fillStyle(0x2c3e50, 1);
          g.fillRect(-8, -42, 16, 8); // handle
        },
      },
      {
        id: 'bookshelf',
        tileX: 0,
        tileY: 3,
        width: 70,
        height: 96,
        draw: (g) => {
          g.fillStyle(0x6b4423, 1);
          g.fillRect(-26, -70, 52, 70);
          const colors = [0xe74c3c, 0x5cb85c, 0x4a90d9, 0xf8d030];
          for (let row = 0; row < 3; row++) {
            for (let i = 0; i < 4; i++) {
              g.fillStyle(colors[(row + i) % colors.length], 1);
              g.fillRect(-22 + i * 11, -66 + row * 22, 8, 18);
            }
          }
        },
      },
      {
        id: 'arcade',
        tileX: 5,
        tileY: 5,
        width: 64,
        height: 100,
        draw: (g) => {
          g.fillStyle(0x34495e, 1);
          g.fillRect(-22, -78, 44, 78);
          g.fillStyle(0xf85888, 1);
          g.fillRect(-18, -72, 36, 26); // screen
          g.fillStyle(0xf8d030, 1);
          g.fillCircle(-8, -30, 5);
          g.fillStyle(0x5cb85c, 1);
          g.fillCircle(8, -30, 5);
        },
      },
      {
        id: 'door',
        tileX: 6,
        tileY: 3,
        width: 60,
        height: 100,
        draw: (g) => {
          g.fillStyle(0x8b4513, 1);
          g.fillRect(-22, -82, 44, 82);
          g.fillStyle(0x6b3410, 1);
          g.fillRect(-18, -78, 36, 74);
          g.fillStyle(0xf8d030, 1);
          g.fillCircle(12, -40, 4); // knob
        },
      },
    ];

    for (const item of items) {
      const { x, y } = this.isoToScreen(item.tileX, item.tileY);
      const container = this.add.container(x, y + TILE_H / 2);

      const shadow = this.add.ellipse(0, 0, item.width, 22, 0x000000, 0.25);
      const g = this.add.graphics();
      item.draw(g);
      container.add([shadow, g]);

      const hit = new Phaser.Geom.Rectangle(
        -item.width / 2,
        -item.height,
        item.width,
        item.height,
      );
      container.setInteractive(hit, Phaser.Geom.Rectangle.Contains);
      container.setData('id', item.id);

      container.on('pointerover', (pointer: Phaser.Input.Pointer) => {
        this.tweens.add({ targets: container, scale: 1.08, duration: 120, ease: 'Quad.out' });
        this.input.setDefaultCursor('pointer');
        this.events$.emit('hotspot:over', { id: item.id, x: pointer.x, y: pointer.y });
      });
      container.on('pointermove', (pointer: Phaser.Input.Pointer) => {
        this.events$.emit('hotspot:over', { id: item.id, x: pointer.x, y: pointer.y });
      });
      container.on('pointerout', () => {
        this.tweens.add({ targets: container, scale: 1, duration: 120, ease: 'Quad.out' });
        this.input.setDefaultCursor('default');
        this.events$.emit('hotspot:out');
      });
      container.on('pointerdown', () => {
        this.tweens.add({
          targets: container,
          scale: 0.94,
          duration: 80,
          yoyo: true,
          onComplete: () => this.events$.emit('hotspot:select', item.id),
        });
      });
    }
  }

  private drawTrainer() {
    const { x, y } = this.isoToScreen(3, 3);
    const c = this.add.container(x, y + TILE_H / 2);
    const shadow = this.add.ellipse(0, 0, 36, 14, 0x000000, 0.25);
    const g = this.add.graphics();
    // body
    g.fillStyle(0xe74c3c, 1);
    g.fillRect(-12, -34, 24, 24);
    // head
    g.fillStyle(0xf5d0a9, 1);
    g.fillRect(-10, -52, 20, 18);
    // cap
    g.fillStyle(0x2c3e50, 1);
    g.fillRect(-12, -56, 24, 8);
    g.fillStyle(0xe74c3c, 1);
    g.fillRect(-12, -56, 12, 4);
    c.add([shadow, g]);

    this.tweens.add({
      targets: c,
      y: c.y - 4,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size) {
    this.originX = gameSize.width / 2;
    this.originY = gameSize.height / 2 - (GRID * TILE_H) / 2 + 40;
    this.scene.restart();
  }
}
