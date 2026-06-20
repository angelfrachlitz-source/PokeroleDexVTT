# CODING_STANDARDS — PokeroleDex VTT

## Language & Tools

- **TypeScript** strict mode everywhere
- **pnpm** for package management (never npm/yarn)
- **Vitest** for unit tests
- **ESLint + Prettier** for formatting

## Naming Conventions

| Entity | Convention | Example |
|--------|-----------|---------|
| Files (components) | PascalCase.tsx | `PixelWindow.tsx` |
| Files (utils/hooks) | camelCase.ts | `useBattle.ts` |
| Packages | @pokeroledex/kebab | `@pokeroledex/rules-engine` |
| DB tables | snake_case | `battle_log` |
| TypeScript types | PascalCase | `BattleState` |
| Constants | UPPER_SNAKE | `MAX_ACTIONS_PER_ROUND` |
| i18n keys | dot.notation | `battle.actions.fight` |

## Folder Structure (apps/web)

```
src/
├── features/{name}/
│   ├── components/
│   ├── hooks/
│   ├── store/
│   ├── api/
│   ├── types.ts
│   └── index.ts
├── scenes/          # Phaser scenes
├── lib/             # App-level utilities (supabase client)
├── routes/          # Route definitions
└── App.tsx
```

## Import Order

1. External packages
2. `@pokeroledex/*` packages
3. Feature imports (`@/features/...`)
4. Relative imports
5. Types (with `import type`)

## Component Guidelines

- Prefer function components with hooks
- Extract logic to custom hooks when > 20 lines
- No business logic in components — delegate to packages or hooks
- Use `@pokeroledex/ui` components; don't recreate buttons/windows
- All user-facing strings via `useTranslation()`

## State Management

| Scope | Tool |
|-------|------|
| Server data | TanStack Query |
| Feature UI state | Zustand store per feature |
| Form state | React controlled or react-hook-form |
| Battle state (authoritative) | Supabase DB → Realtime → local cache |

## Error Handling

```typescript
// API calls
try {
  const result = await supabase.from('battles').select();
  if (result.error) throw result.error;
} catch (err) {
  // Show user-friendly i18n error toast
}

// Rules engine
const outcome = rulesEngine.processAction(state, action);
if (!outcome.success) {
  return { error: outcome.reason }; // structured, not thrown
}
```

## Testing

- **Required tests**: `@pokeroledex/dice`, `@pokeroledex/rules-engine`
- Test file co-located: `dice.test.ts` next to `dice.ts`
- No snapshot tests for UI in v1
- Mock Supabase in feature tests

```typescript
describe('rollPool', () => {
  it('counts successes as 4, 5, 6', () => {
    const result = rollPool(5, { rng: () => [3, 4, 5, 6, 1] });
    expect(result.successes).toBe(3);
  });
});
```

## Git Conventions

- Branch: `feature/battle-turn-order`, `fix/dice-crit`
- Commits: imperative mood, concise ("Add initiative roll to battle engine")
- No commits unless user requests

## Dependency Rules

```
ALLOWED:
  apps/web → packages/*
  packages/rules-engine → packages/dice, packages/game-data, packages/types
  packages/ui → packages/i18n (peer)

FORBIDDEN:
  packages/* → apps/web
  packages/dice → any package except types
  packages/* → @supabase/supabase-js
```

## Comments

- Only for non-obvious business logic (e.g., "Pain penalty does NOT affect Vitality per manual p.87")
- No commented-out code in commits
- JSDoc on public package APIs only

## Performance

- Lazy load Phaser scenes
- Lazy load feature routes (`React.lazy`)
- Game data index loaded once at app init
- Debounce token drag updates (100ms) before Realtime publish
