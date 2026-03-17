// Authentication service using Firebase Web SDK
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { User, UserPreferences, UserStats } from '../types';
import { useAuthStore } from '../stores/authStore';

class AuthService {
  private unsubscribe: (() => void) | null = null;

  /**
   * Initialize auth listener
   * Listens for authentication state changes
   */
  initialize() {
    this.unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // User is signed in
        const user = await this.loadUserProfile(firebaseUser);
        useAuthStore.getState().setUser(user);
      } else {
        // User is signed out
        useAuthStore.getState().setUser(null);
      }
    });
  }

  /**
   * Clean up auth listener
   */
  cleanup() {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  }

  /**
   * Sign up with email and password
   * @param email User email
   * @param password User password
   * @param displayName User display name
   */
  async signUp(email: string, password: string, displayName: string): Promise<User> {
    try {
      useAuthStore.getState().setLoading(true);

      // Create Firebase auth account
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);

      // Update profile with display name
      await updateProfile(userCredential.user, { displayName });

      // Create user profile in Firestore
      const user = await this.createUserProfile(userCredential.user, displayName);

      useAuthStore.getState().setUser(user);
      return user;
    } catch (error: any) {
      const errorMessage = this.getErrorMessage(error);
      useAuthStore.getState().setError(errorMessage);
      throw new Error(errorMessage);
    }
  }

  /**
   * Sign in with email and password
   * @param email User email
   * @param password User password
   */
  async signIn(email: string, password: string): Promise<User> {
    try {
      useAuthStore.getState().setLoading(true);

      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = await this.loadUserProfile(userCredential.user);

      useAuthStore.getState().setUser(user);
      return user;
    } catch (error: any) {
      const errorMessage = this.getErrorMessage(error);
      useAuthStore.getState().setError(errorMessage);
      throw new Error(errorMessage);
    }
  }

  /**
   * Sign out current user
   */
  async signOut(): Promise<void> {
    try {
      await firebaseSignOut(auth);
      useAuthStore.getState().logout();
    } catch (error: any) {
      const errorMessage = this.getErrorMessage(error);
      useAuthStore.getState().setError(errorMessage);
      throw new Error(errorMessage);
    }
  }

  /**
   * Send password reset email
   * @param email User email
   */
  async resetPassword(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error: any) {
      const errorMessage = this.getErrorMessage(error);
      throw new Error(errorMessage);
    }
  }

  /**
   * Get current Firebase user
   */
  getCurrentUser(): FirebaseUser | null {
    return auth.currentUser;
  }

  /**
   * Create user profile in Firestore
   */
  private async createUserProfile(
    firebaseUser: FirebaseUser,
    displayName: string
  ): Promise<User> {
    const defaultPreferences: UserPreferences = {
      units: 'imperial',
      notifications: true,
      shareLocation: true,
    };

    const defaultStats: UserStats = {
      totalRaces: 0,
      totalDistance: 0,
      bestPace: 0,
    };

    const userDoc: any = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName,
      createdAt: serverTimestamp(),
      preferences: defaultPreferences,
      stats: defaultStats,
    };

    // Only include photoURL if it exists (Firestore doesn't accept undefined)
    if (firebaseUser.photoURL) {
      userDoc.photoURL = firebaseUser.photoURL;
    }

    await setDoc(doc(db, 'users', firebaseUser.uid), userDoc);

    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName,
      photoURL: firebaseUser.photoURL,
      createdAt: new Date(),
      preferences: defaultPreferences,
      stats: defaultStats,
    };
  }

  /**
   * Load user profile from Firestore
   */
  private async loadUserProfile(firebaseUser: FirebaseUser): Promise<User> {
    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));

    if (userDoc.exists()) {
      const data = userDoc.data();
      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || data.displayName || 'User',
        photoURL: firebaseUser.photoURL || data.photoURL,
        createdAt: data.createdAt?.toDate() || new Date(),
        preferences: data.preferences,
        stats: data.stats,
      };
    } else {
      // Profile doesn't exist, create it
      return this.createUserProfile(
        firebaseUser,
        firebaseUser.displayName || 'User'
      );
    }
  }

  /**
   * Convert Firebase error to user-friendly message
   */
  private getErrorMessage(error: any): string {
    if (error.code === 'auth/email-already-in-use') {
      return 'This email is already registered';
    } else if (error.code === 'auth/invalid-email') {
      return 'Invalid email address';
    } else if (error.code === 'auth/weak-password') {
      return 'Password should be at least 6 characters';
    } else if (error.code === 'auth/user-not-found') {
      return 'No account found with this email';
    } else if (error.code === 'auth/wrong-password') {
      return 'Incorrect password';
    } else if (error.code === 'auth/invalid-credential') {
      return 'Invalid email or password';
    } else if (error.code === 'auth/network-request-failed') {
      return 'Network error. Please check your connection';
    } else {
      return error.message || 'An error occurred';
    }
  }
}

export const authService = new AuthService();
