import React from 'react';
import { renderHook, act } from '@testing-library/react';
import { usePersistence } from '../usePersistence';
import { AppProvider } from '../../context/AppContext';
import { persistenceManager } from '../../utils/persistence';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Mock console methods to avoid noise in tests
const originalConsoleError = console.error;
const originalConsoleLog = console.log;

beforeAll(() => {
  console.error = jest.fn();
  console.log = jest.fn();
});

afterAll(() => {
  console.error = originalConsoleError;
  console.log = originalConsoleLog;
});

// Simplified wrapper component for testing hooks that use context
const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <AppProvider>{children}</AppProvider>
);

describe('usePersistence', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  describe('Configuration Management', () => {
    it('should save configuration with generated ID', () => {
      const { result } = renderHook(() => usePersistence(), { wrapper: TestWrapper });

      act(() => {
        const configId = result.current.saveConfiguration('Test Configuration');
        expect(configId).toBeTruthy();
        expect(typeof configId).toBe('string');
      });

      const configurations = result.current.getSavedConfigurations();
      expect(configurations).toHaveLength(1);
      expect(configurations[0].name).toBe('Test Configuration');
    });

    it('should get all saved configurations', () => {
      const { result } = renderHook(() => usePersistence(), { wrapper: TestWrapper });

      act(() => {
        result.current.saveConfiguration('Config 1');
        result.current.saveConfiguration('Config 2');
      });

      const configurations = result.current.getSavedConfigurations();
      expect(configurations).toHaveLength(2);
      expect(configurations.map(c => c.name)).toContain('Config 1');
      expect(configurations.map(c => c.name)).toContain('Config 2');
    });
  });

  describe('User Preferences', () => {
    it('should save and get user preferences', () => {
      const { result } = renderHook(() => usePersistence(), { wrapper: TestWrapper });

      const preferences = {
        autoSave: false,
        autoRefresh: false,
        maxHistoryItems: 100,
        defaultWeights: { cost: 40, performance: 30, reliability: 20, features: 10 }
      };

      act(() => {
        const success = result.current.saveUserPreferences(preferences);
        expect(success).toBe(true);
      });

      const savedPreferences = result.current.getUserPreferences();
      expect(savedPreferences).toEqual(preferences);
    });
  });

  describe('Storage Management', () => {
    it('should get storage information', () => {
      const { result } = renderHook(() => usePersistence(), { wrapper: TestWrapper });

      const storageInfo = result.current.getStorageInfo();
      expect(storageInfo).toHaveProperty('used');
      expect(storageInfo).toHaveProperty('available');
      expect(storageInfo).toHaveProperty('percentage');
      expect(typeof storageInfo.used).toBe('number');
      expect(typeof storageInfo.available).toBe('number');
      expect(typeof storageInfo.percentage).toBe('number');
    });

    it('should indicate if stored data exists', () => {
      const { result } = renderHook(() => usePersistence(), { wrapper: TestWrapper });

      // Initially no data
      expect(result.current.hasStoredData).toBe(false);

      // Add some data
      act(() => {
        result.current.saveConfiguration('Test Config');
      });

      // Re-render to get updated hasStoredData value
      const { result: updatedResult } = renderHook(() => usePersistence(), { wrapper: TestWrapper });
      
      // Should now have data
      expect(updatedResult.current.hasStoredData).toBe(true);
    });
  });
});