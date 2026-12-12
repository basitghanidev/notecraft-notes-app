import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Plus,
  Search,
  Download,
  Upload,
  Pin,
  NotebookPen,
  Wifi,
  WifiOff,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { notesApi } from '../services/notesApi';
import { getEnvConfig } from '../config/env';
import NoteCard from '../components/NoteCard';
import NoteEditorModal from '../components/NoteEditorModal';
import ProfileModal from '../components/ProfileModal';
import logger from '../utils/logger';

const NEXT_STATUS = {
  active: 'completed',
  completed: 'archived',
  archived: 'active',
};

export default function DashboardPage() {
  const { user, token } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('updated_at');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [savingNote, setSavingNote] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  const fileInputRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? '' : prev));
    }, 3500);
  }, []);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await notesApi.list({
        search: search || undefined,
        category: categoryFilter !== 'all' ? categoryFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        pinned: pinnedOnly ? 'true' : undefined,
        sortBy,
        sortOrder: sortBy === 'title' ? 'ASC' : 'DESC',
      });
      setNotes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to fetch notes');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, statusFilter, pinnedOnly, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotes();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchNotes]);

  useEffect(() => {
    if (!token) return undefined;
    const { socketUrl } = getEnvConfig();
    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));

    socket.on('note:created', (created) => {
      setNotes((prev) => {
        if (prev.some((n) => n.id === created.id)) return prev;
        return [created, ...prev];
      });
    });

    socket.on('note:updated', (updated) => {
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    });

    socket.on('note:deleted', ({ id }) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    });

    socket.on('notes:imported', () => {
      fetchNotes();
    });

    return () => {
      socket.disconnect();
    };
  }, [token, fetchNotes]);

  const categories = useMemo(() => {
    const unique = new Set(['General', 'Work', 'Personal', 'Ideas', 'Study', 'Tasks']);
    notes.forEach((n) => {
      if (n.category) unique.add(n.category);
    });
    return ['all', ...Array.from(unique)];
  }, [notes]);

  const summary = useMemo(
    () => ({
      total: notes.length,
      pinned: notes.filter((n) => n.isPinned).length,
      active: notes.filter((n) => n.status === 'active').length,
      completed: notes.filter((n) => n.status === 'completed').length,
    }),
    [notes]
  );

  function openNewNote() {
    setEditingNote(null);
    setEditorOpen(true);
  }

  function openEditNote(note) {
    setEditingNote(note);
    setEditorOpen(true);
  }

  async function handleSaveNote(payload) {
    setSavingNote(true);
    try {
      if (editingNote) {
        const updated = await notesApi.update(editingNote.id, payload);
        setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
        showToast('Note updated');
      } else {
        const created = await notesApi.create(payload);
        setNotes((prev) => {
          if (prev.some((n) => n.id === created.id)) return prev;
          return [created, ...prev];
        });
        showToast('Note created');
      }
      setEditorOpen(false);
      setEditingNote(null);
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDeleteNote(note) {
    const confirmed =
      typeof window.confirm === 'function'
        ? window.confirm(`Delete "${note.title}"? This action cannot be undone.`)
        : true;
    if (!confirmed) return;

    try {
      await notesApi.remove(note.id);
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
      showToast('Note deleted');
    } catch (err) {
      setError(err.message || 'Failed to delete note');
    }
  }

  async function handleTogglePin(note) {
    try {
      const updated = await notesApi.update(note.id, { isPinned: !note.isPinned });
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    } catch (err) {
      setError(err.message || 'Failed to update pin state');
    }
  }

  async function handleCycleStatus(note) {
    const nextStatus = NEXT_STATUS[note.status] || 'active';
    try {
      const updated = await notesApi.update(note.id, { status: nextStatus });
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    } catch (err) {
      setError(err.message || 'Failed to update status');
    }
  }

  async function handleExport(format) {
    try {
      const blob = await notesApi.exportNotes(format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = format === 'markdown' ? 'notes-export.md' : 'notes-export.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast(`Exported notes as ${format.toUpperCase()}`);
    } catch (err) {
      setError(err.message || 'Failed to export notes');
    }
  }

  async function handleImportFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw);
      const items = Array.isArray(parsed) ? parsed : parsed.notes;
      const result = await notesApi.importNotes(items);
      showToast(result.message || 'Notes imported');
      fetchNotes();
    } catch (err) {
      logger.error('Failed to import notes file', { message: err.message });
      setError(err.message || 'Invalid JSON import file');
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-badge small">
            <NotebookPen size={18} />
          </div>
          <div>
            <span className="brand-title">NoteCraft</span>
            <span className={`sync-pill ${socketConnected ? 'online' : 'offline'}`}>
              {socketConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
              {socketConnected ? 'Live Sync' : 'HTTP Mode'}
            </span>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleExport('json')}
            title="Export JSON"
          >
            <Download size={15} />
            <span className="hide-sm">Export JSON</span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleExport('markdown')}
            title="Export Markdown"
          >
            <Download size={15} />
            <span className="hide-sm">Export MD</span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
            title="Import Notes JSON"
          >
            <Upload size={15} />
            <span className="hide-sm">Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            hidden
          />

          <button type="button" className="btn-primary" onClick={openNewNote}>
            <Plus size={16} />
            <span>New Note</span>
          </button>

          <button
            type="button"
            className="profile-chip"
            onClick={() => setProfileOpen(true)}
            aria-label="Open user profile"
          >
            <span
              className="profile-chip-dot"
              style={{ backgroundColor: user?.avatarColor || '#4f46e5' }}
            >
              <UserIcon size={13} />
            </span>
            <span className="hide-sm">{user?.name || 'Profile'}</span>
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="stats-strip" aria-label="Notes summary">
          <div className="summary-card">
            <span className="summary-label">Total Notes</span>
            <strong className="summary-value">{summary.total}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Pinned</span>
            <strong className="summary-value">{summary.pinned}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Active</span>
            <strong className="summary-value">{summary.active}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Completed</span>
            <strong className="summary-value">{summary.completed}</strong>
          </div>
        </section>

        <section className="filter-bar" aria-label="Search and filter notes">
          <div className="search-box">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search notes by title, content, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search notes"
            />
          </div>

          <div className="filter-controls">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>

            <select
              aria-label="Sort notes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="updated_at">Recently Updated</option>
              <option value="created_at">Date Created</option>
              <option value="title">Title (A-Z)</option>
            </select>

            <button
              type="button"
              className={`pin-filter-btn ${pinnedOnly ? 'active' : ''}`}
              onClick={() => setPinnedOnly((p) => !p)}
            >
              <Pin size={14} />
              <span>Pinned</span>
            </button>
          </div>
        </section>

        {toast && <div className="toast-banner">{toast}</div>}
        {error && <div className="alert-error">{error}</div>}

        {loading ? (
          <div className="empty-state">
            <p>Loading your notes...</p>
          </div>
        ) : notes.length === 0 ? (
          <div className="empty-state">
            <h3>No notes yet</h3>
            <p>Create your first rich-text note or import an existing JSON backup.</p>
            <button type="button" className="btn-primary" onClick={openNewNote}>
              <Plus size={16} />
              <span>Create First Note</span>
            </button>
          </div>
        ) : (
          <section className="notes-grid" aria-label="Notes list">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onEdit={openEditNote}
                onDelete={handleDeleteNote}
                onTogglePin={handleTogglePin}
                onCycleStatus={handleCycleStatus}
              />
            ))}
          </section>
        )}
      </main>

      <NoteEditorModal
        isOpen={editorOpen}
        initialNote={editingNote}
        onSave={handleSaveNote}
        onCancel={() => {
          setEditorOpen(false);
          setEditingNote(null);
        }}
        saving={savingNote}
      />

      <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}
