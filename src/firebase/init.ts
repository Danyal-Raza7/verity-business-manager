'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore, Firestore } from 'firebase/firestore'

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase() {
  if (!getApps().length) {
    // Initialize with the provided config object
    const firebaseApp = initializeApp(firebaseConfig);
    return getSdks(firebaseApp);
  }

  // If already initialized, return the SDKs with the already initialized App
  return getSdks(getApp());
}

export function getSdks(firebaseApp: FirebaseApp) {
  const dbId = (firebaseConfig as any).firestoreDatabaseId;
  console.log('Attempting Firestore Database ID:', dbId || '(default)');
  
  let firestore: Firestore;
  try {
    firestore = dbId && dbId !== '(default)' 
      ? initializeFirestore(firebaseApp, { experimentalForceLongPolling: true }, dbId) 
      : initializeFirestore(firebaseApp, { experimentalForceLongPolling: true });
  } catch (e) {
    console.warn('Failed to initialize named database, falling back to (default):', e);
    firestore = initializeFirestore(firebaseApp, { experimentalForceLongPolling: true });
  }

  return {
    firebaseApp,
    auth: getAuth(firebaseApp),
    firestore
  };
}
