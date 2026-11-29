import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  auth,
  db,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from './firebase';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from './firebase';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { firebaseConfigured } from './config';
import { DEMO_CAR, seedServices } from './data';
import { signInWithGoogle } from './google';
import type { CarProfile, HistoryEntry, ServiceRecord } from './types';

const SERVICES_KEY = 'carcare:services:v1';
const HISTORY_KEY = 'carcare:history:v1';
const SEEDED_KEY = 'carcare:seeded:v1';
const CAR_KEY = 'carcare:car:v1';
const HISTORY_LIMIT = 30;

export interface AuthUser {
  uid: string;
  name: string | null;
  email: string | null;
  photo: string | null;
  /** 'google.com' or 'password' — how this account signs in. */
  provider: string | null;
}

export interface AppState {
  car: CarProfile;
  updateCar: (patch: Partial<CarProfile>) => void;
  services: ServiceRecord[];
  upcomingServices: ServiceRecord[];
  completedServices: ServiceRecord[];
  totalSpend: number;
  nextService: ServiceRecord | null;
  daysToNextService: number | null;
  showDemoData: boolean;
  setShowDemoData: (show: boolean) => void;
  history: HistoryEntry[];
  user: AuthUser | null;
  authReady: boolean;
  guest: boolean;
  signIn: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  setAvatarData: (dataUrl: string) => Promise<void>;
  sendPasswordReset: () => Promise<void>;
  resetPasswordForEmail: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  continueAsGuest: () => void;
  addService: (service: Omit<ServiceRecord, 'id' | 'createdAt' | 'isDemo'>) => void;
  markServiceDone: (id: string, cost: number | null) => void;
  deleteService: (id: string) => void;
  recordHistory: (entry: Omit<HistoryEntry, 'id' | 'at'>) => void;
  clearHistory: () => void;
  clearDemoData: () => void;
}

const AppContext = createContext<AppState | null>(null);

function loadJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

async function upsertProfile(u: User): Promise<void> {
  if (!firebaseConfigured) return;
  try {
    const ref = doc(db, 'users', u.uid);
    const snap = await getDoc(ref);
    const base = {
      displayName: u.displayName ?? '',
      email: u.email ?? '',
      photoURL: u.photoURL ?? '',
      lastLoginAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    } else {
      await setDoc(ref, base, { merge: true });
    }
  } catch {
    // Sync is best-effort; the app keeps working offline.
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [car, setCar] = useState<CarProfile>(DEMO_CAR);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showDemoData, setShowDemoDataState] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guest, setGuest] = useState(false);
  const servicesRef = useRef<ServiceRecord[]>([]);
  const historyRef = useRef<HistoryEntry[]>([]);
  const historyLoadedRef = useRef(false);
  const unsubsRef = useRef<(() => void)[]>([]);

  // Local data loads once at startup; first launch seeds demo services.
  useEffect(() => {
    void (async () => {
      const [sRaw, hRaw, seeded, carRaw] = await Promise.all([
        AsyncStorage.getItem(SERVICES_KEY),
        AsyncStorage.getItem(HISTORY_KEY),
        AsyncStorage.getItem(SEEDED_KEY),
        AsyncStorage.getItem(CAR_KEY),
      ]);
      const savedCar = loadJson<CarProfile>(carRaw);
      if (savedCar) setCar(savedCar);
      const s = loadJson<ServiceRecord[]>(sRaw);
      if (s && s.length > 0) {
        setServices(s);
        setHistory(loadJson<HistoryEntry[]>(hRaw) ?? []);
      } else if (!seeded) {
        setServices(seedServices());
        setHistory([]);
        await AsyncStorage.setItem(SEEDED_KEY, '1');
      }
      historyLoadedRef.current = true;
    })();
  }, []);

  // Local mirrors.
  useEffect(() => {
    servicesRef.current = services;
    AsyncStorage.setItem(SERVICES_KEY, JSON.stringify(services)).catch(() => undefined);
  }, [services]);
  useEffect(() => {
    historyRef.current = history;
    if (!historyLoadedRef.current) return;
    AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history)).catch(() => undefined);
  }, [history]);
  useEffect(() => {
    AsyncStorage.setItem(CAR_KEY, JSON.stringify(car)).catch(() => undefined);
  }, [car]);

  // Auth state: profile write, cloud subscriptions.
  // Readiness waits for Firebase to finish restoring any persisted
  // session from storage — the gate must not decide "signed out" (and
  // show Welcome) before the saved session has had its chance to load.
  useEffect(() => {
    let alive = true;
    void auth.authStateReady().then(() => {
      if (alive) setAuthReady(true);
    });
    const unsub = onAuthStateChanged(auth, (u) => {
      for (const fn of unsubsRef.current) fn();
      unsubsRef.current = [];
      if (!u) {
        setUser(null);
        return;
      }
      setUser({
        uid: u.uid,
        name: u.displayName,
        email: u.email,
        photo: u.photoURL,
        provider: u.providerData[0]?.providerId ?? null,
      });
      void upsertProfile(u);
      if (!firebaseConfigured) return;

      const subscribe = <T,>(
        colName: string,
        apply: (items: T[]) => void,
        local: () => T[],
        idOf: (item: T) => string,
      ) => {
        const col = collection(db, 'users', u.uid, colName);
        unsubsRef.current.push(
          onSnapshot(
            col,
            (snap) => {
              apply(snap.docs.map((d) => d.data() as T));
            },
            () => undefined,
          ),
        );
        // One-time merge: anything saved locally before sign-in joins the account.
        void (async () => {
          try {
            const cloud = await getDocs(col);
            const cloudIds = new Set(cloud.docs.map((d) => d.id));
            for (const item of local()) {
              const id = idOf(item);
              if (!cloudIds.has(id)) {
                await setDoc(
                  doc(db, 'users', u.uid, colName, id),
                  item as unknown as Record<string, unknown>,
                );
              }
            }
          } catch {
            // Best-effort merge only.
          }
        })();
      };
      subscribe<ServiceRecord>('services', setServices, () => servicesRef.current, (e) => e.id);
      subscribe<HistoryEntry>('history', setHistory, () => historyRef.current, (h) => h.id);

      // Profile doc: a custom avatar / edited name stored there overrides
      // the auth copy.
      void (async () => {
        try {
          const snap = await getDoc(doc(db, 'users', u.uid));
          if (snap.exists()) {
            const data = snap.data();
            setUser((prev) =>
              prev && prev.uid === u.uid
                ? {
                    ...prev,
                    name: (data.displayName as string) || prev.name,
                    photo: (data.photoData as string) || prev.photo,
                  }
                : prev,
            );
          }
        } catch {
          // Keep the auth profile.
        }
      })();
    });
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const visibleServices = useMemo(
    () => (showDemoData ? services : services.filter((s) => !s.isDemo)),
    [services, showDemoData],
  );

  const upcomingServices = useMemo(
    () =>
      visibleServices
        .filter((s) => s.status === 'upcoming')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [visibleServices],
  );

  const completedServices = useMemo(
    () =>
      visibleServices
        .filter((s) => s.status === 'done')
        .sort((a, b) => b.dueDate.localeCompare(a.dueDate)),
    [visibleServices],
  );

  const totalSpend = useMemo(
    () => completedServices.reduce((sum, s) => sum + (s.cost ?? 0), 0),
    [completedServices],
  );

  const nextService = upcomingServices[0] ?? null;

  const daysToNextService = useMemo(() => {
    if (!nextService) return null;
    const due = new Date(`${nextService.dueDate}T12:00:00`).getTime();
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    return Math.max(0, Math.round((due - today.getTime()) / (24 * 60 * 60 * 1000)));
  }, [nextService]);

  const signIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = name.trim();
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
        setUser({
          uid: cred.user.uid,
          name: cleanName,
          email: cred.user.email,
          photo: null,
          provider: 'password',
        });
        void upsertProfile({ ...cred.user, displayName: cleanName } as User);
      }
    },
    [],
  );

  const updateDisplayName = useCallback(async (name: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    const clean = name.trim();
    await updateProfile(currentUser, { displayName: clean });
    if (firebaseConfigured) {
      await setDoc(doc(db, 'users', currentUser.uid), { displayName: clean }, { merge: true });
    }
    setUser((prev) => (prev ? { ...prev, name: clean } : prev));
  }, []);

  const setAvatarData = useCallback(async (dataUrl: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    if (firebaseConfigured) {
      await setDoc(doc(db, 'users', currentUser.uid), { photoData: dataUrl }, { merge: true });
    }
    setUser((prev) => (prev ? { ...prev, photo: dataUrl } : prev));
  }, []);

  const sendPasswordReset = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser?.email) return;
    await sendPasswordResetEmail(auth, currentUser.email);
  }, []);

  const resetPasswordForEmail = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    // Back to the welcome screen — the gate routes there as soon as the
    // user is signed out and not a guest.
    setGuest(false);
  }, []);

  const continueAsGuest = useCallback(() => {
    // Deliberately NOT persisted: guest lasts for this visit only, so the
    // next open asks for sign-in again. A signed-in user, by contrast,
    // stays signed in (Firebase Auth persistence).
    setGuest(true);
  }, []);

  const syncDoc = useCallback(
    (colName: string, id: string, data: unknown) => {
      if (!user || !firebaseConfigured) return;
      void setDoc(doc(db, 'users', user.uid, colName, id), data).catch(() => undefined);
    },
    [user],
  );

  const updateCar = useCallback((patch: Partial<CarProfile>) => {
    setCar((prev) => ({ ...prev, ...patch }));
  }, []);

  const recordHistory = useCallback(
    (entry: Omit<HistoryEntry, 'id' | 'at'>) => {
      const full: HistoryEntry = { ...entry, id: uid('h'), at: Date.now() };
      setHistory((prev) => [full, ...prev].slice(0, HISTORY_LIMIT));
      syncDoc('history', full.id, full);
    },
    [syncDoc],
  );

  const addService = useCallback(
    (service: Omit<ServiceRecord, 'id' | 'createdAt' | 'isDemo'>) => {
      const full: ServiceRecord = { ...service, id: uid('svc'), createdAt: Date.now(), isDemo: false };
      setServices((prev) => [full, ...prev]);
      syncDoc('services', full.id, full);
    },
    [syncDoc],
  );

  const markServiceDone = useCallback(
    (id: string, cost: number | null) => {
      setServices((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, status: 'done' as const, mileage: s.mileage ?? s.dueMileage, cost }
            : s,
        ),
      );
      const done = servicesRef.current.find((s) => s.id === id);
      if (done) {
        syncDoc('services', id, { ...done, status: 'done', cost });
      }
    },
    [syncDoc],
  );

  const deleteService = useCallback(
    (id: string) => {
      setServices((prev) => prev.filter((s) => s.id !== id));
      if (user && firebaseConfigured) {
        void deleteDoc(doc(db, 'users', user.uid, 'services', id)).catch(() => undefined);
      }
    },
    [user],
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    if (user && firebaseConfigured) {
      void (async () => {
        try {
          const snap = await getDocs(collection(db, 'users', user.uid, 'history'));
          await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
        } catch {
          // The subscription will reconcile the visible list.
        }
      })();
    }
  }, [user]);

  const clearDemoData = useCallback(() => {
    setServices((prev) => prev.filter((s) => !s.isDemo));
    setHistory((prev) => prev.filter((h) => h.kind !== 'light' || !h.lightId?.startsWith('demo')));
    if (user && firebaseConfigured) {
      for (const service of servicesRef.current.filter((s) => s.isDemo)) {
        void deleteDoc(doc(db, 'users', user.uid, 'services', service.id)).catch(() => undefined);
      }
    }
  }, [user]);

  const setShowDemoData = useCallback((show: boolean) => {
    setShowDemoDataState(show);
  }, []);

  const value = useMemo<AppState>(
    () => ({
      car,
      updateCar,
      services: visibleServices,
      upcomingServices,
      completedServices,
      totalSpend,
      nextService,
      daysToNextService,
      showDemoData,
      setShowDemoData,
      history,
      user,
      authReady,
      guest,
      signIn,
      signInWithEmail,
      signUpWithEmail,
      updateDisplayName,
      setAvatarData,
      sendPasswordReset,
      resetPasswordForEmail,
      signOut,
      continueAsGuest,
      addService,
      markServiceDone,
      deleteService,
      recordHistory,
      clearHistory,
      clearDemoData,
    }),
    [
      car,
      updateCar,
      visibleServices,
      upcomingServices,
      completedServices,
      totalSpend,
      nextService,
      daysToNextService,
      showDemoData,
      setShowDemoData,
      history,
      user,
      authReady,
      guest,
      signIn,
      signInWithEmail,
      signUpWithEmail,
      updateDisplayName,
      setAvatarData,
      sendPasswordReset,
      resetPasswordForEmail,
      signOut,
      continueAsGuest,
      addService,
      markServiceDone,
      deleteService,
      recordHistory,
      clearHistory,
      clearDemoData,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
