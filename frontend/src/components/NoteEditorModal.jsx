import { useEffect, useState } from 'react';
import { X, Pin, Save } from 'lucide-react';
import RichTextEditor from './RichTextEditor';

const NOTE_COLORS = [
  { label: 'White', value: '#ffffff' },
  { label: 'Butter', value: '#fef9c3' },
  { label: 'Sky', value: '#dbeafe' },
  { label: 'Mint', value: '#dcfce7' },
  { label: 'Blush', value: '#fce7f3' },
  { label: 'Lavender', value: '#f3e8ff' },
];

const CATEGORIES = ['General', 'Work', 'Personal', 'Ideas', 'Study', 'Tasks'];

export default function NoteEditorModal({ isOpen, initialNote, onSave, onCancel, saving }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('<p></p>');
  const [category, setCategory] = useState('General');
  const [tagsInput, setTagsInput] = useState('');
  const [color, setColor] = useState('#ffffff');
  const [status, setStatus] = useState('active');
  const [isPinned, setIsPinned] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialNote) {
      setTitle(initialNote.title || '');
      setContent(initialNote.content || '<p></p>');
      setCategory(initialNote.category || 'General');
      setTagsInput((initialNote.tags || []).join(', '));
      setColor(initialNote.color || '#ffffff');
      setStatus(initialNote.status || 'active');
      setIsPinned(Boolean(initialNote.isPinned));
    } else {
      setTitle('');
      setContent('<p></p>');
      setCategory('General');
      setTagsInput('');
      setColor('#ffffff');
      setStatus('active');
      setIsPinned(false);
    }
    setError('');
  }, [isOpen, initialNote]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title for your note.');
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      await onSave({
        title: title.trim(),
        content,
        category,
        tags,
        color,
        status,
        isPinned,
      });
    } catch (err) {
      setError(err.message || 'Failed to save note');
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Note Editor">
      <div className="modal-panel modal-editor" style={{ backgroundColor: color }}>
        <div className="modal-header">
          <h2>{initialNote ? 'Edit Note' : 'Create New Note'}</h2>
          <div className="modal-header-actions">
            <button
              type="button"
              className={`pin-toggle-btn ${isPinned ? 'active' : ''}`}
              onClick={() => setIsPinned((prev) => !prev)}
            >
              <Pin size={15} />
              <span>{isPinned ? 'Pinned' : 'Pin Note'}</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onCancel}
              aria-label="Close editor"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="editor-form">
          {error && <div className="alert-error">{error}</div>}

          <div className="form-group">
            <label htmlFor="note-title">Title</label>
            <input
              id="note-title"
              type="text"
              className="input-title"
              placeholder="Give your note a clear title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={255}
              required
            />
          </div>

          <div className="editor-meta-row">
            <div className="form-group">
              <label htmlFor="note-category">Category</label>
              <select
                id="note-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="note-status">Status</label>
              <select
                id="note-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="form-group form-group-grow">
              <label htmlFor="note-tags">Tags (comma-separated)</label>
              <input
                id="note-tags"
                type="text"
                placeholder="e.g. sprint, architecture, ideas"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Card Color</label>
            <div className="color-swatches">
              {NOTE_COLORS.map((swatch) => (
                <button
                  key={swatch.value}
                  type="button"
                  className={`color-swatch ${color === swatch.value ? 'selected' : ''}`}
                  style={{ backgroundColor: swatch.value }}
                  title={swatch.label}
                  aria-label={`Select ${swatch.label} color`}
                  onClick={() => setColor(swatch.value)}
                />
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Content</label>
            <RichTextEditor value={content} onChange={setContent} />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Save Note'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
