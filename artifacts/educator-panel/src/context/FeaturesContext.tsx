import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { API_BASE, useAuth } from "./AuthContext";

export interface EducatorFeatures {
  canCreateCourses: boolean;
  canEditCourses: boolean;
  canDeleteCourses: boolean;
  canManageLessons: boolean;
  canViewStudents: boolean;
  canViewEarnings: boolean;
  canEditProfile: boolean;
  canChangePassword: boolean;
  canUploadReels: boolean;
  canReceiveFeedback: boolean;
  canReceiveDoubts: boolean;
  canIssueCertificates: boolean;
  canAccessLiveSessions: boolean;
  canAccessQBank: boolean;
}

const DEFAULT_FEATURES: EducatorFeatures = {
  canCreateCourses: false,
  canEditCourses: false,
  canDeleteCourses: false,
  canManageLessons: false,
  canViewStudents: false,
  canViewEarnings: false,
  canEditProfile: false,
  canChangePassword: false,
  canUploadReels: false,
  canReceiveFeedback: false,
  canReceiveDoubts: false,
  canIssueCertificates: false,
  canAccessLiveSessions: false,
  canAccessQBank: false,
};

interface FeaturesContextValue {
  features: EducatorFeatures;
  loading: boolean;
  refresh: () => void;
}

const FeaturesContext = createContext<FeaturesContextValue>({
  features: DEFAULT_FEATURES,
  loading: false,
  refresh: () => undefined,
});

export function FeaturesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [features, setFeatures] = useState<EducatorFeatures>(DEFAULT_FEATURES);
  const [loading, setLoading] = useState(true);

  const load = useCallback((educatorId?: string | number) => {
    setLoading(true);
    const url = educatorId
      ? `${API_BASE}/api/educator-features?educatorId=${educatorId}`
      : `${API_BASE}/api/educator-features`;

    fetch(url)
      .then(r => r.json())
      .then(data => {
        setFeatures({ ...DEFAULT_FEATURES, ...(data.features ?? data) });
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    load(user?.educatorId ?? undefined);
  }, [load, user?.educatorId]);

  const refresh = useCallback(() => load(user?.educatorId ?? undefined), [load, user?.educatorId]);

  return (
    <FeaturesContext.Provider value={{ features, loading, refresh }}>
      {children}
    </FeaturesContext.Provider>
  );
}

export function useFeatures() {
  return useContext(FeaturesContext);
}
