// Metrics dashboard component for live race statistics
import React from 'react';
import { Race, RaceMetrics } from '../types';
import { formatDistance, formatPace, formatDuration, formatTime } from '../utils/formatters';

interface MetricsDashboardProps {
  metrics: RaceMetrics | null;
  race: Race;
  units?: 'imperial' | 'metric';
}

export const MetricsDashboard: React.FC<MetricsDashboardProps> = ({
  metrics,
  race,
  units = 'imperial',
}) => {
  if (!metrics) {
    return (
      <div className="metrics-dashboard">
        <div className="metric-card">
          <p className="metric-placeholder">Start moving to see live metrics</p>
        </div>
      </div>
    );
  }

  // Calculate checkpoint progress
  const checkpointProgress =
    race.checkpoints.length > 0
      ? (metrics.checkpointsCompleted.length / race.checkpoints.length) * 100
      : 0;

  // Determine pace quality for color coding
  const getPaceQuality = (pace: number): string => {
    if (pace === 0 || !isFinite(pace)) return 'neutral';
    if (pace < 8) return 'excellent'; // < 8 min/mile
    if (pace < 10) return 'good'; // 8-10 min/mile
    if (pace < 12) return 'moderate'; // 10-12 min/mile
    return 'slow'; // > 12 min/mile
  };

  const currentPaceQuality = getPaceQuality(metrics.currentPace);

  return (
    <div className="metrics-dashboard">
      {/* Distance */}
      <div className="metric-card">
        <div className="metric-label">Distance</div>
        <div className="metric-value metric-large">
          {formatDistance(metrics.totalDistance, units)}
        </div>
      </div>

      {/* Current Pace */}
      <div className={`metric-card metric-pace-${currentPaceQuality}`}>
        <div className="metric-label">Current Pace</div>
        <div className="metric-value metric-large">
          {formatPace(metrics.currentPace, units)}
        </div>
      </div>

      {/* Average Pace */}
      <div className="metric-card">
        <div className="metric-label">Average Pace</div>
        <div className="metric-value metric-large">
          {formatPace(metrics.avgPace, units)}
        </div>
      </div>

      {/* Projected Finish Time */}
      <div className="metric-card">
        <div className="metric-label">Projected Finish</div>
        <div className="metric-value">
          {formatTime(metrics.projectedFinishTime)}
        </div>
      </div>

      {/* Time Remaining */}
      <div className="metric-card">
        <div className="metric-label">Time Remaining</div>
        <div className="metric-value">
          {formatDuration(metrics.estimatedTimeRemaining)}
        </div>
      </div>

      {/* Checkpoint Progress */}
      {race.checkpoints.length > 0 && (
        <div className="metric-card metric-full-width">
          <div className="metric-label">Checkpoint Progress</div>
          <div className="checkpoint-progress">
            <div className="checkpoint-progress-bar">
              <div
                className="checkpoint-progress-fill"
                style={{ width: `${checkpointProgress}%` }}
              />
            </div>
            <div className="checkpoint-progress-text">
              {metrics.checkpointsCompleted.length} of {race.checkpoints.length} completed
            </div>
          </div>
          <div className="checkpoints-list">
            {race.checkpoints.map((checkpoint) => {
              const isCompleted = metrics.checkpointsCompleted.includes(checkpoint.id);
              return (
                <div
                  key={checkpoint.id}
                  className={`checkpoint-item ${isCompleted ? 'completed' : 'pending'}`}
                >
                  <span className="checkpoint-icon">
                    {isCompleted ? '✅' : '⏳'}
                  </span>
                  <span className="checkpoint-name">{checkpoint.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Battery Level */}
      {metrics.timestamp && (
        <div className="metric-card metric-small">
          <div className="metric-label">Last Update</div>
          <div className="metric-value-small">
            {metrics.timestamp.toLocaleTimeString()}
          </div>
        </div>
      )}
    </div>
  );
};
