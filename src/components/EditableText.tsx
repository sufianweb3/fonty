import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react';

interface EditableTextProps {
  text: string;
  onInput: (value: string) => void;
  ariaLabel: string;
  className?: string;
  style?: CSSProperties;
  singleLine?: boolean;
  as?: 'span' | 'div' | 'p' | 'h1' | 'h2' | 'strong';
  title?: string;
}

/**
 * Uncontrolled contentEditable text. React never re-writes its text while the
 * user types (so the caret is stable); remount it with a changed `key` when
 * the underlying system or reset copy changes.
 */
export function EditableText({
  text,
  onInput,
  ariaLabel,
  className,
  style,
  singleLine = true,
  as = 'span',
  title = 'Click to edit this copy',
}: EditableTextProps) {
  const ref = useRef<HTMLElement | null>(null);
  const initial = useRef(text);
  const lastGood = useRef(text);

  useEffect(() => {
    const node = ref.current;
    if (node && node.textContent !== initial.current) node.textContent = initial.current;
    // Only on mount: contentEditable text is user-owned after mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInput = (event: React.FormEvent<HTMLElement>) => {
    const raw = event.currentTarget.textContent ?? '';
    const value = singleLine ? raw.replace(/\s*\n\s*/g, ' ') : raw.replace(/\n{2,}/g, '\n');
    if (value.trim().length > 0) lastGood.current = value;
    onInput(value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' && singleLine) {
      event.preventDefault();
      event.currentTarget.blur();
    }
    if (event.key === 'Escape') {
      event.currentTarget.blur();
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLElement>) => {
    const raw = (event.currentTarget.textContent ?? '').trim();
    if (raw.length === 0) {
      event.currentTarget.textContent = lastGood.current;
      onInput(lastGood.current);
    } else if (event.currentTarget.textContent !== raw) {
      event.currentTarget.textContent = raw;
      onInput(raw);
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLElement>) => {
    // Paste as plain text so specimen copy keeps its typographic styling.
    event.preventDefault();
    const pasted = event.clipboardData.getData('text/plain').replace(/\s*\n\s*/g, ' ');
    document.execCommand('insertText', false, pasted);
  };

  const Tag = as as 'span';

  return (
    <Tag
      ref={ref as React.RefObject<HTMLSpanElement>}
      className={`editable${className ? ` ${className}` : ''}`}
      style={style}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={ariaLabel}
      aria-multiline={!singleLine}
      spellCheck={false}
      title={title}
      data-editable="true"
      onInput={handleInput}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      onPaste={handlePaste}
    />
  );
}
