// Race map component using Leaflet
import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, Circle, Polyline, ImageOverlay, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Race, LocationUpdate, UserLocation, GeoLocation } from '../types';
import { calculateCenter } from '../utils/geoUtils';
import { MAP_DEFAULT_ZOOM } from '../utils/constants';

// Fix Leaflet default icon issue with Webpack/Vite
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
});

interface RaceMapProps {
  race: Race;
  currentUserLocation: LocationUpdate | null;
  participantLocations: Map<string, UserLocation>;
  participantPaths?: Map<string, GeoLocation[]>;
  followUser?: boolean;
  showCheckpoints?: boolean;
  completedCheckpoints?: string[];
  mapHeight?: string;
}

// Component to auto-center map on user location
const MapUpdater: React.FC<{
  center: [number, number];
  followUser: boolean;
}> = ({ center, followUser }) => {
  const map = useMap();

  useEffect(() => {
    if (followUser) {
      map.setView(center, map.getZoom());
    }
  }, [center, followUser, map]);

  return null;
};

export const RaceMap: React.FC<RaceMapProps> = ({
  race,
  currentUserLocation,
  participantLocations,
  participantPaths = new Map(),
  followUser = true,
  showCheckpoints = true,
  completedCheckpoints = [],
  mapHeight = '400px',
}) => {
  // Use state to force a unique key on each mount to prevent double-initialization
  const [mapKey, setMapKey] = useState(() => `${race.id}-${Date.now()}`);

  useEffect(() => {
    // Reset map key on unmount to ensure clean initialization next time
    return () => {
      setMapKey(`${race.id}-${Date.now()}`);
    };
  }, [race.id]);

  // Calculate map center from all available locations
  const allLocations = [
    currentUserLocation?.location,
    ...Array.from(participantLocations.values()).map((p) => p.location),
    ...(showCheckpoints ? race.checkpoints.map((cp) => cp.location) : []),
  ].filter(Boolean);

  const center =
    allLocations.length > 0
      ? calculateCenter(allLocations)
      : { lat: 0, lng: 0 };

  // Custom icons
  const currentUserIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });

  const participantIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });

  const checkpointIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });

  const completedCheckpointIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });

  return (
    <div className="race-map-container">
      <MapContainer
        key={mapKey}
        center={[center.lat, center.lng]}
        zoom={MAP_DEFAULT_ZOOM}
        maxZoom={19}
        style={{ height: mapHeight, width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        {/* Course map overlay */}
        {race.courseMap && (
          <ImageOverlay
            url={race.courseMap.imageUrl}
            bounds={[
              [race.courseMap.georeferencing.bounds.southwest.lat, race.courseMap.georeferencing.bounds.southwest.lng],
              [race.courseMap.georeferencing.bounds.northeast.lat, race.courseMap.georeferencing.bounds.northeast.lng],
            ]}
            opacity={0.6}
          />
        )}

        <MapUpdater
          center={
            currentUserLocation
              ? [currentUserLocation.location.lat, currentUserLocation.location.lng]
              : [center.lat, center.lng]
          }
          followUser={followUser && currentUserLocation !== null}
        />

        {/* Breadcrumb trails (participant paths) */}
        {Array.from(participantPaths.entries()).map(([userId, path]) => {
          if (path.length < 2) return null; // Need at least 2 points for a line

          const positions: [number, number][] = path.map((loc) => [loc.lat, loc.lng]);
          const isCurrentUser = currentUserLocation?.userId === userId;

          return (
            <Polyline
              key={`path-${userId}`}
              positions={positions}
              pathOptions={{
                color: isCurrentUser ? '#3b82f6' : '#ef4444',
                weight: 3,
                opacity: 0.7,
              }}
            />
          );
        })}

        {/* Current user marker */}
        {currentUserLocation && (
          <Marker
            position={[
              currentUserLocation.location.lat,
              currentUserLocation.location.lng,
            ]}
            icon={currentUserIcon}
          >
            <Tooltip direction="top" offset={[0, -40]}>
              <strong>You</strong>
            </Tooltip>
            <Popup>
              <strong>You</strong>
              <br />
              Accuracy: {currentUserLocation.accuracy.toFixed(0)}m
              {currentUserLocation.speed && (
                <>
                  <br />
                  Speed: {(currentUserLocation.speed * 2.237).toFixed(1)} mph
                </>
              )}
            </Popup>
          </Marker>
        )}

        {/* Participant markers (excluding current user to avoid duplicates) */}
        {Array.from(participantLocations.entries())
          .filter(([userId]) => userId !== currentUserLocation?.userId)
          .map(([userId, participant]) => (
            <Marker
              key={userId}
              position={[participant.location.lat, participant.location.lng]}
              icon={participantIcon}
            >
              <Tooltip direction="top" offset={[0, -40]}>
                <strong>{participant.displayName}</strong>
              </Tooltip>
              <Popup>
                <strong>{participant.displayName}</strong>
                <br />
                Last update: {participant.lastUpdate.toLocaleTimeString()}
                <br />
                Accuracy: {participant.accuracy.toFixed(0)}m
                {participant.speed && (
                  <>
                    <br />
                    Speed: {(participant.speed * 2.237).toFixed(1)} mph
                  </>
                )}
              </Popup>
            </Marker>
          ))}

        {/* Checkpoint circles and markers */}
        {showCheckpoints &&
          race.checkpoints.map((checkpoint) => {
            const isCompleted = completedCheckpoints.includes(checkpoint.id);
            return (
              <React.Fragment key={checkpoint.id}>
                <Circle
                  center={[checkpoint.location.lat, checkpoint.location.lng]}
                  radius={checkpoint.radius}
                  pathOptions={{
                    color: isCompleted ? '#f59e0b' : 'green',
                    fillColor: isCompleted ? '#f59e0b' : 'green',
                    fillOpacity: 0.2,
                  }}
                />
                <Marker
                  position={[checkpoint.location.lat, checkpoint.location.lng]}
                  icon={isCompleted ? completedCheckpointIcon : checkpointIcon}
                >
                  <Tooltip permanent direction="top" offset={[0, -40]}>
                    {isCompleted ? '✅ ' : ''}{checkpoint.name}
                  </Tooltip>
                  <Popup>
                    <strong>{isCompleted ? '✅ ' : ''}{checkpoint.name}</strong>
                    <br />
                    Status: {isCompleted ? 'Completed' : 'Pending'}
                    <br />
                    Type: {checkpoint.type}
                    <br />
                    Radius: {checkpoint.radius}m
                  </Popup>
                </Marker>
              </React.Fragment>
            );
          })}
      </MapContainer>
    </div>
  );
};
