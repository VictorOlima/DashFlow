import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '@/services/api';

interface DatabaseContextType {
  isConnected: boolean;
  setIsConnected: (connected: boolean) => void;
  apiBaseUrl: string;
  setApiBaseUrl: (url: string) => void;
  apiKey: string;
  setApiKey: (key: string) => void;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

export const DatabaseProvider = ({ children }: { children: ReactNode }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [apiBaseUrl, setApiBaseUrlState] = useState('http://localhost:3001');
  const [apiKey, setApiKeyState] = useState('');

  const setApiBaseUrl = (url: string) => {
    setApiBaseUrlState(url);
    api.setApiBaseUrl(url);
  };

  const setApiKey = (key: string) => {
    setApiKeyState(key);
    api.setApiKey(key);
  };

  // Sync initial context parameters with the API client on boot
  useEffect(() => {
    api.setApiBaseUrl(apiBaseUrl);
    api.setApiKey(apiKey);
  }, []);

  return (
    <DatabaseContext.Provider value={{ 
      isConnected, 
      setIsConnected,
      apiBaseUrl,
      setApiBaseUrl,
      apiKey,
      setApiKey
    }}>
      {children}
    </DatabaseContext.Provider>
  );
};

export const useDatabase = () => {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
};
