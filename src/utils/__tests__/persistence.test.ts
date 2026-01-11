import { persistenceManager, UserSession, StoredConfiguration, HistoryItem, UserPreferences } from '../persistence';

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

describe('PersistenceManager', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('Session Management', () => {
    it('should save and load current session', () => {
      const session: UserSession = {
        id: 'test-session-1',
        weights: { cost: 30, performance: 30, reliability: 20, features: 20 },
        selectedServiceIds: ['service-1', 'service-2'],
        lastUpdated: new Date('2024-01-01T10:00:00Z'),
        autoSave: true
      };

      persistenceManager.saveCurrentSession(session);
      const loaded = persistenceManager.loadCurrentSession();

      expect(loaded).toEqual(session);
    });

    it('should return null when no session exists', () => {
      const loaded = persistenceManager.loadCurrentSession();
      expect(loaded).toBeNull();
    });

    it('should clear current session', () => {
      const session: UserSession = {
        id: 'test-session-1',
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        selectedServiceIds: [],
        lastUpdated: new Date(),
        autoSave: true
      };

      persistenceManager.saveCurrentSession(session);
      persistenceManager.clearCurrentSession();
      
      const loaded = persistenceManager.loadCurrentSession();
      expect(loaded).toBeNull();
    });

    it('should handle corrupted session data gracefully', () => {
      localStorage.setItem('refree_current_session', 'invalid-json');
      
      const loaded = persistenceManager.loadCurrentSession();
      expect(loaded).toBeNull();
    });
  });

  describe('Configuration Management', () => {
    it('should save and load configurations', () => {
      const config: StoredConfiguration = {
        id: 'config-1',
        name: 'Test Configuration',
        weights: { cost: 40, performance: 30, reliability: 20, features: 10 },
        serviceTypes: ['compute', 'storage'],
        createdAt: new Date('2024-01-01T10:00:00Z'),
        updatedAt: new Date('2024-01-01T10:00:00Z')
      };

      persistenceManager.saveConfiguration(config);
      const configurations = persistenceManager.loadConfigurations();

      expect(configurations).toHaveLength(1);
      expect(configurations[0]).toEqual(config);
    });

    it('should update existing configuration', () => {
      const config: StoredConfiguration = {
        id: 'config-1',
        name: 'Test Configuration',
        weights: { cost: 40, performance: 30, reliability: 20, features: 10 },
        serviceTypes: ['compute'],
        createdAt: new Date('2024-01-01T10:00:00Z'),
        updatedAt: new Date('2024-01-01T10:00:00Z')
      };

      persistenceManager.saveConfiguration(config);

      const updatedConfig = {
        ...config,
        name: 'Updated Configuration',
        weights: { cost: 50, performance: 25, reliability: 15, features: 10 }
      };

      persistenceManager.saveConfiguration(updatedConfig);
      const configurations = persistenceManager.loadConfigurations();

      expect(configurations).toHaveLength(1);
      expect(configurations[0].name).toBe('Updated Configuration');
      expect(configurations[0].weights.cost).toBe(50);
    });

    it('should delete configuration', () => {
      const config: StoredConfiguration = {
        id: 'config-1',
        name: 'Test Configuration',
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        serviceTypes: ['compute'],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      persistenceManager.saveConfiguration(config);
      persistenceManager.deleteConfiguration('config-1');
      
      const configurations = persistenceManager.loadConfigurations();
      expect(configurations).toHaveLength(0);
    });

    it('should return empty array when no configurations exist', () => {
      const configurations = persistenceManager.loadConfigurations();
      expect(configurations).toEqual([]);
    });
  });

  describe('History Management', () => {
    it('should add and load history items', () => {
      const historyItem: HistoryItem = {
        id: 'history-1',
        name: 'Test Comparison',
        configurationId: 'config-1',
        serviceIds: ['service-1', 'service-2'],
        timestamp: new Date('2024-01-01T10:00:00Z'),
        summary: {
          topRecommendation: 'AWS EC2',
          totalServices: 2,
          avgScore: 85.5
        }
      };

      persistenceManager.addToHistory(historyItem);
      const history = persistenceManager.loadHistory();

      expect(history).toHaveLength(1);
      expect(history[0]).toEqual(historyItem);
    });

    it('should maintain history order (newest first)', () => {
      const item1: HistoryItem = {
        id: 'history-1',
        name: 'First Comparison',
        configurationId: 'config-1',
        serviceIds: ['service-1'],
        timestamp: new Date('2024-01-01T10:00:00Z'),
        summary: { topRecommendation: 'Service 1', totalServices: 1, avgScore: 80 }
      };

      const item2: HistoryItem = {
        id: 'history-2',
        name: 'Second Comparison',
        configurationId: 'config-2',
        serviceIds: ['service-2'],
        timestamp: new Date('2024-01-01T11:00:00Z'),
        summary: { topRecommendation: 'Service 2', totalServices: 1, avgScore: 90 }
      };

      persistenceManager.addToHistory(item1);
      persistenceManager.addToHistory(item2);
      
      const history = persistenceManager.loadHistory();
      expect(history[0].id).toBe('history-2'); // Newest first
      expect(history[1].id).toBe('history-1');
    });

    it('should limit history size based on preferences', () => {
      // Set max history items to 2
      const preferences: UserPreferences = {
        autoSave: true,
        autoRefresh: true,
        maxHistoryItems: 2,
        defaultWeights: { cost: 25, performance: 25, reliability: 25, features: 25 }
      };
      persistenceManager.saveUserPreferences(preferences);

      // Add 3 items
      for (let i = 1; i <= 3; i++) {
        const item: HistoryItem = {
          id: `history-${i}`,
          name: `Comparison ${i}`,
          configurationId: `config-${i}`,
          serviceIds: [`service-${i}`],
          timestamp: new Date(`2024-01-01T${10 + i}:00:00Z`),
          summary: { topRecommendation: `Service ${i}`, totalServices: 1, avgScore: 80 + i }
        };
        persistenceManager.addToHistory(item);
      }

      const history = persistenceManager.loadHistory();
      expect(history).toHaveLength(2);
      expect(history[0].id).toBe('history-3'); // Most recent
      expect(history[1].id).toBe('history-2');
    });

    it('should clear all history', () => {
      const item: HistoryItem = {
        id: 'history-1',
        name: 'Test Comparison',
        configurationId: 'config-1',
        serviceIds: ['service-1'],
        timestamp: new Date(),
        summary: { topRecommendation: 'Service 1', totalServices: 1, avgScore: 80 }
      };

      persistenceManager.addToHistory(item);
      persistenceManager.clearHistory();
      
      const history = persistenceManager.loadHistory();
      expect(history).toHaveLength(0);
    });
  });

  describe('User Preferences', () => {
    it('should save and load user preferences', () => {
      const preferences: UserPreferences = {
        autoSave: false,
        autoRefresh: false,
        maxHistoryItems: 100,
        defaultWeights: { cost: 40, performance: 30, reliability: 20, features: 10 }
      };

      persistenceManager.saveUserPreferences(preferences);
      const loaded = persistenceManager.loadUserPreferences();

      expect(loaded).toEqual(preferences);
    });

    it('should return default preferences when none exist', () => {
      const loaded = persistenceManager.loadUserPreferences();
      
      expect(loaded.autoSave).toBe(true);
      expect(loaded.autoRefresh).toBe(true);
      expect(loaded.maxHistoryItems).toBe(50);
      expect(loaded.defaultWeights).toEqual({
        cost: 25,
        performance: 25,
        reliability: 25,
        features: 25
      });
    });

    it('should merge with defaults for partial preferences', () => {
      localStorage.setItem('refree_user_preferences', JSON.stringify({
        autoSave: false
      }));

      const loaded = persistenceManager.loadUserPreferences();
      
      expect(loaded.autoSave).toBe(false); // Custom value
      expect(loaded.autoRefresh).toBe(true); // Default value
      expect(loaded.maxHistoryItems).toBe(50); // Default value
    });
  });

  describe('Utility Methods', () => {
    it('should generate unique IDs', () => {
      const id1 = persistenceManager.generateId();
      const id2 = persistenceManager.generateId();
      
      expect(id1).not.toBe(id2);
      expect(typeof id1).toBe('string');
      expect(id1.length).toBeGreaterThan(0);
    });

    it('should export and import data', () => {
      // Set up some data
      const session: UserSession = {
        id: 'test-session',
        weights: { cost: 30, performance: 30, reliability: 20, features: 20 },
        selectedServiceIds: ['service-1'],
        lastUpdated: new Date('2024-01-01T10:00:00Z'),
        autoSave: true
      };

      const config: StoredConfiguration = {
        id: 'config-1',
        name: 'Test Config',
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        serviceTypes: ['compute'],
        createdAt: new Date('2024-01-01T10:00:00Z'),
        updatedAt: new Date('2024-01-01T10:00:00Z')
      };

      persistenceManager.saveCurrentSession(session);
      persistenceManager.saveConfiguration(config);

      // Export data
      const exportedData = persistenceManager.exportData();
      expect(exportedData).toBeTruthy();

      // Clear storage
      localStorage.clear();

      // Import data
      persistenceManager.importData(exportedData);

      // Verify data was restored
      const restoredSession = persistenceManager.loadCurrentSession();
      const restoredConfigs = persistenceManager.loadConfigurations();

      expect(restoredSession).toEqual(session);
      expect(restoredConfigs).toHaveLength(1);
      expect(restoredConfigs[0]).toEqual(config);
    });

    it('should calculate storage usage', () => {
      const usage = persistenceManager.getStorageUsage();
      
      expect(usage).toHaveProperty('used');
      expect(usage).toHaveProperty('available');
      expect(usage).toHaveProperty('percentage');
      expect(typeof usage.used).toBe('number');
      expect(typeof usage.available).toBe('number');
      expect(typeof usage.percentage).toBe('number');
    });

    it('should cleanup old data', () => {
      // Add old configuration (older than 6 months)
      const oldDate = new Date();
      oldDate.setMonth(oldDate.getMonth() - 7);

      const oldConfig: StoredConfiguration = {
        id: 'old-config',
        name: 'Old Configuration',
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        serviceTypes: ['compute'],
        createdAt: oldDate,
        updatedAt: oldDate
      };

      const recentConfig: StoredConfiguration = {
        id: 'recent-config',
        name: 'Recent Configuration',
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        serviceTypes: ['compute'],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      persistenceManager.saveConfiguration(oldConfig);
      persistenceManager.saveConfiguration(recentConfig);

      // Run cleanup
      persistenceManager.cleanupOldData();

      // Check that old config was removed but recent one remains
      const configurations = persistenceManager.loadConfigurations();
      expect(configurations).toHaveLength(1);
      expect(configurations[0].id).toBe('recent-config');
    });
  });

  describe('Error Handling', () => {
    it('should handle localStorage errors gracefully', () => {
      // Mock localStorage to throw errors
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = jest.fn(() => {
        throw new Error('Storage quota exceeded');
      });

      const session: UserSession = {
        id: 'test-session',
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        selectedServiceIds: [],
        lastUpdated: new Date(),
        autoSave: true
      };

      // Should not throw error
      expect(() => {
        persistenceManager.saveCurrentSession(session);
      }).not.toThrow();

      // Restore original method
      localStorage.setItem = originalSetItem;
    });

    it('should handle corrupted data gracefully', () => {
      localStorage.setItem('refree_configurations', 'invalid-json');
      
      const configurations = persistenceManager.loadConfigurations();
      expect(configurations).toEqual([]);
    });

    it('should handle import errors gracefully', () => {
      expect(() => {
        persistenceManager.importData('invalid-json');
      }).toThrow('Import failed');
    });
  });
});