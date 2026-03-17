// Team type definitions
export interface Team {
  id: string;
  name: string;
  ownerId: string;
  memberIds: string[];
  inviteCode: string; // 6-character code
  createdAt: Date;
  active: boolean;
}

export interface TeamMember {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  isOwner: boolean;
}
