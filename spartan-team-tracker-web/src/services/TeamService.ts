// Team service using Firebase Web SDK
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Team, TeamMember } from '../types';

class TeamService {
  /**
   * Generate a random 6-character invite code
   */
  private generateInviteCode(): string {
    const characters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return code;
  }

  /**
   * Check if invite code is unique
   */
  private async isInviteCodeUnique(code: string): Promise<boolean> {
    const q = query(collection(db, 'teams'), where('inviteCode', '==', code));
    const querySnapshot = await getDocs(q);
    return querySnapshot.empty;
  }

  /**
   * Generate a unique invite code
   */
  private async generateUniqueInviteCode(): Promise<string> {
    let code = this.generateInviteCode();
    let isUnique = await this.isInviteCodeUnique(code);

    // Keep generating until we get a unique code
    while (!isUnique) {
      code = this.generateInviteCode();
      isUnique = await this.isInviteCodeUnique(code);
    }

    return code;
  }

  /**
   * Create a new team
   * @param name Team name
   * @param ownerId User ID of the team owner
   */
  async createTeam(name: string, ownerId: string): Promise<Team> {
    try {
      const inviteCode = await this.generateUniqueInviteCode();
      const teamId = doc(collection(db, 'teams')).id;

      const teamData = {
        id: teamId,
        name,
        ownerId,
        memberIds: [ownerId], // Owner is automatically a member
        inviteCode,
        createdAt: serverTimestamp(),
        active: true,
      };

      await setDoc(doc(db, 'teams', teamId), teamData);

      return {
        ...teamData,
        createdAt: new Date(),
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to create team');
    }
  }

  /**
   * Join a team using invite code
   * @param inviteCode 6-character invite code
   * @param userId User ID joining the team
   */
  async joinTeam(inviteCode: string, userId: string): Promise<Team> {
    try {
      // Find team by invite code
      const q = query(
        collection(db, 'teams'),
        where('inviteCode', '==', inviteCode.toUpperCase())
      );
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        throw new Error('Invalid invite code');
      }

      const teamDoc = querySnapshot.docs[0];
      const teamData = teamDoc.data() as Team;

      // Check if user is already a member
      if (teamData.memberIds.includes(userId)) {
        throw new Error('You are already a member of this team');
      }

      // Add user to team
      await updateDoc(doc(db, 'teams', teamDoc.id), {
        memberIds: arrayUnion(userId),
      });

      return {
        ...teamData,
        memberIds: [...teamData.memberIds, userId],
        createdAt: teamData.createdAt || new Date(),
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to join team');
    }
  }

  /**
   * Get team by ID
   * @param teamId Team ID
   */
  async getTeam(teamId: string): Promise<Team | null> {
    try {
      const teamDoc = await getDoc(doc(db, 'teams', teamId));

      if (!teamDoc.exists()) {
        return null;
      }

      const data = teamDoc.data();
      return {
        id: teamDoc.id,
        name: data.name,
        ownerId: data.ownerId,
        memberIds: data.memberIds || [],
        inviteCode: data.inviteCode,
        createdAt: data.createdAt?.toDate() || new Date(),
        active: data.active !== undefined ? data.active : true,
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to get team');
    }
  }

  /**
   * Get all teams for a user
   * @param userId User ID
   */
  async getUserTeams(userId: string): Promise<Team[]> {
    try {
      const q = query(
        collection(db, 'teams'),
        where('memberIds', 'array-contains', userId)
      );
      const querySnapshot = await getDocs(q);

      const teams: Team[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        teams.push({
          id: doc.id,
          name: data.name,
          ownerId: data.ownerId,
          memberIds: data.memberIds || [],
          inviteCode: data.inviteCode,
          createdAt: data.createdAt?.toDate() || new Date(),
          active: data.active !== undefined ? data.active : true,
        });
      });

      return teams;
    } catch (error: any) {
      throw new Error(error.message || 'Failed to get user teams');
    }
  }

  /**
   * Get team members with their details
   * @param team Team object
   */
  async getTeamMembers(team: Team): Promise<TeamMember[]> {
    try {
      const members: TeamMember[] = [];

      for (const memberId of team.memberIds) {
        const userDoc = await getDoc(doc(db, 'users', memberId));

        if (userDoc.exists()) {
          const userData = userDoc.data();
          members.push({
            uid: memberId,
            displayName: userData.displayName || 'Unknown',
            email: userData.email || '',
            photoURL: userData.photoURL,
            isOwner: memberId === team.ownerId,
          });
        }
      }

      return members;
    } catch (error: any) {
      throw new Error(error.message || 'Failed to get team members');
    }
  }

  /**
   * Leave a team
   * @param teamId Team ID
   * @param userId User ID leaving the team
   */
  async leaveTeam(teamId: string, userId: string): Promise<void> {
    try {
      const team = await this.getTeam(teamId);

      if (!team) {
        throw new Error('Team not found');
      }

      if (team.ownerId === userId) {
        throw new Error('Team owner cannot leave. Transfer ownership or delete the team.');
      }

      await updateDoc(doc(db, 'teams', teamId), {
        memberIds: arrayRemove(userId),
      });
    } catch (error: any) {
      throw new Error(error.message || 'Failed to leave team');
    }
  }

  /**
   * Update team name
   * @param teamId Team ID
   * @param newName New team name
   * @param userId User ID (must be owner)
   */
  async updateTeamName(teamId: string, newName: string, userId: string): Promise<void> {
    try {
      const team = await this.getTeam(teamId);

      if (!team) {
        throw new Error('Team not found');
      }

      if (team.ownerId !== userId) {
        throw new Error('Only the team owner can update the team name');
      }

      await updateDoc(doc(db, 'teams', teamId), {
        name: newName,
      });
    } catch (error: any) {
      throw new Error(error.message || 'Failed to update team name');
    }
  }
}

export const teamService = new TeamService();
