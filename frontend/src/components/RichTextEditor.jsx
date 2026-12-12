import { useEffect, useRef } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Code,
  RemoveFormatting,
} from 'lucide-react';
import DOMPurify from 'dompurify';

const TOOLBAR_ACTIONS = [
  { id: 'bold', label: 'Bold', command: 'bold', icon: Bold },
  { id: 'italic', label: 'Italic', command: 'italic', icon: Italic },
  { id: 'underline', label: 'Underline', command: 'underline', icon: Underline },
  { id: 'strike', label: 'Strikethrough', command: 'strikeThrough', icon: Strikethrough },
  { id: 'h1', label: 'Heading 1', command: 'formatBlock', arg: 'H1', icon: Heading1 },
  { id: 'h2', label: 'Heading 2', command: 'formatBlock', arg: 'H2', icon: Heading2 },
  { id: 'ul', label: 'Bullet List', command: 'insertUnorderedList', icon: List },
  { id: 'ol', label: 'Numbered List', command: 'insertOrderedList', icon: ListOrdered },
  { id: 'quote', label: 'Blockquote', command: 'formatBlock', arg: 'BLOCKQUOTE', icon: Quote },
  { id: 'code', label: 'Code Block', command: 'formatBlock', arg: 'PRE', icon: Code },
  { id: 'clear', label: 'Clear Formatting', command: 'removeFormat', icon: RemoveFormatting },
];

export default function RichTextEditor({ value = '', onChange, placeholder = 'Start writing your note...' }) {
  const editorRef = useRef(null);
  const lastHtmlRef = useRef(value);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const sanitized = DOMPurify.sanitize(value || '');
    if (sanitized !== lastHtmlRef.current || el.innerHTML !== sanitized) {
      el.innerHTML = sanitized;
      lastHtmlRef.current = sanitized;
    }
  }, [value]);

  function emitChange() {
    const el = editorRef.current;
    if (!el) return;
    const clean = DOMPurify.sanitize(el.innerHTML);
    lastHtmlRef.current = clean;
    onChange(clean);
  }

  function applyCommand(action) {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    if (typeof document.execCommand === 'function') {
      document.execCommand(action.command, false, action.arg || null);
    }
    emitChange();
  }

  return (
    <div className="rte-wrapper" data-testid="rich-text-editor">
      <div className="rte-toolbar" role="toolbar" aria-label="Text formatting toolbar">
        {TOOLBAR_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              className="rte-btn"
              title={action.label}
              aria-label={action.label}
              onMouseDown={(e) => {
                e.preventDefault();
                applyCommand(action);
              }}
            >
              <Icon size={15} />
            </button>
          );
        })}
      </div>

      <div
        ref={editorRef}
        className="rte-surface"
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label="Note content editor"
        data-placeholder={placeholder}
        onInput={emitChange}
        onBlur={emitChange}
        suppressContentEditableWarning
      />
    </div>
  );
}
