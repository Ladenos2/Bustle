import { useState, useEffect } from 'react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut, User, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { UserProfile } from '../types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // Sync profile
        const userDoc = doc(db, 'users', u.uid);
        try {
          const snap = await getDoc(userDoc);
          if (snap.exists()) {
            setProfile({ id: u.uid, ...snap.data() } as UserProfile);
          } else {
            // Create initial profile
            const newProfile: Omit<UserProfile, 'id'> = {
              name: u.displayName || 'Campus User',
              email: u.email || '',
              walletBalance: 20.0, // Starting bonus
              ecoPoints: 0,
              studentId: '',
              avatarUrl: u.photoURL || '',
            };
            await setDoc(userDoc, newProfile);
            setProfile({ id: u.uid, ...newProfile });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${u.uid}`);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
  }, []);

  // Listen for real-time profile changes (wallet updates)
  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        setProfile({ id: user.uid, ...snap.data() } as UserProfile);
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    });
  }, [user]);

  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const login = async (email?: string, password?: string) => {
    if (isAuthenticating) return;
    
    setIsAuthenticating(true);
    try {
      if (email && password) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      }
    } catch (err: any) {
      if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
        throw err;
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  const register = async (email: string, pass: string, name: string, studentId: string) => {
    if (isAuthenticating) return;
    setIsAuthenticating(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(cred.user, { displayName: name });
      
      const userDoc = doc(db, 'users', cred.user.uid);
      const newProfile: Omit<UserProfile, 'id'> = {
        name,
        email,
        walletBalance: 20.0,
        ecoPoints: 0,
        studentId,
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`,
      };
      await setDoc(userDoc, newProfile);
      setProfile({ id: cred.user.uid, ...newProfile });
    } catch (err) {
      throw err;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const logout = () => signOut(auth);
  const isAdmin = user?.email === 'hishambinosman@gmail.com' || profile?.role === 'admin';
  const role = profile?.role || 'student';

  return { user, profile, loading, login, register, logout, isAuthenticating, isAdmin, role };
}
