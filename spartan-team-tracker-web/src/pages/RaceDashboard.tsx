import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { raceService } from '../services/RaceService';
import { teamService } from '../services/TeamService';
import { useAuthStore } from '../stores/authStore';
import { useRaceStore } from '../stores/raceStore';
import { Race, Team, GeoLocation } from '../types';
import { GPSTrackingPanel } from '../components/GPSTrackingPanel';
import { CourseMapUploader } from '../components/CourseMapUploader';
import '../styles/Race.css';

export default function RaceDashboard() {
  const { raceId } = useParams<{ raceId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { setCurrentRace, removeRace } = useRaceStore();

  const [race, setRace] = useState<Race | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadRace();
  }, [raceId]);

  const loadRace = async () => {
    if (!raceId || !user) {
      setError('Invalid race or user');
      setLoading(false);
      return;
    }

    try {
      const raceData = await raceService.getRace(raceId);

      if (!raceData) {
        setError('Race not found');
        setLoading(false);
        return;
      }

      setRace(raceData);
      setCurrentRace(raceData);

      // Load team data
      const teamData = await teamService.getTeam(raceData.teamId);
      if (teamData) {
        setTeam(teamData);

        // Check if user is a team member
        if (!teamData.memberIds.includes(user.uid)) {
          setError('You are not a member of this team');
        }
      }

      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load race');
      setLoading(false);
    }
  };

  const handleStartRace = async () => {
    if (!race) return;

    setActionLoading(true);
    try {
      await raceService.startRace(race.id);
      await loadRace();
    } catch (err: any) {
      setError(err.message || 'Failed to start race');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteRace = async () => {
    if (!race) return;

    if (!confirm('Are you sure you want to complete this race?')) {
      return;
    }

    setActionLoading(true);
    try {
      await raceService.completeRace(race.id);
      await loadRace();
    } catch (err: any) {
      setError(err.message || 'Failed to complete race');
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoinRace = async () => {
    if (!race || !user) return;

    setActionLoading(true);
    try {
      await raceService.addParticipant(race.id, user.uid, user.displayName);
      await loadRace();
    } catch (err: any) {
      setError(err.message || 'Failed to join race');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeaveRace = async () => {
    if (!race || !user) return;

    if (!confirm('Are you sure you want to leave this race?')) {
      return;
    }

    setActionLoading(true);
    try {
      await raceService.removeParticipant(race.id, user.uid);
      await loadRace();
    } catch (err: any) {
      setError(err.message || 'Failed to leave race');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteRace = async () => {
    if (!race || !team) return;

    if (!confirm('Are you sure you want to delete this race? This action cannot be undone.')) {
      return;
    }

    setActionLoading(true);
    try {
      await raceService.deleteRace(race.id);
      removeRace(race.id);
      navigate(`/team/${team.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to delete race');
      setActionLoading(false);
    }
  };

  const handleCourseMapUploaded = async (
    imageUrl: string,
    bounds: { northeast: GeoLocation; southwest: GeoLocation }
  ) => {
    if (!race) return;

    setActionLoading(true);
    try {
      const courseMap = {
        imageUrl,
        georeferencing: {
          bounds,
          controlPoints: [],
        },
      };

      await raceService.updateCourseMap(race.id, courseMap);
      await loadRace(); // Reload to show the new map
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to upload course map');
    } finally {
      setActionLoading(false);
    }
  };

  const formatDateTime = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'full',
      timeStyle: 'short',
    }).format(date);
  };

  const formatDistance = (meters: number) => {
    const km = meters / 1000;
    return `${km}K`;
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; className: string }> = {
      planned: { label: 'Planned', className: 'status-planned' },
      active: { label: 'Active', className: 'status-active' },
      completed: { label: 'Completed', className: 'status-completed' },
    };
    return badges[status] || { label: status, className: '' };
  };

  if (loading) {
    return (
      <div className="race-container">
        <div className="loading">Loading race...</div>
      </div>
    );
  }

  if (error || !race || !team) {
    return (
      <div className="race-container">
        <div className="error-card">
          <h2>Error</h2>
          <p>{error || 'Race not found'}</p>
          <button onClick={() => navigate(-1)} className="btn-primary">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const isParticipant = race.participants.some((p) => p.userId === user?.uid);
  const isOwner = team.ownerId === user?.uid;
  const isTeamMember = team.memberIds.includes(user?.uid || '');
  const canManage = isOwner && race.status === 'planned';
  const canStart = isOwner && race.status === 'planned';
  const canComplete = isOwner && race.status === 'active';
  const canViewTracking = isTeamMember && race.status === 'active';

  const statusBadge = getStatusBadge(race.status);

  return (
    <div className="race-dashboard">
      <header className="race-dashboard-header">
        <div>
          <h1>{race.name}</h1>
          <p>
            <span className={`status-badge ${statusBadge.className}`}>
              {statusBadge.label}
            </span>
            {' • '}
            <span>{raceService.getRaceTypeDisplay(race.raceType)}</span>
          </p>
        </div>
        <button onClick={() => navigate(`/team/${team.id}`)} className="btn-secondary">
          Back to Team
        </button>
      </header>

      <main className="race-dashboard-content">
        {/* Race Details */}
        <div className="race-card">
          <h2>Race Details</h2>
          <div className="race-details-grid">
            <div className="race-detail-item">
              <div className="detail-label">Start Time</div>
              <div className="detail-value">{formatDateTime(race.startTime)}</div>
            </div>
            <div className="race-detail-item">
              <div className="detail-label">Distance</div>
              <div className="detail-value">{formatDistance(race.distance)}</div>
            </div>
            <div className="race-detail-item">
              <div className="detail-label">Participants</div>
              <div className="detail-value">{race.participants.length}</div>
            </div>
            <div className="race-detail-item">
              <div className="detail-label">Team</div>
              <div className="detail-value">{team.name}</div>
            </div>
          </div>
        </div>

        {/* Participants */}
        <div className="race-card">
          <h2>Participants</h2>
          {race.participants.length > 0 ? (
            <div className="participants-list">
              {race.participants.map((participant) => (
                <div key={participant.userId} className="participant-item">
                  <div className="participant-info">
                    <div className="participant-avatar">
                      {participant.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="participant-name">{participant.displayName}</div>
                      <div className="participant-status">{participant.status}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No participants yet. Join the race to get started!</p>
            </div>
          )}
        </div>

        {/* Course Map Uploader - Only for owner */}
        {isOwner && (
          <div className="race-card">
            <CourseMapUploader raceId={race.id} onMapUploaded={handleCourseMapUploaded} />
            {race.courseMap && (
              <div style={{ marginTop: '16px', padding: '12px', background: '#e8f5e9', borderRadius: '6px' }}>
                <strong style={{ color: '#2e7d32' }}>✓ Course map uploaded</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#333' }}>
                  The course map overlay will appear on the GPS tracking map during the race.
                </p>
              </div>
            )}
          </div>
        )}

        {/* GPS Tracking */}
        {canViewTracking && (
          <div className="race-card">
            <GPSTrackingPanel race={race} isParticipant={isParticipant} />
          </div>
        )}

        {/* Actions */}
        <div className="race-card">
          <h2>Actions</h2>
          <div className="race-actions">
            {!isParticipant && race.status !== 'completed' && (
              <button
                onClick={handleJoinRace}
                className="btn-primary"
                disabled={actionLoading}
              >
                Join Race
              </button>
            )}

            {isParticipant && race.status === 'planned' && (
              <button
                onClick={handleLeaveRace}
                className="btn-secondary"
                disabled={actionLoading}
              >
                Leave Race
              </button>
            )}

            {canStart && (
              <button
                onClick={handleStartRace}
                className="btn-primary"
                disabled={actionLoading || race.participants.length === 0}
              >
                Start Race
              </button>
            )}

            {canComplete && (
              <button
                onClick={handleCompleteRace}
                className="btn-primary"
                disabled={actionLoading}
              >
                Complete Race
              </button>
            )}

            {race.status === 'completed' && (
              <div className="info-box">
                <p>This race has been completed.</p>
              </div>
            )}

            {/* Delete Race - Only for team owner */}
            {isOwner && (
              <>
                <div style={{ borderTop: '1px solid #ddd', marginTop: '20px', paddingTop: '20px' }}>
                  <button
                    onClick={handleDeleteRace}
                    className="btn-secondary"
                    disabled={actionLoading}
                    style={{
                      background: '#fee',
                      color: '#c33',
                      borderColor: '#fcc',
                    }}
                  >
                    🗑️ Delete Race
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
