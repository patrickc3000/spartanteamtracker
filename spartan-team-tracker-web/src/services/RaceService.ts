// Race service using Firebase Web SDK
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Race, RaceType, RaceStatus, RaceParticipant } from '../types';

class RaceService {
  /**
   * Create a new race
   * @param teamId Team ID
   * @param name Race name
   * @param raceType Type of race (sprint, super, beast, ultra)
   * @param startTime Race start time
   * @param distance Expected distance in meters
   * @param checkpoints Optional array of checkpoints
   */
  async createRace(
    teamId: string,
    name: string,
    raceType: RaceType,
    startTime: Date,
    distance: number,
    checkpoints: any[] = []
  ): Promise<Race> {
    try {
      const raceId = doc(collection(db, 'races')).id;

      const raceData: any = {
        id: raceId,
        teamId,
        name,
        raceType,
        startTime: startTime,
        status: 'planned' as RaceStatus,
        distance,
        checkpoints: checkpoints,
        participants: [],
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'races', raceId), raceData);

      return {
        ...raceData,
        startTime: startTime,
        createdAt: new Date(),
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to create race');
    }
  }

  /**
   * Get race by ID
   * @param raceId Race ID
   */
  async getRace(raceId: string): Promise<Race | null> {
    try {
      const raceDoc = await getDoc(doc(db, 'races', raceId));

      if (!raceDoc.exists()) {
        return null;
      }

      const data = raceDoc.data();
      return {
        id: raceDoc.id,
        teamId: data.teamId,
        name: data.name,
        raceType: data.raceType,
        startTime: data.startTime?.toDate() || new Date(),
        endTime: data.endTime?.toDate(),
        status: data.status,
        distance: data.distance,
        checkpoints: data.checkpoints || [],
        participants: data.participants || [],
        courseMap: data.courseMap,
        createdAt: data.createdAt?.toDate() || new Date(),
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to get race');
    }
  }

  /**
   * Get all races for a team
   * @param teamId Team ID
   */
  async getTeamRaces(teamId: string): Promise<Race[]> {
    try {
      const q = query(
        collection(db, 'races'),
        where('teamId', '==', teamId),
        orderBy('startTime', 'desc')
      );
      const querySnapshot = await getDocs(q);

      const races: Race[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        races.push({
          id: doc.id,
          teamId: data.teamId,
          name: data.name,
          raceType: data.raceType,
          startTime: data.startTime?.toDate() || new Date(),
          endTime: data.endTime?.toDate(),
          status: data.status,
          distance: data.distance,
          checkpoints: data.checkpoints || [],
          participants: data.participants || [],
          courseMap: data.courseMap,
          createdAt: data.createdAt?.toDate() || new Date(),
        });
      });

      return races;
    } catch (error: any) {
      throw new Error(error.message || 'Failed to get team races');
    }
  }

  /**
   * Start a race (change status to active)
   * @param raceId Race ID
   */
  async startRace(raceId: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'races', raceId), {
        status: 'active' as RaceStatus,
        startTime: serverTimestamp(),
      });
    } catch (error: any) {
      throw new Error(error.message || 'Failed to start race');
    }
  }

  /**
   * Complete a race (change status to completed)
   * @param raceId Race ID
   */
  async completeRace(raceId: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'races', raceId), {
        status: 'completed' as RaceStatus,
        endTime: serverTimestamp(),
      });
    } catch (error: any) {
      throw new Error(error.message || 'Failed to complete race');
    }
  }

  /**
   * Delete a race
   * @param raceId Race ID
   */
  async deleteRace(raceId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'races', raceId));
    } catch (error: any) {
      throw new Error(error.message || 'Failed to delete race');
    }
  }

  /**
   * Update course map for a race
   * @param raceId Race ID
   * @param courseMap Course map data
   */
  async updateCourseMap(raceId: string, courseMap: any): Promise<void> {
    try {
      await updateDoc(doc(db, 'races', raceId), {
        courseMap,
      });
    } catch (error: any) {
      throw new Error(error.message || 'Failed to update course map');
    }
  }

  /**
   * Add participant to race
   * @param raceId Race ID
   * @param userId User ID
   * @param displayName User display name
   */
  async addParticipant(
    raceId: string,
    userId: string,
    displayName: string
  ): Promise<void> {
    try {
      const race = await this.getRace(raceId);
      if (!race) {
        throw new Error('Race not found');
      }

      // Check if user is already a participant
      const existingParticipant = race.participants.find((p) => p.userId === userId);
      if (existingParticipant) {
        throw new Error('User is already a participant');
      }

      const newParticipant: RaceParticipant = {
        userId,
        displayName,
        status: 'ready',
      };

      await updateDoc(doc(db, 'races', raceId), {
        participants: [...race.participants, newParticipant],
      });
    } catch (error: any) {
      throw new Error(error.message || 'Failed to add participant');
    }
  }

  /**
   * Remove participant from race
   * @param raceId Race ID
   * @param userId User ID
   */
  async removeParticipant(raceId: string, userId: string): Promise<void> {
    try {
      const race = await this.getRace(raceId);
      if (!race) {
        throw new Error('Race not found');
      }

      const updatedParticipants = race.participants.filter(
        (p) => p.userId !== userId
      );

      await updateDoc(doc(db, 'races', raceId), {
        participants: updatedParticipants,
      });
    } catch (error: any) {
      throw new Error(error.message || 'Failed to remove participant');
    }
  }

  /**
   * Update race details
   * @param raceId Race ID
   * @param updates Partial race data to update
   */
  async updateRace(raceId: string, updates: Partial<Race>): Promise<void> {
    try {
      const updateData: any = {};

      if (updates.name) updateData.name = updates.name;
      if (updates.raceType) updateData.raceType = updates.raceType;
      if (updates.startTime) updateData.startTime = updates.startTime;
      if (updates.distance) updateData.distance = updates.distance;
      if (updates.status) updateData.status = updates.status;

      await updateDoc(doc(db, 'races', raceId), updateData);
    } catch (error: any) {
      throw new Error(error.message || 'Failed to update race');
    }
  }

  /**
   * Get race type display name
   * @param raceType Race type
   */
  getRaceTypeDisplay(raceType: RaceType): string {
    const types: Record<RaceType, string> = {
      sprint: 'Sprint (5K)',
      super: 'Super (10K)',
      beast: 'Beast (21K)',
      ultra: 'Ultra (50K)',
    };
    return types[raceType] || raceType;
  }

  /**
   * Get default distance for race type
   * @param raceType Race type
   */
  getDefaultDistance(raceType: RaceType): number {
    const distances: Record<RaceType, number> = {
      sprint: 5000, // 5K in meters
      super: 10000, // 10K
      beast: 21000, // 21K
      ultra: 50000, // 50K
    };
    return distances[raceType] || 5000;
  }
}

export const raceService = new RaceService();
