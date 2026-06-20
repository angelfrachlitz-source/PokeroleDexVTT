import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '@pokeroledex/i18n';
import { ChatMessage, IconButton } from '@pokeroledex/ui';
import type { MessageRow } from './api';

interface ChatPanelProps {
  messages: MessageRow[];
  memberNames: Record<string, string>;
  onSend: (content: string) => void;
}

export function ChatPanel({ messages, memberNames, onSend }: ChatPanelProps) {
  const { t } = useTranslation('campaign');
  const [text, setText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText('');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
        {messages.length === 0 ? (
          <p style={{ padding: 12, color: '#888', fontSize: 13 }}>{t('chat.empty')}</p>
        ) : (
          messages.map((m) => (
            <ChatMessage
              key={m.id}
              type={m.type}
              author={m.user_id ? memberNames[m.user_id] ?? '?' : undefined}
              content={m.content}
            />
          ))
        )}
      </div>
      <div style={{ display: 'flex', gap: 6, padding: 8, borderTop: '2px solid rgba(0,0,0,0.15)' }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder={t('chat.placeholder')}
          style={{
            flex: 1,
            padding: '8px 10px',
            border: '2px solid var(--color-ink)',
            fontFamily: 'var(--font-body)',
            fontSize: 13,
          }}
        />
        <IconButton label={t('chat.title')} onClick={submit}>
          ➤
        </IconButton>
      </div>
    </div>
  );
}
