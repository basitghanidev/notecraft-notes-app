import { useEffect, useState } from 'react';
import { X, LogOut, UserCheck, Activity } from 'lucide-react';
import { authApi } from '../services/notesApi';
import { useAuth } from '../context/AuthContext';

export default function ProfileModal({ isOpen, onClose }) {
  const { user, logout, refreshUser } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setNameInput(user?.name || '');
    setStatusMsg('');

    let active = true;
    authApi
      .getMe()
      .then((data) => {
        if (active) setProfileData(data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setSaving(true);
    setStatusMsg('');
    try {
      const data = await authApi.updateProfile({ name: nameInput.trim() });
      refreshUser(data.user);
      setStatusMsg('Profile updated.');
    } catch (err) {
      setStatusMsg(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  const initials = (user.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const stats = profileData?.stats || { totalNotes: 0, pinnedNotes: 0, completedNotes: 0 };
  const activities = profileData?.recentActivity || [];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="User Profile">
      <div className="modal-panel modal-profile">
        <div className="modal-header">
          <h2>User Profile</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close profile">
            <X size={18} />
          </button>
        </div>

        <div className="profile-hero">
          <div className="profile-avatar" style={{ backgroundColor: user.avatarColor || '#4f46e5' }}>
            {initials}
          </div>
          <div>
            <h3>{user.name}</h3>
            <p className="muted-text">{user.email}</p>
            {user.createdAt && (
              <p className="muted-small">
                Member since {new Date(user.createdAt).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>

        <div className="profile-stats-grid">
          <div className="stat-box">
            <span className="stat-value">{stats.totalNotes}</span>
            <span className="stat-label">Total Notes</span>
          </div>
          <div className="stat-box">
            <span className="stat-value">{stats.pinnedNotes}</span>
            <span className="stat-label">Pinned</span>
          </div>
          <div className="stat-box">
            <span className="stat-value">{stats.completedNotes}</span>
            <span className="stat-label">Completed</span>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="profile-form">
          <label htmlFor="profile-name">Display Name</label>
          <div className="profile-name-row">
            <input
              id="profile-name"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              minLength={2}
              maxLength={120}
              required
            />
            <button type="submit" className="btn-secondary" disabled={saving}>
              <UserCheck size={15} />
              <span>{saving ? 'Saving...' : 'Update'}</span>
            </button>
          </div>
          {statusMsg && <p className="muted-small">{statusMsg}</p>}
        </form>

        {activities.length > 0 && (
          <div className="profile-activity">
            <h4>
              <Activity size={14} /> Recent Activity
            </h4>
            <ul>
              {activities.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <span>{item.action.replace(/_/g, ' ')}</span>
                  <time>{new Date(item.created_at).toLocaleString()}</time>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn-danger" onClick={logout}>
            <LogOut size={16} />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
