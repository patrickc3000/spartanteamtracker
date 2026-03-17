// GPS Tracking orchestrator component
import React, { useState, useRef, useEffect } from 'react';
import { Race } from '../types';
import { useRaceTracking } from '../hooks/useRaceTracking';
import { RaceMap } from './RaceMap';
import { MetricsDashboard } from './MetricsDashboard';
import { useAuthStore } from '../stores/authStore';

interface GPSTrackingPanelProps {
  race: Race;
  isParticipant: boolean;
}

export const GPSTrackingPanel: React.FC<GPSTrackingPanelProps> = ({ race, isParticipant }) => {
  const { user } = useAuthStore();
  const [followUser, setFollowUser] = useState(true);
  const [testMode, setTestMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    trackingActive,
    startTracking,
    stopTracking,
    currentUserLocation,
    participantLocations,
    participantPaths,
    currentUserMetrics,
    error,
  } = useRaceTracking({
    raceId: race.id,
    race,
    enabled: race.status === 'active',
  });

  const handleStartTracking = async () => {
    const success = await startTracking();
    if (success) {
      console.log('GPS tracking started successfully');
    }
  };

  const handleStopTracking = async () => {
    await stopTracking();
    console.log('GPS tracking stopped');
  };

  const handleTestMode = () => {
    setTestMode(true);
    console.log('Test mode enabled - using simulated GPS data');
  };

  const handleFullscreen = async () => {
    if (!containerRef.current) return;

    try {
      if (!isFullscreen) {
        // Enter fullscreen
        if (containerRef.current.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        }
      } else {
        // Exit fullscreen
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch (err) {
      console.error('Fullscreen error:', err);
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  if (!user) {
    return null;
  }

  // Test mode - simulated location (Berlin)
  const testLocation = testMode ? {
    id: `test-${Date.now()}`,
    userId: user.uid,
    location: { lat: 52.5200, lng: 13.4050 }, // Berlin
    accuracy: 10,
    speed: 3.5, // ~7.8 mph running pace
    timestamp: new Date(),
  } : null;

  const isActive = trackingActive || testMode;
  const displayLocation = testMode ? testLocation : currentUserLocation;

  return (
    <div
      ref={containerRef}
      className={`gps-tracking-panel-container ${isFullscreen ? 'fullscreen' : ''}`}
    >
      <div className="gps-tracking-header">
        <h2>
          GPS Tracking {testMode && <span style={{fontSize: '14px', color: '#f59e0b'}}>(Test Mode)</span>}
          {!isParticipant && <span style={{fontSize: '14px', color: '#6b7280'}}> (View Only)</span>}
        </h2>
        <div className="tracking-controls-wrapper">
          {isParticipant && (
            <div className="tracking-controls">
              {!isActive ? (
                <>
                  <button onClick={handleStartTracking} className="btn-primary">
                    📍 Start GPS Tracking
                  </button>
                  <button onClick={handleTestMode} className="btn-secondary">
                    🧪 Test Mode (No GPS Required)
                  </button>
                </>
              ) : testMode ? (
                <button onClick={() => setTestMode(false)} className="btn-secondary">
                  ⏸ Stop Test Mode
                </button>
              ) : (
                <>
                  <button onClick={handleStopTracking} className="btn-secondary">
                    ⏸ Stop Tracking
                  </button>
                  <label className="follow-user-toggle">
                    <input
                      type="checkbox"
                      checked={followUser}
                      onChange={(e) => setFollowUser(e.target.checked)}
                    />
                    <span>Follow my location</span>
                  </label>
                </>
              )}
            </div>
          )}
          {/* Fullscreen button - show when map is visible */}
          {(isActive || participantLocations.size > 0) && (
            <button
              onClick={handleFullscreen}
              className="btn-icon"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? '⬜' : '⛶'}
            </button>
          )}
        </div>
      </div>

      {error && isParticipant && (
        <div className="tracking-error">
          <p>⚠️ {error}</p>
        </div>
      )}

      {/* Show map if user is tracking OR if there are participants to view */}
      {(isActive || participantLocations.size > 0) && (
        <div className="gps-tracking-panel">
          <div className="map-column">
            <RaceMap
              race={race}
              currentUserLocation={displayLocation}
              participantLocations={participantLocations}
              participantPaths={participantPaths}
              followUser={followUser && isActive}
              showCheckpoints={true}
              completedCheckpoints={currentUserMetrics?.checkpointsCompleted || []}
              mapHeight={isFullscreen ? '100vh' : '400px'}
            />
            <div className="map-info">
              <p>
                <strong>Participants:</strong> {participantLocations.size + (displayLocation ? 1 : 0)}
              </p>
              {displayLocation && (
                <p>
                  <strong>GPS Accuracy:</strong> {displayLocation.accuracy.toFixed(0)}m
                </p>
              )}
            </div>
          </div>

          {isParticipant && isActive && (
            <div className="metrics-column">
              <MetricsDashboard
                metrics={currentUserMetrics || null}
                race={race}
                units="imperial"
              />
            </div>
          )}
        </div>
      )}

      {/* Show prompt for participants who haven't started tracking yet */}
      {isParticipant && !isActive && participantLocations.size === 0 && (
        <div className="tracking-prompt">
          <p>Start GPS tracking to see live race updates and your position on the map.</p>
          <ul>
            <li>📍 See your location and other participants in real-time</li>
            <li>📊 Track distance, pace, and projected finish time</li>
            <li>🎯 Monitor checkpoint progress</li>
          </ul>
          <p className="tracking-note">
            <em>Note: GPS tracking requires location permission. Can't enable location? Use Test Mode to see a demo!</em>
          </p>
        </div>
      )}

      {/* Show message for non-participants */}
      {!isParticipant && participantLocations.size === 0 && (
        <div className="tracking-prompt">
          <p>You are viewing this race as a spectator. Join the race to enable GPS tracking for yourself.</p>
          <p>Once participants start tracking, you'll see their locations on the map here.</p>
        </div>
      )}
    </div>
  );
};
