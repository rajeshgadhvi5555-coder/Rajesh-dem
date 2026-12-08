import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import { TRANSLATIONS, type TranslationBundle } from '../i18n/translations';
import type {
  ActiveNavKey,
  AdCampaign,
  AppLanguage,
  AppTheme,
  ContentCalendarItem,
  CustomModuleRecord,
  DailyActivity,
  EodReport,
  LeadRecord,
  SocialPost,
  UserProfile,
  WorkspaceConfig,
} from '../types';
import {
  buildSampleDemoRecords,
  createDefaultWorkspaceConfig,
  generateDocId,
} from '../utils/defaults';

interface AppContextValue {
  authReady: boolean;
  user: User | null;
  dataLoading: boolean;
  profile: UserProfile | null;
  config: WorkspaceConfig;
  language: AppLanguage;
  theme: AppTheme;
  t: TranslationBundle;
  activeNav: ActiveNavKey;
  setActiveNav: (nav: ActiveNavKey) => void;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  setTheme: (theme: AppTheme) => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string>;

  activities: DailyActivity[];
  socialPosts: SocialPost[];
  adCampaigns: AdCampaign[];
  calendarItems: ContentCalendarItem[];
  leads: LeadRecord[];
  eodReports: EodReport[];
  customRecords: CustomModuleRecord[];

  updateProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'roleTitle' | 'dealershipName' | 'dealershipCity'>>) => Promise<void>;
  updateWorkspaceConfig: (patch: Partial<WorkspaceConfig>) => Promise<void>;

  addActivity: (item: Omit<DailyActivity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateActivity: (id: string, patch: Partial<DailyActivity>) => Promise<void>;
  deleteActivity: (id: string) => Promise<void>;

  addSocialPost: (item: Omit<SocialPost, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateSocialPost: (id: string, patch: Partial<SocialPost>) => Promise<void>;
  deleteSocialPost: (id: string) => Promise<void>;

  addAdCampaign: (item: Omit<AdCampaign, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateAdCampaign: (id: string, patch: Partial<AdCampaign>) => Promise<void>;
  deleteAdCampaign: (id: string) => Promise<void>;

  addCalendarItem: (item: Omit<ContentCalendarItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateCalendarItem: (id: string, patch: Partial<ContentCalendarItem>) => Promise<void>;
  deleteCalendarItem: (id: string) => Promise<void>;

  addLead: (item: Omit<LeadRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateLead: (id: string, patch: Partial<LeadRecord>) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;

  saveEodReport: (item: Omit<EodReport, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteEodReport: (id: string) => Promise<void>;

  addCustomRecord: (item: Omit<CustomModuleRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateCustomRecord: (id: string, patch: Partial<CustomModuleRecord>) => Promise<void>;
  deleteCustomRecord: (id: string) => Promise<void>;

  loadDemoData: () => Promise<void>;
  clearDemoData: () => Promise<void>;
  exportFullBackupJson: () => string;
  importFullBackupJson: (jsonText: string) => Promise<number>;
}

const AppContext = createContext<AppContextValue | null>(null);

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : fallback;
  return s.slice(0, maxLen);
}

function clampNum(val: unknown, min = 0, max = 1000000000): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(Math.max(n, min), max);
}

function sanitizeCustomValues(cv: unknown): Record<string, string> {
  if (!cv || typeof cv !== 'object') return {};
  const entries = Object.entries(cv as Record<string, unknown>).slice(0, 25);
  const out: Record<string, string> = {};
  for (const [k, v] of entries) {
    out[k.slice(0, 50)] = String(v ?? '').slice(0, 500);
  }
  return out;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [config, setConfig] = useState<WorkspaceConfig>(() => ({
    ...createDefaultWorkspaceConfig('default'),
  }));
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem('dmp_lang');
    return saved === 'hi' || saved === 'gu' || saved === 'en' ? saved : 'hi';
  });
  const [theme, setThemeState] = useState<AppTheme>(() => {
    const saved = localStorage.getItem('dmp_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [activeNav, setActiveNav] = useState<ActiveNavKey>('dashboard');

  const [activities, setActivities] = useState<DailyActivity[]>([]);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([]);
  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>([]);
  const [calendarItems, setCalendarItems] = useState<ContentCalendarItem[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [eodReports, setEodReports] = useState<EodReport[]>([]);
  const [customRecords, setCustomRecords] = useState<CustomModuleRecord[]>([]);

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('dmp_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('dmp_lang', language);
  }, [language]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setWorkspaceReady(false);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Ensure parent user doc + workspace config exist on sign-in
  useEffect(() => {
    if (!authReady || !user) {
      setWorkspaceReady(false);
      setProfile(null);
      setActivities([]);
      setSocialPosts([]);
      setAdCampaigns([]);
      setCalendarItems([]);
      setLeads([]);
      setEodReports([]);
      setCustomRecords([]);
      return;
    }

    const uid = user.uid;
    let active = true;

    async function bootstrapWorkspace() {
      setDataLoading(true);
      setWorkspaceReady(false);
      const userRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const initialProfile: UserProfile = {
            ownerId: uid,
            displayName: clampStr(user?.displayName || 'Digital Marketing Manager', 120, 'Manager') || 'Manager',
            email: clampStr(user?.email || 'manager@dealership.com', 180, 'manager@dealership.com') || 'manager@dealership.com',
            roleTitle: 'Digital Marketing Manager',
            dealershipName: 'Mahindra Authorized Dealership',
            dealershipCity: 'Gujarat',
            language,
            theme,
            demoSeeded: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialProfile);
        }

        const configRef = doc(db, 'users', uid, 'settings', 'workspace');
        const cfgSnap = await getDoc(configRef);
        if (!cfgSnap.exists()) {
          const defaultCfg = createDefaultWorkspaceConfig(uid);
          await setDoc(configRef, {
            ...defaultCfg,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (active) setWorkspaceReady(true);
      } catch (err) {
        if (active) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
        }
      } finally {
        if (active) setDataLoading(false);
      }
    }

    bootstrapWorkspace();

    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Live Firestore subscriptions (attached only after workspace bootstrap completes)
  useEffect(() => {
    if (!authReady || !user || !workspaceReady) return;
    const uid = user.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          if (data.language === 'en' || data.language === 'hi' || data.language === 'gu') {
            setLanguageState(data.language);
          }
          if (data.theme === 'light' || data.theme === 'dark') {
            setThemeState(data.theme);
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const unsubConfig = onSnapshot(
      doc(db, 'users', uid, 'settings', 'workspace'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as WorkspaceConfig;
          setConfig({
            ...createDefaultWorkspaceConfig(uid),
            ...data,
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/settings/workspace`)
    );

    const unsubActivities = onSnapshot(
      query(collection(db, 'users', uid, 'activities'), where('ownerId', '==', uid), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as DailyActivity), id: d.id }));
        list.sort((a, b) => b.activityDate.localeCompare(a.activityDate));
        setActivities(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/activities`)
    );

    const unsubSocial = onSnapshot(
      query(collection(db, 'users', uid, 'socialPosts'), where('ownerId', '==', uid), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as SocialPost), id: d.id }));
        list.sort((a, b) => b.date.localeCompare(a.date));
        setSocialPosts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/socialPosts`)
    );

    const unsubAds = onSnapshot(
      query(collection(db, 'users', uid, 'adCampaigns'), where('ownerId', '==', uid), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as AdCampaign), id: d.id }));
        list.sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
        setAdCampaigns(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/adCampaigns`)
    );

    const unsubCalendar = onSnapshot(
      query(collection(db, 'users', uid, 'contentCalendar'), where('ownerId', '==', uid), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as ContentCalendarItem), id: d.id }));
        list.sort((a, b) => a.date.localeCompare(b.date));
        setCalendarItems(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/contentCalendar`)
    );

    const unsubLeads = onSnapshot(
      query(collection(db, 'users', uid, 'leads'), where('ownerId', '==', uid), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as LeadRecord), id: d.id }));
        list.sort((a, b) => b.enquiryDate.localeCompare(a.enquiryDate));
        setLeads(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/leads`)
    );

    const unsubEod = onSnapshot(
      query(collection(db, 'users', uid, 'eodReports'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as EodReport), id: d.id }));
        list.sort((a, b) => b.reportDate.localeCompare(a.reportDate));
        setEodReports(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/eodReports`)
    );

    const unsubCustom = onSnapshot(
      query(collection(db, 'users', uid, 'customRecords'), where('ownerId', '==', uid), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as CustomModuleRecord), id: d.id }));
        list.sort((a, b) => b.recordDate.localeCompare(a.recordDate));
        setCustomRecords(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/customRecords`)
    );

    return () => {
      unsubProfile();
      unsubConfig();
      unsubActivities();
      unsubSocial();
      unsubAds();
      unsubCalendar();
      unsubLeads();
      unsubEod();
      unsubCustom();
    };
  }, [authReady, user]);

  const signIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Not signed in');
    return auth.currentUser.getIdToken();
  }, []);

  const setLanguage = useCallback(
    async (lang: AppLanguage) => {
      setLanguageState(lang);
      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            language: lang,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [user]
  );

  const setTheme = useCallback(
    async (newTheme: AppTheme) => {
      setThemeState(newTheme);
      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            theme: newTheme,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [user]
  );

  const updateProfile = useCallback(
    async (
      patch: Partial<Pick<UserProfile, 'displayName' | 'roleTitle' | 'dealershipName' | 'dealershipCity'>>
    ) => {
      if (!user) return;
      const path = `users/${user.uid}`;
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.displayName !== undefined) payload.displayName = clampStr(patch.displayName, 120, 'Manager');
      if (patch.roleTitle !== undefined) payload.roleTitle = clampStr(patch.roleTitle, 100);
      if (patch.dealershipName !== undefined) payload.dealershipName = clampStr(patch.dealershipName, 150);
      if (patch.dealershipCity !== undefined) payload.dealershipCity = clampStr(patch.dealershipCity, 100);
      try {
        await updateDoc(doc(db, 'users', user.uid), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const updateWorkspaceConfig = useCallback(
    async (patch: Partial<WorkspaceConfig>) => {
      if (!user) return;
      const uid = user.uid;
      const path = `users/${uid}/settings/workspace`;
      const merged: WorkspaceConfig = {
        ...config,
        ...patch,
        ownerId: uid,
      };
      const payload = {
        ownerId: uid,
        departments: merged.departments.slice(0, 30).map((s) => clampStr(s, 60)),
        vehicleModels: merged.vehicleModels.slice(0, 60),
        activityCategories: merged.activityCategories.slice(0, 60).map((s) => clampStr(s, 80)),
        platforms: merged.platforms.slice(0, 30).map((s) => clampStr(s, 60)),
        taskStatuses: merged.taskStatuses.slice(0, 20).map((s) => clampStr(s, 40)),
        leadStatuses: merged.leadStatuses.slice(0, 20).map((s) => clampStr(s, 40)),
        disabledCoreModules: (merged.disabledCoreModules || []).slice(0, 20),
        customModules: (merged.customModules || []).slice(0, 20),
        customFields: merged.customFields || {},
        dashboardVisibleCards: (merged.dashboardVisibleCards || []).slice(0, 30),
        reportHeader: clampStr(merged.reportHeader, 200),
        managerSignature: clampStr(merged.managerSignature, 150),
        aiTone: clampStr(merged.aiTone, 50),
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(doc(db, 'users', uid, 'settings', 'workspace'), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, config]
  );

  // Activities CRUD
  const addActivity = useCallback(
    async (item: Omit<DailyActivity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Auth required');
      const uid = user.uid;
      const id = generateDocId('act');
      const path = `users/${uid}/activities/${id}`;
      try {
        await setDoc(doc(db, 'users', uid, 'activities', id), {
          ownerId: uid,
          activityDate: clampStr(item.activityDate, 20),
          activityName: clampStr(item.activityName, 200, 'Untitled Activity'),
          department: clampStr(item.department, 60, 'PV'),
          vehicleModel: clampStr(item.vehicleModel, 100),
          category: clampStr(item.category, 80, 'Other'),
          description: clampStr(item.description, 2000),
          assignedPerson: clampStr(item.assignedPerson, 100),
          startTime: clampStr(item.startTime, 20),
          endTime: clampStr(item.endTime, 20),
          status: clampStr(item.status, 40, 'Pending'),
          priority: item.priority || 'Medium',
          remarks: clampStr(item.remarks, 1000),
          attachmentName: clampStr(item.attachmentName, 200),
          attachmentUrl: clampStr(item.attachmentUrl, 1000),
          customValues: sanitizeCustomValues(item.customValues),
          isDemo: Boolean(item.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const updateActivity = useCallback(
    async (id: string, patch: Partial<DailyActivity>) => {
      if (!user) return;
      const uid = user.uid;
      const existing = activities.find((a) => a.id === id);
      if (!existing) return;
      const path = `users/${uid}/activities/${id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'activities', id), {
          activityDate: clampStr(patch.activityDate ?? existing.activityDate, 20),
          activityName: clampStr(patch.activityName ?? existing.activityName, 200, 'Untitled Activity'),
          department: clampStr(patch.department ?? existing.department, 60, 'PV'),
          vehicleModel: clampStr(patch.vehicleModel ?? existing.vehicleModel, 100),
          category: clampStr(patch.category ?? existing.category, 80, 'Other'),
          description: clampStr(patch.description ?? existing.description, 2000),
          assignedPerson: clampStr(patch.assignedPerson ?? existing.assignedPerson, 100),
          startTime: clampStr(patch.startTime ?? existing.startTime, 20),
          endTime: clampStr(patch.endTime ?? existing.endTime, 20),
          status: clampStr(patch.status ?? existing.status, 40, 'Pending'),
          priority: patch.priority ?? existing.priority,
          remarks: clampStr(patch.remarks ?? existing.remarks, 1000),
          attachmentName: clampStr(patch.attachmentName ?? existing.attachmentName, 200),
          attachmentUrl: clampStr(patch.attachmentUrl ?? existing.attachmentUrl, 1000),
          customValues: sanitizeCustomValues(patch.customValues ?? existing.customValues),
          isDemo: Boolean(patch.isDemo ?? existing.isDemo),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, activities]
  );

  const deleteActivity = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `users/${user.uid}/activities/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'activities', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  // Social Posts CRUD
  const addSocialPost = useCallback(
    async (item: Omit<SocialPost, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Auth required');
      const uid = user.uid;
      const id = generateDocId('soc');
      const path = `users/${uid}/socialPosts/${id}`;
      try {
        await setDoc(doc(db, 'users', uid, 'socialPosts', id), {
          ownerId: uid,
          date: clampStr(item.date, 20),
          platform: clampStr(item.platform, 60, 'Instagram'),
          vehicleModel: clampStr(item.vehicleModel, 100),
          contentType: clampStr(item.contentType, 80, 'Post Publishing'),
          caption: clampStr(item.caption, 3000),
          creativeAttachment: clampStr(item.creativeAttachment, 500),
          plannedDate: clampStr(item.plannedDate, 20),
          publishedDate: clampStr(item.publishedDate, 20),
          status: clampStr(item.status, 40, 'Planned'),
          reach: clampNum(item.reach),
          engagement: clampNum(item.engagement),
          views: clampNum(item.views),
          remarks: clampStr(item.remarks, 1000),
          customValues: sanitizeCustomValues(item.customValues),
          isDemo: Boolean(item.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const updateSocialPost = useCallback(
    async (id: string, patch: Partial<SocialPost>) => {
      if (!user) return;
      const uid = user.uid;
      const existing = socialPosts.find((p) => p.id === id);
      if (!existing) return;
      const path = `users/${uid}/socialPosts/${id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'socialPosts', id), {
          date: clampStr(patch.date ?? existing.date, 20),
          platform: clampStr(patch.platform ?? existing.platform, 60, 'Instagram'),
          vehicleModel: clampStr(patch.vehicleModel ?? existing.vehicleModel, 100),
          contentType: clampStr(patch.contentType ?? existing.contentType, 80, 'Post Publishing'),
          caption: clampStr(patch.caption ?? existing.caption, 3000),
          creativeAttachment: clampStr(patch.creativeAttachment ?? existing.creativeAttachment, 500),
          plannedDate: clampStr(patch.plannedDate ?? existing.plannedDate, 20),
          publishedDate: clampStr(patch.publishedDate ?? existing.publishedDate, 20),
          status: clampStr(patch.status ?? existing.status, 40, 'Planned'),
          reach: clampNum(patch.reach ?? existing.reach),
          engagement: clampNum(patch.engagement ?? existing.engagement),
          views: clampNum(patch.views ?? existing.views),
          remarks: clampStr(patch.remarks ?? existing.remarks, 1000),
          customValues: sanitizeCustomValues(patch.customValues ?? existing.customValues),
          isDemo: Boolean(patch.isDemo ?? existing.isDemo),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, socialPosts]
  );

  const deleteSocialPost = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `users/${user.uid}/socialPosts/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'socialPosts', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  // Ad Campaigns CRUD
  const addAdCampaign = useCallback(
    async (item: Omit<AdCampaign, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Auth required');
      const uid = user.uid;
      const id = generateDocId('ad');
      const path = `users/${uid}/adCampaigns/${id}`;
      try {
        await setDoc(doc(db, 'users', uid, 'adCampaigns', id), {
          ownerId: uid,
          campaignName: clampStr(item.campaignName, 200, 'Untitled Campaign'),
          platform: clampStr(item.platform, 60, 'Meta Ads'),
          objective: clampStr(item.objective, 80),
          vehicleModel: clampStr(item.vehicleModel, 100),
          targetLocation: clampStr(item.targetLocation, 150),
          dailyBudget: clampNum(item.dailyBudget, 0, 100000000),
          totalBudget: clampNum(item.totalBudget, 0, 100000000),
          startDate: clampStr(item.startDate, 20),
          endDate: clampStr(item.endDate, 20),
          amountSpent: clampNum(item.amountSpent, 0, 100000000),
          reach: clampNum(item.reach),
          impressions: clampNum(item.impressions),
          clicks: clampNum(item.clicks),
          whatsappEnquiries: clampNum(item.whatsappEnquiries, 0, 10000000),
          leads: clampNum(item.leads, 0, 10000000),
          status: clampStr(item.status, 40, 'Active'),
          remarks: clampStr(item.remarks, 1000),
          syncSource: clampStr(item.syncSource, 40, 'manual'),
          customValues: sanitizeCustomValues(item.customValues),
          isDemo: Boolean(item.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const updateAdCampaign = useCallback(
    async (id: string, patch: Partial<AdCampaign>) => {
      if (!user) return;
      const uid = user.uid;
      const existing = adCampaigns.find((c) => c.id === id);
      if (!existing) return;
      const path = `users/${uid}/adCampaigns/${id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'adCampaigns', id), {
          campaignName: clampStr(patch.campaignName ?? existing.campaignName, 200, 'Untitled Campaign'),
          platform: clampStr(patch.platform ?? existing.platform, 60, 'Meta Ads'),
          objective: clampStr(patch.objective ?? existing.objective, 80),
          vehicleModel: clampStr(patch.vehicleModel ?? existing.vehicleModel, 100),
          targetLocation: clampStr(patch.targetLocation ?? existing.targetLocation, 150),
          dailyBudget: clampNum(patch.dailyBudget ?? existing.dailyBudget, 0, 100000000),
          totalBudget: clampNum(patch.totalBudget ?? existing.totalBudget, 0, 100000000),
          startDate: clampStr(patch.startDate ?? existing.startDate, 20),
          endDate: clampStr(patch.endDate ?? existing.endDate, 20),
          amountSpent: clampNum(patch.amountSpent ?? existing.amountSpent, 0, 100000000),
          reach: clampNum(patch.reach ?? existing.reach),
          impressions: clampNum(patch.impressions ?? existing.impressions),
          clicks: clampNum(patch.clicks ?? existing.clicks),
          whatsappEnquiries: clampNum(patch.whatsappEnquiries ?? existing.whatsappEnquiries, 0, 10000000),
          leads: clampNum(patch.leads ?? existing.leads, 0, 10000000),
          status: clampStr(patch.status ?? existing.status, 40, 'Active'),
          remarks: clampStr(patch.remarks ?? existing.remarks, 1000),
          syncSource: clampStr(patch.syncSource ?? existing.syncSource, 40, 'manual'),
          customValues: sanitizeCustomValues(patch.customValues ?? existing.customValues),
          isDemo: Boolean(patch.isDemo ?? existing.isDemo),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, adCampaigns]
  );

  const deleteAdCampaign = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `users/${user.uid}/adCampaigns/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'adCampaigns', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  // Content Calendar CRUD
  const addCalendarItem = useCallback(
    async (item: Omit<ContentCalendarItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Auth required');
      const uid = user.uid;
      const id = generateDocId('cal');
      const path = `users/${uid}/contentCalendar/${id}`;
      try {
        await setDoc(doc(db, 'users', uid, 'contentCalendar', id), {
          ownerId: uid,
          date: clampStr(item.date, 20),
          category: clampStr(item.category, 40, 'PV'),
          vehicleModel: clampStr(item.vehicleModel, 100),
          topic: clampStr(item.topic, 250, 'Untitled Content'),
          creativeType: clampStr(item.creativeType, 60, 'Static Post'),
          caption: clampStr(item.caption, 3000),
          platform: clampStr(item.platform, 60, 'Instagram'),
          status: clampStr(item.status, 40, 'Idea'),
          publishingTime: clampStr(item.publishingTime, 20),
          remarks: clampStr(item.remarks, 1000),
          customValues: sanitizeCustomValues(item.customValues),
          isDemo: Boolean(item.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const updateCalendarItem = useCallback(
    async (id: string, patch: Partial<ContentCalendarItem>) => {
      if (!user) return;
      const uid = user.uid;
      const existing = calendarItems.find((c) => c.id === id);
      if (!existing) return;
      const path = `users/${uid}/contentCalendar/${id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'contentCalendar', id), {
          date: clampStr(patch.date ?? existing.date, 20),
          category: clampStr(patch.category ?? existing.category, 40, 'PV'),
          vehicleModel: clampStr(patch.vehicleModel ?? existing.vehicleModel, 100),
          topic: clampStr(patch.topic ?? existing.topic, 250, 'Untitled Content'),
          creativeType: clampStr(patch.creativeType ?? existing.creativeType, 60, 'Static Post'),
          caption: clampStr(patch.caption ?? existing.caption, 3000),
          platform: clampStr(patch.platform ?? existing.platform, 60, 'Instagram'),
          status: clampStr(patch.status ?? existing.status, 40, 'Idea'),
          publishingTime: clampStr(patch.publishingTime ?? existing.publishingTime, 20),
          remarks: clampStr(patch.remarks ?? existing.remarks, 1000),
          customValues: sanitizeCustomValues(patch.customValues ?? existing.customValues),
          isDemo: Boolean(patch.isDemo ?? existing.isDemo),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, calendarItems]
  );

  const deleteCalendarItem = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `users/${user.uid}/contentCalendar/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'contentCalendar', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  // Leads CRUD
  const addLead = useCallback(
    async (item: Omit<LeadRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Auth required');
      const uid = user.uid;
      const id = generateDocId('lead');
      const path = `users/${uid}/leads/${id}`;
      try {
        await setDoc(doc(db, 'users', uid, 'leads', id), {
          ownerId: uid,
          enquiryDate: clampStr(item.enquiryDate, 20),
          customerName: clampStr(item.customerName, 150, 'Customer'),
          contactNumber: clampStr(item.contactNumber, 30, '0000000000'),
          vehicleModel: clampStr(item.vehicleModel, 100),
          leadSource: clampStr(item.leadSource, 80, 'Meta Ads'),
          campaignName: clampStr(item.campaignName, 200),
          location: clampStr(item.location, 150),
          executiveName: clampStr(item.executiveName, 120),
          status: clampStr(item.status, 40, 'New'),
          followUpDate: clampStr(item.followUpDate, 20),
          remarks: clampStr(item.remarks, 1000),
          customValues: sanitizeCustomValues(item.customValues),
          isDemo: Boolean(item.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const updateLead = useCallback(
    async (id: string, patch: Partial<LeadRecord>) => {
      if (!user) return;
      const uid = user.uid;
      const existing = leads.find((l) => l.id === id);
      if (!existing) return;
      const path = `users/${uid}/leads/${id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'leads', id), {
          enquiryDate: clampStr(patch.enquiryDate ?? existing.enquiryDate, 20),
          customerName: clampStr(patch.customerName ?? existing.customerName, 150, 'Customer'),
          contactNumber: clampStr(patch.contactNumber ?? existing.contactNumber, 30, '0000000000'),
          vehicleModel: clampStr(patch.vehicleModel ?? existing.vehicleModel, 100),
          leadSource: clampStr(patch.leadSource ?? existing.leadSource, 80, 'Meta Ads'),
          campaignName: clampStr(patch.campaignName ?? existing.campaignName, 200),
          location: clampStr(patch.location ?? existing.location, 150),
          executiveName: clampStr(patch.executiveName ?? existing.executiveName, 120),
          status: clampStr(patch.status ?? existing.status, 40, 'New'),
          followUpDate: clampStr(patch.followUpDate ?? existing.followUpDate, 20),
          remarks: clampStr(patch.remarks ?? existing.remarks, 1000),
          customValues: sanitizeCustomValues(patch.customValues ?? existing.customValues),
          isDemo: Boolean(patch.isDemo ?? existing.isDemo),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, leads]
  );

  const deleteLead = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `users/${user.uid}/leads/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'leads', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  // EOD Reports CRUD
  const saveEodReport = useCallback(
    async (
      item: Omit<EodReport, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      if (!user) throw new Error('Auth required');
      const uid = user.uid;
      const id = existingId || `eod_${item.reportDate}`.replace(/[^a-zA-Z0-9_-]/g, '');
      const path = `users/${uid}/eodReports/${id}`;
      const existing = eodReports.find((r) => r.id === id);

      const payload = {
        reportDate: clampStr(item.reportDate, 20),
        language: item.language,
        totalTasks: clampNum(item.totalTasks, 0, 100000),
        completedTasks: clampNum(item.completedTasks, 0, 100000),
        pendingTasks: clampNum(item.pendingTasks, 0, 100000),
        overdueTasks: clampNum(item.overdueTasks, 0, 100000),
        socialActivitiesCount: clampNum(item.socialActivitiesCount, 0, 100000),
        postsPublished: clampNum(item.postsPublished, 0, 100000),
        reelsVideosCreated: clampNum(item.reelsVideosCreated, 0, 100000),
        adActivitiesCount: clampNum(item.adActivitiesCount, 0, 100000),
        totalAdSpend: clampNum(item.totalAdSpend, 0, 100000000),
        leadsGenerated: clampNum(item.leadsGenerated, 0, 100000),
        achievements: clampStr(item.achievements, 4000),
        issuesChallenges: clampStr(item.issuesChallenges, 4000),
        pendingTomorrow: clampStr(item.pendingTomorrow, 4000),
        overallPerformance: clampStr(item.overallPerformance, 2000),
        aiSummary: clampStr(item.aiSummary, 8000),
        status: item.status || 'Draft',
        updatedAt: serverTimestamp(),
      };

      try {
        if (existing) {
          await updateDoc(doc(db, 'users', uid, 'eodReports', id), payload);
        } else {
          await setDoc(doc(db, 'users', uid, 'eodReports', id), {
            ownerId: uid,
            ...payload,
            createdAt: serverTimestamp(),
          });
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [user, eodReports]
  );

  const deleteEodReport = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `users/${user.uid}/eodReports/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'eodReports', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  // Custom Module Records CRUD
  const addCustomRecord = useCallback(
    async (item: Omit<CustomModuleRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Auth required');
      const uid = user.uid;
      const id = generateDocId('crec');
      const path = `users/${uid}/customRecords/${id}`;
      try {
        await setDoc(doc(db, 'users', uid, 'customRecords', id), {
          ownerId: uid,
          moduleId: clampStr(item.moduleId, 80, 'custom'),
          recordDate: clampStr(item.recordDate, 20),
          title: clampStr(item.title, 200, 'Untitled Record'),
          status: clampStr(item.status, 40, 'Pending'),
          fields: sanitizeCustomValues(item.fields),
          remarks: clampStr(item.remarks, 1000),
          isDemo: Boolean(item.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const updateCustomRecord = useCallback(
    async (id: string, patch: Partial<CustomModuleRecord>) => {
      if (!user) return;
      const uid = user.uid;
      const existing = customRecords.find((r) => r.id === id);
      if (!existing) return;
      const path = `users/${uid}/customRecords/${id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'customRecords', id), {
          recordDate: clampStr(patch.recordDate ?? existing.recordDate, 20),
          title: clampStr(patch.title ?? existing.title, 200, 'Untitled Record'),
          status: clampStr(patch.status ?? existing.status, 40, 'Pending'),
          fields: sanitizeCustomValues(patch.fields ?? existing.fields),
          remarks: clampStr(patch.remarks ?? existing.remarks, 1000),
          isDemo: Boolean(patch.isDemo ?? existing.isDemo),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, customRecords]
  );

  const deleteCustomRecord = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `users/${user.uid}/customRecords/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'customRecords', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  // Explicit Demo Data Load / Clear
  const loadDemoData = useCallback(async () => {
    if (!user) return;
    const uid = user.uid;
    const sample = buildSampleDemoRecords(uid);
    const batch = writeBatch(db);

    for (const a of sample.activities) {
      batch.set(doc(db, 'users', uid, 'activities', a.id), {
        ...a,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const s of sample.socialPosts) {
      batch.set(doc(db, 'users', uid, 'socialPosts', s.id), {
        ...s,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const c of sample.adCampaigns) {
      batch.set(doc(db, 'users', uid, 'adCampaigns', c.id), {
        ...c,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const cal of sample.calendarItems) {
      batch.set(doc(db, 'users', uid, 'contentCalendar', cal.id), {
        ...cal,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const l of sample.leads) {
      batch.set(doc(db, 'users', uid, 'leads', l.id), {
        ...l,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'users', uid), {
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/demoBatch`);
    }
  }, [user]);

  const clearDemoData = useCallback(async () => {
    if (!user) return;
    const uid = user.uid;
    const batch = writeBatch(db);

    activities.filter((a) => a.isDemo).forEach((a) => batch.delete(doc(db, 'users', uid, 'activities', a.id)));
    socialPosts.filter((p) => p.isDemo).forEach((p) => batch.delete(doc(db, 'users', uid, 'socialPosts', p.id)));
    adCampaigns.filter((c) => c.isDemo).forEach((c) => batch.delete(doc(db, 'users', uid, 'adCampaigns', c.id)));
    calendarItems.filter((i) => i.isDemo).forEach((i) => batch.delete(doc(db, 'users', uid, 'contentCalendar', i.id)));
    leads.filter((l) => l.isDemo).forEach((l) => batch.delete(doc(db, 'users', uid, 'leads', l.id)));
    customRecords.filter((r) => r.isDemo).forEach((r) => batch.delete(doc(db, 'users', uid, 'customRecords', r.id)));

    batch.update(doc(db, 'users', uid), {
      demoSeeded: false,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/clearDemo`);
    }
  }, [user, activities, socialPosts, adCampaigns, calendarItems, leads, customRecords]);

  // JSON Backup Export & Import
  const exportFullBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'Digital Manager Pro',
        profile,
        config,
        activities,
        socialPosts,
        adCampaigns,
        calendarItems,
        leads,
        eodReports,
        customRecords,
      },
      null,
      2
    );
  }, [profile, config, activities, socialPosts, adCampaigns, calendarItems, leads, eodReports, customRecords]);

  const importFullBackupJson = useCallback(
    async (jsonText: string) => {
      if (!user) throw new Error('Sign in required');
      const uid = user.uid;
      const parsed = JSON.parse(jsonText) as {
        activities?: DailyActivity[];
        socialPosts?: SocialPost[];
        adCampaigns?: AdCampaign[];
        calendarItems?: ContentCalendarItem[];
        leads?: LeadRecord[];
      };

      let count = 0;
      const batch = writeBatch(db);

      for (const a of (parsed.activities || []).slice(0, 50)) {
        const id = generateDocId('imp_act');
        batch.set(doc(db, 'users', uid, 'activities', id), {
          ownerId: uid,
          activityDate: clampStr(a.activityDate, 20),
          activityName: clampStr(a.activityName, 200, 'Imported Activity'),
          department: clampStr(a.department, 60, 'PV'),
          vehicleModel: clampStr(a.vehicleModel, 100),
          category: clampStr(a.category, 80, 'Other'),
          description: clampStr(a.description, 2000),
          assignedPerson: clampStr(a.assignedPerson, 100),
          startTime: clampStr(a.startTime, 20),
          endTime: clampStr(a.endTime, 20),
          status: clampStr(a.status, 40, 'Pending'),
          priority: a.priority || 'Medium',
          remarks: clampStr(a.remarks, 1000),
          attachmentName: clampStr(a.attachmentName, 200),
          attachmentUrl: clampStr(a.attachmentUrl, 1000),
          customValues: sanitizeCustomValues(a.customValues),
          isDemo: Boolean(a.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }

      for (const s of (parsed.socialPosts || []).slice(0, 50)) {
        const id = generateDocId('imp_soc');
        batch.set(doc(db, 'users', uid, 'socialPosts', id), {
          ownerId: uid,
          date: clampStr(s.date, 20),
          platform: clampStr(s.platform, 60, 'Instagram'),
          vehicleModel: clampStr(s.vehicleModel, 100),
          contentType: clampStr(s.contentType, 80, 'Post Publishing'),
          caption: clampStr(s.caption, 3000),
          creativeAttachment: clampStr(s.creativeAttachment, 500),
          plannedDate: clampStr(s.plannedDate, 20),
          publishedDate: clampStr(s.publishedDate, 20),
          status: clampStr(s.status, 40, 'Planned'),
          reach: clampNum(s.reach),
          engagement: clampNum(s.engagement),
          views: clampNum(s.views),
          remarks: clampStr(s.remarks, 1000),
          customValues: sanitizeCustomValues(s.customValues),
          isDemo: Boolean(s.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }

      for (const c of (parsed.adCampaigns || []).slice(0, 50)) {
        const id = generateDocId('imp_ad');
        batch.set(doc(db, 'users', uid, 'adCampaigns', id), {
          ownerId: uid,
          campaignName: clampStr(c.campaignName, 200, 'Imported Campaign'),
          platform: clampStr(c.platform, 60, 'Meta Ads'),
          objective: clampStr(c.objective, 80),
          vehicleModel: clampStr(c.vehicleModel, 100),
          targetLocation: clampStr(c.targetLocation, 150),
          dailyBudget: clampNum(c.dailyBudget, 0, 100000000),
          totalBudget: clampNum(c.totalBudget, 0, 100000000),
          startDate: clampStr(c.startDate, 20),
          endDate: clampStr(c.endDate, 20),
          amountSpent: clampNum(c.amountSpent, 0, 100000000),
          reach: clampNum(c.reach),
          impressions: clampNum(c.impressions),
          clicks: clampNum(c.clicks),
          whatsappEnquiries: clampNum(c.whatsappEnquiries, 0, 10000000),
          leads: clampNum(c.leads, 0, 10000000),
          status: clampStr(c.status, 40, 'Active'),
          remarks: clampStr(c.remarks, 1000),
          syncSource: clampStr(c.syncSource, 40, 'manual'),
          customValues: sanitizeCustomValues(c.customValues),
          isDemo: Boolean(c.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }

      for (const cal of (parsed.calendarItems || []).slice(0, 50)) {
        const id = generateDocId('imp_cal');
        batch.set(doc(db, 'users', uid, 'contentCalendar', id), {
          ownerId: uid,
          date: clampStr(cal.date, 20),
          category: clampStr(cal.category, 40, 'PV'),
          vehicleModel: clampStr(cal.vehicleModel, 100),
          topic: clampStr(cal.topic, 250, 'Imported Topic'),
          creativeType: clampStr(cal.creativeType, 60, 'Static Post'),
          caption: clampStr(cal.caption, 3000),
          platform: clampStr(cal.platform, 60, 'Instagram'),
          status: clampStr(cal.status, 40, 'Idea'),
          publishingTime: clampStr(cal.publishingTime, 20),
          remarks: clampStr(cal.remarks, 1000),
          customValues: sanitizeCustomValues(cal.customValues),
          isDemo: Boolean(cal.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }

      for (const l of (parsed.leads || []).slice(0, 50)) {
        const id = generateDocId('imp_lead');
        batch.set(doc(db, 'users', uid, 'leads', id), {
          ownerId: uid,
          enquiryDate: clampStr(l.enquiryDate, 20),
          customerName: clampStr(l.customerName, 150, 'Customer'),
          contactNumber: clampStr(l.contactNumber, 30, '0000000000'),
          vehicleModel: clampStr(l.vehicleModel, 100),
          leadSource: clampStr(l.leadSource, 80, 'Meta Ads'),
          campaignName: clampStr(l.campaignName, 200),
          location: clampStr(l.location, 150),
          executiveName: clampStr(l.executiveName, 120),
          status: clampStr(l.status, 40, 'New'),
          followUpDate: clampStr(l.followUpDate, 20),
          remarks: clampStr(l.remarks, 1000),
          customValues: sanitizeCustomValues(l.customValues),
          isDemo: Boolean(l.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }

      if (count > 0) {
        await batch.commit();
      }
      return count;
    },
    [user]
  );

  const t = useMemo(() => TRANSLATIONS[language], [language]);

  const value: AppContextValue = {
    authReady,
    user,
    dataLoading,
    profile,
    config,
    language,
    theme,
    t,
    activeNav,
    setActiveNav,
    setLanguage,
    setTheme,
    signIn,
    signOut,
    getIdToken,
    activities,
    socialPosts,
    adCampaigns,
    calendarItems,
    leads,
    eodReports,
    customRecords,
    updateProfile,
    updateWorkspaceConfig,
    addActivity,
    updateActivity,
    deleteActivity,
    addSocialPost,
    updateSocialPost,
    deleteSocialPost,
    addAdCampaign,
    updateAdCampaign,
    deleteAdCampaign,
    addCalendarItem,
    updateCalendarItem,
    deleteCalendarItem,
    addLead,
    updateLead,
    deleteLead,
    saveEodReport,
    deleteEodReport,
    addCustomRecord,
    updateCustomRecord,
    deleteCustomRecord,
    loadDemoData,
    clearDemoData,
    exportFullBackupJson,
    importFullBackupJson,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
