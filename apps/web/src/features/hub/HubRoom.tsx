import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { HubScene } from '../../scenes/HubScene';
import type { HotspotId } from '../../store/hubStore';

interface HubRoomProps {
  onHover: (payload: { id: HotspotId; x: number; y: number } | null) => void;
  onSelect: (id: HotspotId) => void;
}

export function HubRoom({ onHover, onSelect }: HubRoomProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  // Keep latest callbacks without re-creating the game.
  const handlers = useRef({ onHover, onSelect });
  handlers.current = { onHover, onSelect };

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const emitter = new Phaser.Events.EventEmitter();
    emitter.on('hotspot:over', (p: { id: HotspotId; x: number; y: number }) =>
      handlers.current.onHover(p),
    );
    emitter.on('hotspot:out', () => handlers.current.onHover(null));
    emitter.on('hotspot:select', (id: HotspotId) => handlers.current.onSelect(id));

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: '#16213e',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      render: { pixelArt: true, antialias: false },
      scene: [HubScene],
    });
    game.registry.set('hubEvents', emitter);
    gameRef.current = game;

    return () => {
      emitter.removeAllListeners();
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />;
}
