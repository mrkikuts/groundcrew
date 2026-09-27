import { useEffect } from 'react';

import { useAuth } from '@/lib/auth-context';
import { restoreStoredLanguage, setAppLanguage } from '@/lib/i18n';
import { useWorkerData } from '@/lib/worker-data';

export function LanguageSync() {
  const { user } = useAuth();
  const worker = useWorkerData();
  const profileLanguage = worker.data?.profile.language;

  useEffect(() => {
    if (profileLanguage === 'ET' || profileLanguage === 'EN' || profileLanguage === 'LV') {
      void setAppLanguage(profileLanguage);
    } else if (!user) {
      void restoreStoredLanguage();
    }
  }, [profileLanguage, user]);

  return null;
}
