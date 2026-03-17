import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { teamService } from '../services/TeamService';
import { raceService } from '../services/RaceService';
import { useAuthStore } from '../stores/authStore';
import { useTeamStore } from '../stores/teamStore';
import { useRaceStore } from '../stores/raceStore';
import { Team, TeamMember, Race } from '../types';
import '../styles/Team.css';
import '../styles/Race.css';

export default function TeamDashboard() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { setCurrentTeam, setCurrentTeamMembers } = useTeamStore();
  const { setRaces } = useRaceStore();

  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [races, setLocalRaces] = useState<Race[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showInviteCode, setShowInviteCode] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    loadTeam();
  }, [teamId]);

  const loadTeam = async () => {
    if (!teamId || !user) {
      setError('Invalid team or user');
      setLoading(false);
      return;
    }

    try {
      const teamData = await teamService.getTeam(teamId);

      if (!teamData) {
        setError('Team not found');
        setLoading(false);
        return;
      }

      // Check if user is a member
      if (!teamData.memberIds.includes(user.uid)) {
        setError('You are not a member of this team');
        setLoading(false);
        return;
      }

      setTeam(teamData);
      setCurrentTeam(teamData);

      // Load team members
      const teamMembers = await teamService.getTeamMembers(teamData);
      setMembers(teamMembers);
      setCurrentTeamMembers(teamMembers);

      // Load team races
      const teamRaces = await raceService.getTeamRaces(teamData.id);
      setLocalRaces(teamRaces);
      setRaces(teamRaces);

      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load team');
      setLoading(false);
    }
  };

  const handleCopyInviteCode = async () => {
    if (team) {
      try {
        await navigator.clipboard.writeText(team.inviteCode);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      } catch (err) {
        console.error('Failed to copy invite code');
      }
    }
  };

  const handleLeaveTeam = async () => {
    if (!team || !user) return;

    if (!confirm('Are you sure you want to leave this team?')) {
      return;
    }

    try {
      await teamService.leaveTeam(team.id, user.uid);
      navigate('/home');
    } catch (err: any) {
      setError(err.message || 'Failed to leave team');
    }
  };

  if (loading) {
    return (
      <div className="team-container">
        <div className="loading">Loading team...</div>
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="team-container">
        <div className="error-card">
          <h2>Error</h2>
          <p>{error || 'Team not found'}</p>
          <button onClick={() => navigate('/home')} className="btn-primary">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const isOwner = user?.uid === team.ownerId;

  return (
    <div className="team-dashboard">
      <header className="team-dashboard-header">
        <div>
          <h1>{team.name}</h1>
          <p>{members.length} member{members.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => navigate('/home')} className="btn-secondary">
          Back to Home
        </button>
      </header>

      <main className="team-dashboard-content">
        {/* Invite Code Section */}
        <div className="team-card">
          <h2>Invite Code</h2>
          <p>Share this code with others to invite them to the team:</p>

          <div className="invite-code-display">
            {showInviteCode ? (
              <>
                <div className="invite-code">{team.inviteCode}</div>
                <button onClick={handleCopyInviteCode} className="btn-copy">
                  {copySuccess ? '✓ Copied!' : 'Copy'}
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowInviteCode(true)}
                className="btn-reveal"
              >
                Show Invite Code
              </button>
            )}
          </div>
        </div>

        {/* Races Section */}
        <div className="team-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ margin: 0 }}>Races</h2>
            {isOwner && (
              <button
                onClick={() => navigate(`/create-race/${team.id}`)}
                className="btn-primary"
              >
                ➕ Create Race
              </button>
            )}
          </div>

          {races.length > 0 ? (
            <div className="races-list">
              {races.map((race) => {
                const statusBadge: Record<string, { label: string; className: string }> = {
                  planned: { label: 'Planned', className: 'status-planned' },
                  active: { label: 'Active', className: 'status-active' },
                  completed: { label: 'Completed', className: 'status-completed' },
                };
                const badge = statusBadge[race.status];

                return (
                  <div
                    key={race.id}
                    className="race-item"
                    onClick={() => navigate(`/race/${race.id}`)}
                  >
                    <div className="race-item-info">
                      <h3>
                        {race.name}
                        <span className={`status-badge ${badge.className}`}>
                          {badge.label}
                        </span>
                      </h3>
                      <p>
                        {raceService.getRaceTypeDisplay(race.raceType)} •{' '}
                        {race.startTime.toLocaleDateString()} •{' '}
                        {race.participants.length} participant{race.participants.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <button className="btn-arrow">→</button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <p>No races scheduled yet.</p>
              {isOwner && <p>Create a race to get started!</p>}
            </div>
          )}
        </div>

        {/* Team Members Section */}
        <div className="team-card">
          <h2>Team Members</h2>
          <div className="members-list">
            {members.map((member) => (
              <div key={member.uid} className="member-item">
                <div className="member-info">
                  {member.photoURL && (
                    <img
                      src={member.photoURL}
                      alt={member.displayName}
                      className="member-avatar"
                    />
                  )}
                  {!member.photoURL && (
                    <div className="member-avatar-placeholder">
                      {member.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="member-name">
                      {member.displayName}
                      {member.isOwner && <span className="owner-badge">Owner</span>}
                    </div>
                    <div className="member-email">{member.email}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions Section */}
        <div className="team-card">
          <h2>Actions</h2>
          <div className="team-actions">
            {!isOwner && (
              <button onClick={handleLeaveTeam} className="btn-danger">
                Leave Team
              </button>
            )}
            {isOwner && (
              <div className="info-box">
                <p>As the team owner, you cannot leave the team.</p>
                <p>More management options coming soon!</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
