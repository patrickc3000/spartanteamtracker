import { useState, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { raceService } from '../services/RaceService';
import { useRaceStore } from '../stores/raceStore';
import { RaceType, CheckpointType, GeoLocation } from '../types';
import '../styles/Race.css';

interface CheckpointInput {
  name: string;
  type: CheckpointType;
  location: GeoLocation | null;
  radius: number;
  latInput: string; // Raw input value for latitude
  lngInput: string; // Raw input value for longitude
}

export default function CreateRace() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const { addRace } = useRaceStore();

  const [raceName, setRaceName] = useState('');
  const [raceType, setRaceType] = useState<RaceType>('sprint');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [checkpoints, setCheckpoints] = useState<CheckpointInput[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const addCheckpoint = () => {
    setCheckpoints([
      ...checkpoints,
      {
        name: '',
        type: 'mile',
        location: null,
        radius: 50,
        latInput: '',
        lngInput: '',
      },
    ]);
  };

  const removeCheckpoint = (index: number) => {
    setCheckpoints(checkpoints.filter((_, i) => i !== index));
  };

  const updateCheckpoint = (index: number, field: keyof CheckpointInput, value: any) => {
    const updated = [...checkpoints];
    updated[index] = { ...updated[index], [field]: value };
    setCheckpoints(updated);
  };

  const getCurrentLocation = (index: number) => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const updated = [...checkpoints];
        updated[index] = {
          ...updated[index],
          location: { lat, lng },
          latInput: lat.toString(),
          lngInput: lng.toString(),
        };
        setCheckpoints(updated);
      },
      (error) => {
        alert(`Unable to get location: ${error.message}`);
      }
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!teamId) {
      setError('Team ID is required');
      return;
    }

    if (raceName.trim().length < 3) {
      setError('Race name must be at least 3 characters');
      return;
    }

    if (!startDate) {
      setError('Start date is required');
      return;
    }

    // Validate checkpoints
    const validatedCheckpoints = checkpoints.map((cp, index) => {
      if (!cp.name.trim()) {
        throw new Error(`Checkpoint ${index + 1} must have a name`);
      }
      if (!cp.location) {
        throw new Error(`Checkpoint ${index + 1} must have a location`);
      }
      if (cp.radius <= 0) {
        throw new Error(`Checkpoint ${index + 1} must have a positive radius`);
      }
      return {
        id: `cp-${Date.now()}-${index}`,
        name: cp.name.trim(),
        type: cp.type,
        location: cp.location,
        radius: cp.radius,
        order: index,
      };
    });

    setLoading(true);

    try {
      // Combine date and time
      const startDateTime = new Date(`${startDate}T${startTime}`);
      const distance = raceService.getDefaultDistance(raceType);

      const race = await raceService.createRace(
        teamId,
        raceName.trim(),
        raceType,
        startDateTime,
        distance,
        validatedCheckpoints
      );

      addRace(race);
      navigate(`/team/${teamId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create race');
    } finally {
      setLoading(false);
    }
  };

  const raceTypes: { value: RaceType; label: string; distance: string }[] = [
    { value: 'sprint', label: 'Sprint', distance: '5K, 20-23 obstacles' },
    { value: 'super', label: 'Super', distance: '10K, 24-29 obstacles' },
    { value: 'beast', label: 'Beast', distance: '21K, 30-35 obstacles' },
    { value: 'ultra', label: 'Ultra', distance: '50K, 60+ obstacles' },
  ];

  return (
    <div className="race-container">
      <div className="race-card">
        <div className="race-header">
          <h1>Create a Race Event</h1>
          <p>Set up a new race for your team</p>
        </div>

        <form onSubmit={handleSubmit} className="race-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-group">
            <label htmlFor="raceName">Race Name</label>
            <input
              id="raceName"
              type="text"
              value={raceName}
              onChange={(e) => setRaceName(e.target.value)}
              placeholder="e.g., Seattle Sprint 2026"
              required
              disabled={loading}
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label htmlFor="raceType">Race Type</label>
            <select
              id="raceType"
              value={raceType}
              onChange={(e) => setRaceType(e.target.value as RaceType)}
              disabled={loading}
            >
              {raceTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label} - {type.distance}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="startDate">Start Date</label>
              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                disabled={loading}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div className="form-group">
              <label htmlFor="startTime">Start Time</label>
              <input
                id="startTime"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          {/* Checkpoints Section */}
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <label>Checkpoints (Optional)</label>
              <button
                type="button"
                onClick={addCheckpoint}
                className="btn-secondary"
                disabled={loading}
                style={{ fontSize: '14px', padding: '6px 12px' }}
              >
                ➕ Add Checkpoint
              </button>
            </div>

            {checkpoints.length === 0 ? (
              <div className="info-box" style={{ marginTop: '8px' }}>
                <p style={{ margin: 0, fontSize: '14px' }}>
                  Add checkpoints to track participant progress at specific locations during the race.
                </p>
              </div>
            ) : (
              <div className="checkpoints-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {checkpoints.map((checkpoint, index) => (
                  <div
                    key={index}
                    style={{
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      padding: '16px',
                      background: '#f9f9f9',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <h4 style={{ margin: 0, fontSize: '16px' }}>Checkpoint {index + 1}</h4>
                      <button
                        type="button"
                        onClick={() => removeCheckpoint(index)}
                        className="btn-secondary"
                        disabled={loading}
                        style={{ fontSize: '12px', padding: '4px 8px', background: '#fee', color: '#c33' }}
                      >
                        🗑️ Remove
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div className="form-group">
                        <label htmlFor={`cp-name-${index}`} style={{ fontSize: '13px' }}>Name</label>
                        <input
                          id={`cp-name-${index}`}
                          type="text"
                          value={checkpoint.name}
                          onChange={(e) => updateCheckpoint(index, 'name', e.target.value)}
                          placeholder="e.g., Water Station 1"
                          disabled={loading}
                          style={{ fontSize: '14px' }}
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor={`cp-type-${index}`} style={{ fontSize: '13px' }}>Type</label>
                        <select
                          id={`cp-type-${index}`}
                          value={checkpoint.type}
                          onChange={(e) => updateCheckpoint(index, 'type', e.target.value as CheckpointType)}
                          disabled={loading}
                          style={{ fontSize: '14px' }}
                        >
                          <option value="start">Start</option>
                          <option value="mile">Mile Marker</option>
                          <option value="obstacle">Obstacle</option>
                          <option value="transition">Transition</option>
                          <option value="finish">Finish</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label htmlFor={`cp-radius-${index}`} style={{ fontSize: '13px' }}>Detection Radius (meters)</label>
                        <input
                          id={`cp-radius-${index}`}
                          type="number"
                          value={checkpoint.radius}
                          onChange={(e) => updateCheckpoint(index, 'radius', Number(e.target.value))}
                          min="10"
                          max="500"
                          disabled={loading}
                          style={{ fontSize: '14px' }}
                        />
                      </div>

                      <div className="form-group">
                        <label style={{ fontSize: '13px' }}>Latitude</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={checkpoint.latInput}
                          onChange={(e) => {
                            const value = e.target.value;
                            const updated = [...checkpoints];
                            updated[index] = { ...updated[index], latInput: value };

                            // Parse and update location if valid number
                            const lat = parseFloat(value);
                            if (value !== '' && !isNaN(lat)) {
                              updated[index].location = {
                                lat,
                                lng: checkpoint.location?.lng || 0,
                              };
                            } else if (value === '') {
                              updated[index].location = null;
                            }
                            setCheckpoints(updated);
                          }}
                          placeholder="e.g., 47.6062 or -33.8688"
                          disabled={loading}
                          style={{ fontSize: '14px' }}
                        />
                      </div>

                      <div className="form-group">
                        <label style={{ fontSize: '13px' }}>Longitude</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={checkpoint.lngInput}
                          onChange={(e) => {
                            const value = e.target.value;
                            const updated = [...checkpoints];
                            updated[index] = { ...updated[index], lngInput: value };

                            // Parse and update location if valid number
                            const lng = parseFloat(value);
                            if (value !== '' && !isNaN(lng)) {
                              updated[index].location = {
                                lat: checkpoint.location?.lat || 0,
                                lng,
                              };
                            } else if (value === '') {
                              updated[index].location = null;
                            }
                            setCheckpoints(updated);
                          }}
                          placeholder="e.g., -122.3321"
                          disabled={loading}
                          style={{ fontSize: '14px' }}
                        />
                      </div>
                    </div>

                    <div style={{ marginTop: '12px' }}>
                      <button
                        type="button"
                        onClick={() => getCurrentLocation(index)}
                        className="btn-secondary"
                        disabled={loading}
                        style={{ fontSize: '13px', width: '100%' }}
                      >
                        📍 Use My Current Location
                      </button>
                    </div>

                    {!checkpoint.location && (
                      <div style={{ marginTop: '8px', fontSize: '12px', color: '#c33' }}>
                        ⚠️ Location required - enter coordinates or use current location button
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="info-box">
            <h3>What's included:</h3>
            <ul>
              <li>✓ Automatic distance tracking</li>
              <li>✓ Team participant management</li>
              <li>✓ Real-time race status</li>
              <li>✓ GPS tracking with live metrics</li>
              <li>✓ Automatic checkpoint detection</li>
            </ul>
          </div>

          <div className="form-actions">
            <button
              type="button"
              onClick={() => navigate(`/team/${teamId}`)}
              className="btn-secondary"
              disabled={loading}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Creating...' : 'Create Race'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
