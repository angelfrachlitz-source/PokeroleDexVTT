# 13 — i18n Strategy

## Languages

| Code | Language | Scope |
|------|----------|-------|
| `it` | Italiano | Default UI + rulebook content |
| `en` | English | UI labels only (v1) |

## Library

`react-i18next` with namespace-based JSON files in `@pokeroledex/i18n`.

## File Structure

```
packages/i18n/
├── src/
│   ├── index.ts           # i18n init + exports
│   ├── locales/
│   │   ├── it/
│   │   │   ├── common.json
│   │   │   ├── auth.json
│   │   │   ├── hub.json
│   │   │   ├── campaign.json
│   │   │   ├── battle.json
│   │   │   ├── sheets.json
│   │   │   ├── roguelike.json
│   │   │   └── manual.json
│   │   └── en/
│   │       └── (same namespaces)
```

## Namespace Responsibilities

| Namespace | Content |
|-----------|---------|
| `common` | Buttons (Close, Save, Cancel), errors, loading |
| `auth` | Login, register, OAuth labels |
| `hub` | Hotspot labels, room tooltips |
| `campaign` | VTT UI, GM panel, chat, map controls |
| `battle` | Fight/Bag/Pokémon/Run, turn order, status names |
| `sheets` | Attribute names, tab labels, inventory |
| `roguelike` | Node types, run status, starter select |
| `manual` | Manual browser UI only (not rule content) |

## What Gets Translated

| Content | IT | EN | Notes |
|---------|----|----|-------|
| UI labels/buttons | ✅ | ✅ | All interactive elements |
| Error messages | ✅ | ✅ | User-facing errors |
| Chat system messages | ✅ | ✅ | "X joined the campaign" |
| Rulebook content | ✅ (source) | ❌ v1 | Manual stays Italian from Corebook |
| Pokémon names | ❌ | ❌ | Use official names as-is from data |
| Move names | ❌ | ❌ | From pokerole-data |
| Nature descriptions | ❌ | ❌ | From pokerole-data (English source) |

## User Locale Preference

Stored in `profiles.locale`. Set on:
1. First login (detect browser `navigator.language`)
2. Settings page toggle
3. URL param `?lang=en` (overrides for session)

```typescript
// packages/i18n/src/index.ts
i18n.use(initReactI18next).init({
  resources: { it: itResources, en: enResources },
  lng: profileLocale ?? detectBrowserLocale(),
  fallbackLng: 'it',
  defaultNS: 'common',
  interpolation: { escapeValue: false },
});
```

## Usage in Components

```tsx
import { useTranslation } from 'react-i18next';

function BattleMenu() {
  const { t } = useTranslation('battle');
  return (
    <>
      <PixelButton variant="fight">{t('actions.fight')}</PixelButton>
      <PixelButton variant="bag">{t('actions.bag')}</PixelButton>
    </>
  );
}
```

## Key Examples

### battle.json (IT)
```json
{
  "actions": {
    "fight": "Lotta",
    "bag": "Borsa",
    "pokemon": "Pokémon",
    "run": "Fuga"
  },
  "turnOrder": "Ordine di Iniziativa",
  "actionsRemaining": "{{used}}/{{max}} azioni",
  "reactionWindow": "Finestra Reazione — Schivare o Scontrare?"
}
```

### battle.json (EN)
```json
{
  "actions": {
    "fight": "Fight",
    "bag": "Bag",
    "pokemon": "Pokémon",
    "run": "Run"
  },
  "turnOrder": "Turn Order",
  "actionsRemaining": "{{used}}/{{max}} actions",
  "reactionWindow": "Reaction Window — Evade or Clash?"
}
```

## Attribute Names

Italian UI uses Italian attribute names from the manual:
| Key | IT | EN |
|-----|----|----|
| `strength` | Forza | Strength |
| `dexterity` | Destrezza | Dexterity |
| `vitality` | Vitalità | Vitality |
| `special` | Speciale | Special |
| `insight` | Intuizione | Insight |

## Pluralization

```json
{
  "pokemonCount_one": "{{count}} Pokémon",
  "pokemonCount_other": "{{count}} Pokémon"
}
```

## Date/Time Formatting

Use `Intl.DateTimeFormat` with active locale for chat timestamps.

## Future: English Rulebook

Phase 2+ option: community-translated rule sections stored as `manual/en/` markdown chunks, searchable alongside Italian.

## Testing i18n

- Vitest: verify all keys in `it` exist in `en` (script: `check-i18n-keys.ts`)
- Storybook: locale switcher per component story
- Manual QA: switch locale in settings, verify no missing keys (no raw key strings visible)
