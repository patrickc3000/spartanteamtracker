import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { teamService } from '../services/TeamService';
import { useAuthStore } from '../stores/authStore';
import { useTeamStore } from '../stores/teamStore';
import '../styles/Team.css';

export default function CreateTeam() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { addTeam } = useTeamStore();
  const [teamName, setTeamName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) {
      setError('You must be logged in to create a team');
      return;
    }

    if (teamName.trim().length < 3) {
      setError('Team name must be at least 3 characters');
      return;
    }

    setLoading(true);

    try {
      const team = await teamService.createTeam(teamName.trim(), user.uid);
      addTeam(team);
      navigate(`/team/${team.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create team');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="team-container">
      <div className="team-card">
        <div className="team-header">
          <h1>Create a Team</h1>
          <p>Start a new team for your Spartan race</p>
        </div>

        <form onSubmit={handleSubmit} className="team-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-group">
            <label htmlFor="teamName">Team Name</label>
            <input
              id="teamName"
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Enter your team name"
              required
              disabled={loading}
              maxLength={50}
            />
            <small className="form-hint">
              Choose a memorable name for your team (3-50 characters)
            </small>
          </div>

          <div className="info-box">
            <h3>What happens next?</h3>
            <ul>
              <li>✓ Your team will be created with a unique invite code</li>
              <li>✓ Share the invite code with your teammates</li>
              <li>✓ Track your team's progress during races</li>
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
              {loading ? 'Creating...' : 'Create Team'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
