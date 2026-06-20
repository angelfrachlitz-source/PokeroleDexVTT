import { i18n, setLocale, type SupportedLocale } from '@pokeroledex/i18n';
import { useState } from 'react';

const LOCALES: SupportedLocale[] = ['it', 'en'];

export function LocaleSwitcher() {
  const [current, setCurrent] = useState<SupportedLocale>(
    (i18n.language as SupportedLocale) ?? 'it',
  );

  function change(locale: SupportedLocale) {
    setLocale(locale);
    setCurrent(locale);
  }

  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {LOCALES.map((loc) => (
        <button
          key={loc}
          type="button"
          onClick={() => change(loc)}
          style={{
            fontFamily: 'var(--font-pixel)',
            fontSize: 8,
            padding: '4px 6px',
            border: '2px solid var(--color-ink)',
            background: current === loc ? 'var(--color-menu-blue)' : 'var(--color-cream)',
            color: current === loc ? '#fff' : 'var(--color-ink)',
            cursor: 'pointer',
          }}
        >
          {loc.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
