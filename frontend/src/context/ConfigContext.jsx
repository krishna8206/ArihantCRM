import { createContext, useCallback, useEffect, useState } from 'react';
import { DEFAULT_CONFIG } from '../config/constants';
import { getAppConfigRequest } from '../services/authService';
import { useAuth } from '../hooks/useAuth';

export const ConfigContext = createContext({
  config: DEFAULT_CONFIG,
  refreshConfig: async () => {},
  updateLocalConfig: () => {},
});

export function ConfigProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  const refreshConfig = useCallback(async () => {
    if (!isAuthenticated) {
      setConfig(DEFAULT_CONFIG);
      return;
    }
    try {
      const data = await getAppConfigRequest();
      if (data) {
        setConfig({ ...DEFAULT_CONFIG, ...data });
      }
    } catch {
      // Fall back silently to defaults if config fetch fails
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshConfig();
  }, [refreshConfig]);

  const updateLocalConfig = useCallback((nextConfig) => {
    if (!nextConfig) return;
    setConfig((prev) => ({ ...prev, ...nextConfig }));
  }, []);

  return (
    <ConfigContext.Provider value={{ config, refreshConfig, updateLocalConfig }}>
      {children}
    </ConfigContext.Provider>
  );
}
