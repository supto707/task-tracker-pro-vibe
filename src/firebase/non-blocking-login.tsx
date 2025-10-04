'use client';
import {
  Auth, // Import Auth type for type hinting
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  // Assume getAuth and app are initialized elsewhere
} from 'firebase/auth';
import { Firestore, doc } from 'firebase/firestore';
import { errorEmitter } from './error-emitter';
import { FirestorePermissionError } from './errors';
import { setDocumentNonBlocking } from './non-blocking-updates';


/** Initiate anonymous sign-in (non-blocking). */
export function initiateAnonymousSignIn(authInstance: Auth): void {
  // CRITICAL: Call signInAnonymously directly. Do NOT use 'await signInAnonymously(...)'.
  signInAnonymously(authInstance).catch(error => {
    errorEmitter.emit(
      'permission-error',
      // This is a generic error, but we can use the same system
      // to surface it to the developer.
      new FirestorePermissionError({
        path: 'auth',
        operation: 'create', // Anonymous sign-in is like creating a temporary user
        requestResourceData: { action: 'signInAnonymously' },
      })
    )
  });
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}

/** Initiate email/password sign-up (non-blocking). */
export function initiateEmailSignUp(authInstance: Auth, firestore: Firestore, email: string, password: string, name: string): void {
  // CRITICAL: Call createUserWithEmailAndPassword directly. Do NOT use 'await createUserWithEmailAndPassword(...)'.
  createUserWithEmailAndPassword(authInstance, email, password)
  .then(userCredential => {
    const user = userCredential.user;
    // Update the user's profile with their name
    updateProfile(user, { displayName: name });
    
    // Also, save user info to Firestore
    const userDocRef = doc(firestore, 'users', user.uid);
    setDocumentNonBlocking(userDocRef, {
        name: name,
        email: user.email
    }, { merge: true });
  })
  .catch(error => {
    errorEmitter.emit(
      'permission-error',
      new FirestorePermissionError({
        path: 'auth',
        operation: 'create',
        requestResourceData: { email },
      })
    )
  });
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}

/** Initiate email/password sign-in (non-blocking). */
export function initiateEmailSignIn(authInstance: Auth, email: string, password: string): void {
  // CRITICAL: Call signInWithEmailAndPassword directly. Do NOT use 'await signInWithEmailAndPassword(...)'.
  signInWithEmailAndPassword(authInstance, email, password)
  .catch(error => {
    errorEmitter.emit(
      'permission-error',
      new FirestorePermissionError({
        path: 'auth',
        operation: 'get',
        requestResourceData: { email },
      })
    )
  });
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}

export function initiateSignOut(authInstance: Auth): void {
  signOut(authInstance).catch(error => {
    // Even sign-out can fail, though it's rare.
    console.error("Sign out failed", error);
  });
}
