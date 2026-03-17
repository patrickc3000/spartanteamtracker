import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/AuthService';
import { teamService } from '../services/TeamService';
import { useAuthStore } from '../stores/authStore';
import { useTeamStore } from '../stores/teamStore';
import { Team } from '../types';
import '../styles/Home.css';

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { teams, setTeams } = useTeamStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserTeams();
  }, [user]);

  const loadUserTeams = async () => {
    if (!user) return;

    try {
      const userTeams = await teamService.getUserTeams(user.uid);
      setTeams(userTeams);
    } catch (err) {
      console.error('Failed to load teams:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.signOut();
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <div className="home-container">
      <header className="home-header">
        <h1>Spartan Team Tracker</h1>
        <div className="user-info">
          <span>Welcome, {user?.displayName}!</span>
          <button onClick={handleLogout} className="btn-secondary">
            Logout
          </button>
        </div>
      </header>

      <main className="home-content">
        {/* Team Management Section */}
        <div className="welcome-card">
          <h2>Team Management</h2>
          <p>Create a team or join an existing one to start tracking your race</p>

          <div className="team-actions-home">
            <button
              onClick={() => navigate('/create-team')}
              className="btn-primary btn-large"
            >
              ➕ Create Team
            </button>
            <button
              onClick={() => navigate('/join-team')}
              className="btn-secondary btn-large"
            >
              🔗 Join Team
            </button>
          </div>
        </div>

        {/* My Teams Section */}
        <div className="welcome-card">
          <h2>My Teams</h2>
          {loading ? (
            <p>Loading teams...</p>
          ) : teams.length > 0 ? (
            <div className="teams-list">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className="team-item"
                  onClick={() => navigate(`/team/${team.id}`)}
                >
                  <div className="team-item-info">
                    <h3>{team.name}</h3>
                    <p>{team.memberIds.length} member{team.memberIds.length !== 1 ? 's' : ''}</p>
                  </div>
                  <button className="btn-arrow">→</button>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>You haven't joined any teams yet.</p>
              <p>Create a new team or join an existing one to get started!</p>
            </div>
          )}
        </div>

        {/* Features Coming Soon */}
        <div className="welcome-card">
          <h2>Coming Soon</h2>
          <div className="features">
            <ul>
              <li>✅ Team management</li>
              <li>🏃 Race tracking with GPS</li>
              <li>🗺️ Live maps with participant locations</li>
              <li>📊 Real-time race metrics</li>
              <li>🎯 Checkpoint tracking</li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
