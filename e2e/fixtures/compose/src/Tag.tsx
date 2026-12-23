export type TagProps = {
  text: string;
  tone?: 'plain' | 'hot';
};

export function Tag({ text, tone = 'plain' }: TagProps) {
  return (
    <span
      className="tag"
      style={{
        padding: '2px 10px',
        borderRadius: 999,
        background: tone === 'hot' ? '#fde8eb' : '#eef0f3',
        font: '600 12px system-ui',
      }}
    >
      {text}
    </span>
  );
}
