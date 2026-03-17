import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { teamService } from '../services/TeamService';
import { useAuthStore } from '../stores/authStore';
import { useTeamStore } from '../stores/teamStore';
import '../styles/Team.css';

export default function JoinTeam() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { addTeam } = useTeamStore();
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) {
      setError('You must be logged in to join a team');
      return;
    }

    if (inviteCode.trim().length !== 6) {
      setError('Invite code must be 6 characters');
      return;
    }

    setLoading(true);

    try {
      const team = await teamService.joinTeam(inviteCode.trim(), user.uid);
      addTeam(team);
      navigate(`/team/${team.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to join team');
    } finally {
      setLoading(false);
    }
  };

  const handleCodeChange = (value: string) => {
    // Convert to uppercase and limit to 6 characters
    setInviteCode(value.toUpperCase().slice(0, 6));
  };

  return (
    <div className="team-container">
      <div className="team-card">
        <div className="team-header">
          <h1>Join a Team</h1>
          <p>Enter the 6-character invite code to join an existing team</p>
        </div>

        <form onSubmit={handleSubmit} className="team-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-group">
            <label htmlFor="inviteCode">Invite Code</label>
            <input
              id="inviteCode"
              type="text"
              value={inviteCode}
              onChange={(e) => handleCodeChange(e.target.value)}
              placeholder="ABC123"
              required
              disabled={loading}
              maxLength={6}
              className="invite-code-input"
            />
            <small className="form-hint">
              Ask your team captain for the 6-character code
            </small>
          </div>

          <div className="info-box">
            <h3>How to find your invite code:</h3>
            <ul>
              <li>Ask your team captain or another team member</li>
              <li>The code is case-insensitive (ABC123 = abc123)</li>
              <li>Each team has a unique code</li>
            </ul>
          </div>

          <div className="form-actions">
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="btn-secondary"
              disabled={loading}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Joining...' : 'Join Team'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
