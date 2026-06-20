export type ChatMessageType = 'chat' | 'system' | 'roll';

export interface ChatMessageProps {
  author?: string;
  content: string;
  type?: ChatMessageType;
  timestamp?: string;
}

export function ChatMessage({ author, content, type = 'chat', timestamp }: ChatMessageProps) {
  return (
    <div className={`chat-message chat-message--${type}`}>
      {type === 'chat' && author && <span className="chat-message__author">{author}:</span>}
      {type === 'roll' && author && <span className="chat-message__author">🎲 {author}</span>}
      <span>{content}</span>
      {timestamp && (
        <span style={{ opacity: 0.5, fontSize: 10, marginLeft: 6 }}>{timestamp}</span>
      )}
    </div>
  );
}
