import DOMPurify from 'dompurify';
import { Pin, Edit3, Trash2, CheckCircle2, Circle, Archive } from 'lucide-react';

const STATUS_META = {
  active: { label: 'Active', icon: Circle, className: 'status-active' },
  completed: { label: 'Done', icon: CheckCircle2, className: 'status-completed' },
  archived: { label: 'Archived', icon: Archive, className: 'status-archived' },
};

export default function NoteCard({ note, onEdit, onDelete, onTogglePin, onCycleStatus }) {
  const statusInfo = STATUS_META[note.status] || STATUS_META.active;
  const StatusIcon = statusInfo.icon;
  const sanitizedHtml = DOMPurify.sanitize(note.content || '<p></p>');

  const formattedDate = note.updatedAt
    ? new Date(note.updatedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Just now';

  return (
    <article
      className={`note-card ${note.isPinned ? 'note-card-pinned' : ''}`}
      style={{ backgroundColor: note.color || '#ffffff' }}
      data-testid={`note-card-${note.id}`}
    >
      <div className="note-card-header">
        <div className="note-card-badges">
          <span className="note-category-pill">{note.category || 'General'}</span>
          <button
            type="button"
            className={`note-status-btn ${statusInfo.className}`}
            onClick={() => onCycleStatus(note)}
            title="Click to cycle status"
          >
            <StatusIcon size={13} />
            <span>{statusInfo.label}</span>
          </button>
        </div>

        <div className="note-card-actions">
          <button
            type="button"
            className={`icon-btn ${note.isPinned ? 'icon-btn-active' : ''}`}
            onClick={() => onTogglePin(note)}
            aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
            title={note.isPinned ? 'Unpin note' : 'Pin note'}
          >
            <Pin size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEdit(note)}
            aria-label={`Edit ${note.title}`}
            title="Edit note"
          >
            <Edit3 size={15} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={() => onDelete(note)}
            aria-label={`Delete ${note.title}`}
            title="Delete note"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <h3 className="note-card-title" onClick={() => onEdit(note)}>
        {note.title}
      </h3>

      <div
        className="note-card-preview"
        onClick={() => onEdit(note)}
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
      />

      <div className="note-card-footer">
        <div className="note-tags-list">
          {(note.tags || []).slice(0, 4).map((tag) => (
            <span key={tag} className="note-tag">
              #{tag}
            </span>
          ))}
        </div>
        <time className="note-date">{formattedDate}</time>
      </div>
    </article>
  );
}
