// Race type definitions
export type RaceType = 'sprint' | 'super' | 'beast' | 'ultra';
export type RaceStatus = 'planned' | 'active' | 'completed';
export type ParticipantStatus = 'ready' | 'racing' | 'finished' | 'dnf';
export type CheckpointType = 'start' | 'mile' | 'obstacle' | 'transition' | 'finish';

export interface Race {
  id: string;
  teamId: string;
  name: string;
  raceType: RaceType;
  startTime: Date;
  endTime?: Date;
  status: RaceStatus;
  distance: number; // Expected distance in meters
  checkpoints: Checkpoint[];
  participants: RaceParticipant[];
  courseMap?: CourseMap;
  createdAt: Date;
}

export interface Checkpoint {
  id: string;
  name: string;
  type: CheckpointType;
  location: GeoLocation;
  radius: number; // Geofence radius in meters
  order: number;
}

export interface RaceParticipant {
  userId: string;
  displayName: string;
  status: ParticipantStatus;
  startTime?: Date;
  finishTime?: Date;
}

export interface CourseMap {
  imageUrl: string; // Firebase Storage URL
  georeferencing: {
    bounds: {
      northeast: GeoLocation;
      southwest: GeoLocation;
    };
    rotation?: number; // Degrees
    controlPoints: ControlPoint[];
  };
}

export interface ControlPoint {
  imageX: number; // Pixel X coordinate on image
  imageY: number; // Pixel Y coordinate on image
  gps: GeoLocation;
}

export interface GeoLocation {
  lat: number;
  lng: number;
}
