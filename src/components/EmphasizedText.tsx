import { Fragment } from 'react';

interface EmphasizedTextProps {
  text: string;
  strongClassName?: string;
}

/**
 * 將文案中的 `**重點字**` 安全轉為 React `<strong>` 粗體節點（純 JSX 拆分，零 HTML 注入風險）。
 */
export function EmphasizedText({
  text,
  strongClassName = 'font-bold text-zinc-900',
}: EmphasizedTextProps) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, idx) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={idx} className={strongClassName}>
            {part.slice(2, -2)}
          </strong>
        ) : (
          <Fragment key={idx}>{part}</Fragment>
        )
      )}
    </>
  );
}
