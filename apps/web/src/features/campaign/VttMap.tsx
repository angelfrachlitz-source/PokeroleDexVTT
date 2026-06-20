import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { VttMapScene } from '../../scenes/VttMapScene';
import type { MapRow, MapToken } from './api';

interface VttMapProps {
  map: MapRow | null;
  tokens: MapToken[];
  canMove: (token: MapToken) => boolean;
  onTokenMove: (id: string, x: number, y: number) => void;
  onTokenSelect?: (id: string) => void;
}

export function VttMap({ map, tokens, canMove, onTokenMove, onTokenSelect }: VttMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const emitterRef = useRef<Phaser.Events.EventEmitter | null>(null);
  const readyRef = useRef(false);

  const handlers = useRef({ canMove, onTokenMove, onTokenSelect });
  handlers.current = { canMove, onTokenMove, onTokenSelect };

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const emitter = new Phaser.Events.EventEmitter();
    emitterRef.current = emitter;
    emitter.on('token-move', (p: { id: string; x: number; y: number }) =>
      handlers.current.onTokenMove(p.id, p.x, p.y),
    );
    emitter.on('token-select', (p: { id: string }) => handlers.current.onTokenSelect?.(p.id));
    emitter.on('scene-ready', () => {
      readyRef.current = true;
      pushAll();
    });

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: '#0f1626',
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.NO_CENTER },
      render: { pixelArt: true, antialias: false },
      scene: [VttMapScene],
    });
    game.registry.set('vttEvents', emitter);
    game.registry.set('vttCanMove', (t: MapToken) => handlers.current.canMove(t));
    gameRef.current = game;

    return () => {
      emitter.removeAllListeners();
      game.destroy(true);
      gameRef.current = null;
      emitterRef.current = null;
      readyRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function pushAll() {
    const e = emitterRef.current;
    if (!e || !readyRef.current) return;
    e.emit('set-map', {
      imageUrl: map?.image_url ?? null,
      cellSize: map?.grid_data_json?.cellSize ?? 64,
      width: map?.grid_data_json?.width ?? 20,
      height: map?.grid_data_json?.height ?? 20,
    });
    e.emit('set-tokens', tokens);
  }

  useEffect(() => {
    const e = emitterRef.current;
    if (!e || !readyRef.current) return;
    e.emit('set-map', {
      imageUrl: map?.image_url ?? null,
      cellSize: map?.grid_data_json?.cellSize ?? 64,
      width: map?.grid_data_json?.width ?? 20,
      height: map?.grid_data_json?.height ?? 20,
    });
  }, [map]);

  useEffect(() => {
    const e = emitterRef.current;
    if (!e || !readyRef.current) return;
    e.emit('set-tokens', tokens);
  }, [tokens]);

  return <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />;
}
