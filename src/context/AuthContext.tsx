import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { User } from '../types';
import api from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  appliedJobIds: string[];
  savedJobIds: string[];
  login: (user: User, token: string) => void;
  logout: () => void;
  updateUser: (partial: Partial<User>) => void;
  refreshProfile: () => Promise<void>;
  addAppliedJobId: (jobId: string) => void;
  setAppliedJobIds: (jobIds: string[]) => void;
  isJobApplied: (jobId: string) => boolean;
  toggleSaveJob: (jobId: string) => void;
  isJobSaved: (jobId: string) => boolean;
  activatePro: (plan?: User['subscriptionPlan'], durationDays?: number, paymentMeta?: { paymentId?: string; orderId?: string }) => Promise<boolean>;
  isProUser: () => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function sanitizeSkills(skills: any): string[] {
  if (!skills) return [];
  if (Array.isArray(skills)) {
    return skills.map((s: any) => {
      if (typeof s === 'string') return s.trim();
      if (typeof s === 'object' && s !== null) return s.name || s.title || String(s);
      return String(s);
    }).filter(Boolean);
  }
  if (typeof skills === 'string') {
    return skills.split(',').map((s: string) => s.trim()).filter(Boolean);
  }
  return [];
}

export function sanitizeUser(u: any): User {
  if (!u) return u;
  const notExpired = !u.proExpiresAt || new Date(u.proExpiresAt).getTime() > Date.now();
  const isPro = u.isPro === false ? false : Boolean((u.isPro === true || u.subscriptionPlan?.includes('PRO')) && notExpired);
  const resolvedWorkMode = u.workMode ?? u.workPreference ?? '';
  return {
    ...u,
    isPro,
    subscriptionPlan: u.subscriptionPlan || (isPro ? 'PRO_MONTHLY' : 'FREE'),
    workMode: resolvedWorkMode,
    workPreference: resolvedWorkMode,
    skills: sanitizeSkills(u.skills),
    profileCompletion: u.profileCompletion ?? 20,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [appliedJobIds, setAppliedJobIdsState] = useState<string[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const userRef = useRef<User | null>(null);
  const tokenRef = useRef<string | null>(null);
  const lastSyncAtRef = useRef<number>(0);
  userRef.current = user;
  tokenRef.current = token;

  const getSavedJobsKey = (userId?: string) =>
    userId ? `jobuffer_saved_job_ids_${userId}` : 'jobuffer_saved_job_ids';

  const syncCandidateState = useCallback(
    async (targetUser: User | null, authToken: string | null) => {
      if (!targetUser || !authToken) return;
      const now = Date.now();
      if (now - lastSyncAtRef.current < 1500) return;
      lastSyncAtRef.current = now;

      const userAppliedKey = `jobuffer_applied_job_ids_${targetUser.id}`;
      const userSavedKey = getSavedJobsKey(targetUser.id);
      const authHeaders = { Authorization: `Bearer ${authToken}` };

      try {
        const [profileRes, appsRes, savedRes] = await Promise.allSettled([
          api.get('/candidates/profile', {
            params: { userId: targetUser.id, email: targetUser.email },
            headers: authHeaders,
          }),
          api.get('/applications/my', {
            params: { userId: targetUser.id, email: targetUser.email },
            headers: authHeaders,
          }),
          api.get('/candidates/saved-jobs', {
            params: { userId: targetUser.id, email: targetUser.email },
            headers: authHeaders,
          }),
        ]);

        if (profileRes.status === 'fulfilled' && profileRes.value.data?.data) {
          const fresh = sanitizeUser({ ...(userRef.current || targetUser), ...profileRes.value.data.data });
          setUser(fresh);
          localStorage.setItem('jobuffer_candidate_user', JSON.stringify(fresh));
        } else if (profileRes.status === 'rejected') {
          const status = profileRes.reason?.response?.status;
          if (status === 401 || status === 403 || status === 404) {
            logout();
            return;
          }
        }

        if (appsRes.status === 'fulfilled') {
          const myApps = Array.isArray(appsRes.value.data) ? appsRes.value.data : appsRes.value.data?.data || [];
          if (Array.isArray(myApps)) {
            const fetchedIds = myApps.map((a: any) => String(a.jobId || a.job?.id || a.id)).filter(Boolean);
            setAppliedJobIdsState(fetchedIds);
            localStorage.setItem(userAppliedKey, JSON.stringify(fetchedIds));
          }
        }

        if (savedRes.status === 'fulfilled' && Array.isArray(savedRes.value.data?.savedJobIds)) {
          const cleanSavedIds = savedRes.value.data.savedJobIds.map(String);
          setSavedJobIds(cleanSavedIds);
          localStorage.setItem(userSavedKey, JSON.stringify(cleanSavedIds));
        }
      } catch (e) {
        console.log('[AuthContext] Background sync notice:', e);
      }
    },
    []
  );

  // Load persisted session on initial mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        const savedToken = localStorage.getItem('jobuffer_candidate_token');
        const savedUserStr = localStorage.getItem('jobuffer_candidate_user');

        if (savedToken && savedUserStr) {
          const parsedUser = JSON.parse(savedUserStr);
          const sanitized = sanitizeUser(parsedUser);
          setToken(savedToken);
          setUser(sanitized);

          // Load user-scoped cached applied & saved IDs first for zero flicker
          const userAppliedKey = `jobuffer_applied_job_ids_${sanitized.id}`;
          const storedApplied = localStorage.getItem(userAppliedKey);
          if (storedApplied) {
            try {
              setAppliedJobIdsState(JSON.parse(storedApplied));
            } catch {}
          }

          const userSavedKey = getSavedJobsKey(sanitized.id);
          const storedSaved = localStorage.getItem(userSavedKey);
          if (storedSaved) {
            try {
              setSavedJobIds(JSON.parse(storedSaved));
            } catch {}
          }

          await syncCandidateState(sanitized, savedToken);
        }
      } catch (err) {
        console.error('[AuthContext] Init error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [syncCandidateState]);

  // Automatically re-sync with shared backend whenever Candidate Web regains focus
  useEffect(() => {
    const handleFocusSync = () => {
      if (document.visibilityState === 'visible' && userRef.current && tokenRef.current) {
        void syncCandidateState(userRef.current, tokenRef.current);
      }
    };
    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);
    return () => {
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, [syncCandidateState]);

  const login = (newUser: User, newToken: string) => {
    const sanitized = sanitizeUser(newUser);
    setUser(sanitized);
    setToken(newToken);
    localStorage.setItem('jobuffer_candidate_token', newToken);
    localStorage.setItem('jobuffer_candidate_user', JSON.stringify(sanitized));

    // Hydrate user-scoped cached applied & saved jobs, then force immediate backend sync
    const userAppliedKey = `jobuffer_applied_job_ids_${sanitized.id}`;
    const storedApplied = localStorage.getItem(userAppliedKey);
    if (storedApplied) {
      try {
        setAppliedJobIdsState(JSON.parse(storedApplied));
      } catch {}
    } else {
      setAppliedJobIdsState([]);
    }

    const userSavedKey = getSavedJobsKey(sanitized.id);
    const storedSaved = localStorage.getItem(userSavedKey);
    if (storedSaved) {
      try {
        setSavedJobIds(JSON.parse(storedSaved));
      } catch {}
    } else {
      setSavedJobIds([]);
    }

    lastSyncAtRef.current = 0;
    void syncCandidateState(sanitized, newToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setAppliedJobIdsState([]);
    setSavedJobIds([]);
    localStorage.removeItem('jobuffer_candidate_token');
    localStorage.removeItem('jobuffer_candidate_user');
    localStorage.removeItem('jobuffer_saved_job_ids');
  };

  const updateUser = (partial: Partial<User>) => {
    const current = userRef.current || user;
    if (!current) return;
    const updated = sanitizeUser({ ...current, ...partial });
    setUser(updated);
    localStorage.setItem('jobuffer_candidate_user', JSON.stringify(updated));
  };

  const refreshProfile = useCallback(async () => {
    const current = userRef.current;
    const currentToken = tokenRef.current;
    if (!current || !currentToken) return;
    lastSyncAtRef.current = 0;
    await syncCandidateState(current, currentToken);
  }, [syncCandidateState]);

  const addAppliedJobId = (jobId: string) => {
    const id = String(jobId);
    setAppliedJobIdsState((prev) => {
      if (prev.includes(id)) return prev;
      const updated = [...prev, id];
      if (user?.id) {
        localStorage.setItem(`jobuffer_applied_job_ids_${user.id}`, JSON.stringify(updated));
      }
      return updated;
    });
  };

  const setAppliedJobIds = (jobIds: string[]) => {
    setAppliedJobIdsState(jobIds);
    if (user?.id) {
      localStorage.setItem(`jobuffer_applied_job_ids_${user.id}`, JSON.stringify(jobIds));
    }
  };

  const isJobApplied = (jobId: string): boolean => {
    const id = String(jobId);
    return appliedJobIds.includes(id);
  };

  const toggleSaveJob = (jobId: string) => {
    const id = String(jobId);
    const key = getSavedJobsKey(userRef.current?.id);
    setSavedJobIds((prev) => {
      const updated = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      localStorage.setItem(key, JSON.stringify(updated));
      return updated;
    });

    // Synchronize to backend PostgreSQL database and adopt canonical IDs
    const activeUser = userRef.current;
    if (activeUser?.id || activeUser?.email) {
      api
        .post(`/candidates/saved-jobs/${encodeURIComponent(id)}`, {
          userId: activeUser?.id,
          email: activeUser?.email,
        })
        .then((res) => {
          if (Array.isArray(res.data?.savedJobIds)) {
            const serverIds = res.data.savedJobIds.map(String);
            setSavedJobIds(serverIds);
            localStorage.setItem(key, JSON.stringify(serverIds));
          }
        })
        .catch((e) => console.warn('[AuthContext] Backend saved job sync warning:', e));
    }
  };

  const isJobSaved = (jobId: string): boolean => {
    return savedJobIds.includes(String(jobId));
  };

  const isProUser = (): boolean => {
    if (!user) return false;
    if (user.isPro === false) return false;
    const hasProFlag = Boolean(user.isPro === true || user.subscriptionPlan?.includes('PRO'));
    if (!hasProFlag) return false;
    if (user.proExpiresAt) {
      const exp = new Date(user.proExpiresAt).getTime();
      if (Number.isFinite(exp) && exp <= Date.now()) return false;
    }
    return true;
  };

  const activatePro = async (
    plan: User['subscriptionPlan'] = 'PRO_1_MONTH',
    durationDays = 30,
    paymentMeta?: { paymentId?: string; orderId?: string }
  ): Promise<boolean> => {
    try {
      const res = await api.post('/candidates/activate-pro', {
        userId: user?.id,
        email: user?.email,
        plan,
        durationDays,
        paymentId: paymentMeta?.paymentId,
        orderId: paymentMeta?.orderId,
      });

      if (res.data?.success || res.status === 200) {
        const proExpiresAt = res.data?.data?.proExpiresAt || new Date(Date.now() + durationDays * 86400000).toISOString();
        updateUser({
          isPro: true,
          subscriptionPlan: plan,
          proActivatedAt: new Date().toISOString(),
          proExpiresAt,
        });
        await refreshProfile();
        return true;
      }
      return false;
    } catch (e) {
      console.error('[AuthContext] Activate Pro error:', e);
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        appliedJobIds,
        savedJobIds,
        login,
        logout,
        updateUser,
        refreshProfile,
        addAppliedJobId,
        setAppliedJobIds,
        isJobApplied,
        toggleSaveJob,
        isJobSaved,
        activatePro,
        isProUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
