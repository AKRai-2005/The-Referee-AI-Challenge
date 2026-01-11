// Persistence utilities for user sessions and configuration storage

import { ScoringConfiguration, ComparisonResult, CloudService, ScoringWeights } from '../types';

// Storage keys
const STORAGE_KEYS = {
  CURRENT_SESSION: 'refree_current_session',
  CONFIGURATIONS: 'refree_configurations',
  COMPARISON_HISTORY: 'refree_comparison_history',
  USER_PREFERENCES: 'refree_user_preferences'
} as const;

// Session data interface
export interface UserSession {
  id: string;
  weights: ScoringWeights;
  selectedServiceIds: string[];
  lastUpdated: Date;
  autoSave: boolean;
}

// User preferences interface
export interface UserPreferences {
  autoSave: boolean;
  autoRefresh: boolean;
  maxHistoryItems: number;
  defaultWeights: ScoringWeights;
}

// Configuration storage interface
export interface StoredConfiguration extends Omit<ScoringConfiguration, 'userId'> {
  isDefault?: boolean;
}

// Comparison history item interface
export interface HistoryItem {
  id: string;
  name: string;
  configurationId: string;
  serviceIds: string[];
  timestamp: Date;
  summary: {
    topRecommendation: string;
    totalServices: number;
    avgScore: number;
  };
}

// Default preferences
const DEFAULT_PREFERENCES: UserPreferences = {
  autoSave: true,
  autoRefresh: true,
  maxHistoryItems: 50,
  defaultWeights: {
    cost: 25,
    performance: 25,
    reliability: 25,
    features: 25
  }
};

// Storage utility class
export class PersistenceManager {
  private static instance: PersistenceManager;
  
  private constructor() {}
  
  static getInstance(): PersistenceManager {
    if (!PersistenceManager.instance) {
      PersistenceManager.instance = new PersistenceManager();
    }
    return PersistenceManager.instance;
  }

  // Session management
  saveCurrentSession(session: UserSession): void {
    try {
      const sessionData = {
        ...session,
        lastUpdated: session.lastUpdated.toISOString()
      };
      localStorage.setItem(STORAGE_KEYS.CURRENT_SESSION, JSON.stringify(sessionData));
    } catch (error) {
      console.error('Failed to save current session:', error);
    }
  }

  loadCurrentSession(): UserSession | null {
    try {
      const sessionData = localStorage.getItem(STORAGE_KEYS.CURRENT_SESSION);
      if (!sessionData) return null;

      const parsed = JSON.parse(sessionData);
      return {
        ...parsed,
        lastUpdated: new Date(parsed.lastUpdated)
      };
    } catch (error) {
      console.error('Failed to load current session:', error);
      return null;
    }
  }

  clearCurrentSession(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_SESSION);
    } catch (error) {
      console.error('Failed to clear current session:', error);
    }
  }

  // Configuration management
  saveConfiguration(config: StoredConfiguration): void {
    try {
      const configurations = this.loadConfigurations();
      const existingIndex = configurations.findIndex(c => c.id === config.id);
      
      const configToSave = {
        ...config,
        createdAt: config.createdAt.toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (existingIndex >= 0) {
        const updatedConfigs = [...configurations];
        updatedConfigs[existingIndex] = {
          ...config,
          updatedAt: new Date()
        };
        localStorage.setItem(STORAGE_KEYS.CONFIGURATIONS, JSON.stringify(
          updatedConfigs.map(c => ({
            ...c,
            createdAt: c.createdAt.toISOString(),
            updatedAt: c.updatedAt.toISOString()
          }))
        ));
      } else {
        const newConfigs = [...configurations, config];
        localStorage.setItem(STORAGE_KEYS.CONFIGURATIONS, JSON.stringify(
          newConfigs.map(c => ({
            ...c,
            createdAt: c.createdAt.toISOString(),
            updatedAt: c.updatedAt.toISOString()
          }))
        ));
      }
    } catch (error) {
      console.error('Failed to save configuration:', error);
    }
  }

  loadConfigurations(): StoredConfiguration[] {
    try {
      const configurationsData = localStorage.getItem(STORAGE_KEYS.CONFIGURATIONS);
      if (!configurationsData) return [];

      const parsed = JSON.parse(configurationsData);
      return parsed.map((config: any) => ({
        ...config,
        createdAt: new Date(config.createdAt),
        updatedAt: new Date(config.updatedAt)
      }));
    } catch (error) {
      console.error('Failed to load configurations:', error);
      return [];
    }
  }

  deleteConfiguration(configId: string): void {
    try {
      const configurations = this.loadConfigurations();
      const filtered = configurations.filter(c => c.id !== configId);
      localStorage.setItem(STORAGE_KEYS.CONFIGURATIONS, JSON.stringify(filtered));
    } catch (error) {
      console.error('Failed to delete configuration:', error);
    }
  }

  // History management
  addToHistory(item: HistoryItem): void {
    try {
      const history = this.loadHistory();
      const preferences = this.loadUserPreferences();
      
      // Remove existing item with same ID if it exists
      const filtered = history.filter(h => h.id !== item.id);
      
      // Add new item at the beginning
      filtered.unshift(item);
      
      // Limit history size
      const trimmed = filtered.slice(0, preferences.maxHistoryItems);
      
      // Serialize dates for storage
      const serializedHistory = trimmed.map(h => ({
        ...h,
        timestamp: h.timestamp.toISOString()
      }));
      
      localStorage.setItem(STORAGE_KEYS.COMPARISON_HISTORY, JSON.stringify(serializedHistory));
    } catch (error) {
      console.error('Failed to add to history:', error);
    }
  }

  loadHistory(): HistoryItem[] {
    try {
      const historyData = localStorage.getItem(STORAGE_KEYS.COMPARISON_HISTORY);
      if (!historyData) return [];

      const parsed = JSON.parse(historyData);
      return parsed.map((item: any) => ({
        ...item,
        timestamp: new Date(item.timestamp)
      }));
    } catch (error) {
      console.error('Failed to load history:', error);
      return [];
    }
  }

  clearHistory(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.COMPARISON_HISTORY);
    } catch (error) {
      console.error('Failed to clear history:', error);
    }
  }

  // User preferences management
  saveUserPreferences(preferences: UserPreferences): void {
    try {
      localStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(preferences));
    } catch (error) {
      console.error('Failed to save user preferences:', error);
    }
  }

  loadUserPreferences(): UserPreferences {
    try {
      const preferencesData = localStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
      if (!preferencesData) return DEFAULT_PREFERENCES;

      const parsed = JSON.parse(preferencesData);
      return { ...DEFAULT_PREFERENCES, ...parsed };
    } catch (error) {
      console.error('Failed to load user preferences:', error);
      return DEFAULT_PREFERENCES;
    }
  }

  // Utility methods
  generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  exportData(): string {
    try {
      const data = {
        session: this.loadCurrentSession(),
        configurations: this.loadConfigurations(),
        history: this.loadHistory(),
        preferences: this.loadUserPreferences(),
        exportedAt: new Date().toISOString()
      };
      return JSON.stringify(data, null, 2);
    } catch (error) {
      console.error('Failed to export data:', error);
      throw new Error('Export failed');
    }
  }

  importData(jsonData: string): void {
    try {
      const data = JSON.parse(jsonData);
      
      if (data.session) {
        this.saveCurrentSession({
          ...data.session,
          lastUpdated: new Date(data.session.lastUpdated)
        });
      }
      
      if (data.configurations) {
        data.configurations.forEach((config: any) => {
          this.saveConfiguration({
            ...config,
            createdAt: new Date(config.createdAt),
            updatedAt: new Date(config.updatedAt)
          });
        });
      }
      
      if (data.history) {
        localStorage.setItem(STORAGE_KEYS.COMPARISON_HISTORY, JSON.stringify(data.history));
      }
      
      if (data.preferences) {
        this.saveUserPreferences(data.preferences);
      }
    } catch (error) {
      console.error('Failed to import data:', error);
      throw new Error('Import failed');
    }
  }

  // Storage size management
  getStorageUsage(): { used: number; available: number; percentage: number } {
    try {
      let totalSize = 0;
      for (const key in localStorage) {
        if (localStorage.hasOwnProperty(key) && key.startsWith('refree_')) {
          totalSize += localStorage[key].length;
        }
      }
      
      // Estimate available storage (5MB typical limit)
      const estimatedLimit = 5 * 1024 * 1024; // 5MB in bytes
      const percentage = (totalSize / estimatedLimit) * 100;
      
      return {
        used: totalSize,
        available: estimatedLimit - totalSize,
        percentage: Math.min(percentage, 100)
      };
    } catch (error) {
      console.error('Failed to calculate storage usage:', error);
      return { used: 0, available: 0, percentage: 0 };
    }
  }

  cleanupOldData(): void {
    try {
      const preferences = this.loadUserPreferences();
      const history = this.loadHistory();
      
      // Remove old history items beyond the limit
      if (history.length > preferences.maxHistoryItems) {
        const trimmed = history.slice(0, preferences.maxHistoryItems);
        localStorage.setItem(STORAGE_KEYS.COMPARISON_HISTORY, JSON.stringify(trimmed));
      }
      
      // Remove configurations older than 6 months
      const configurations = this.loadConfigurations();
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
      
      const recentConfigs = configurations.filter(config => 
        config.updatedAt > sixMonthsAgo || config.isDefault
      );
      
      if (recentConfigs.length !== configurations.length) {
        localStorage.setItem(STORAGE_KEYS.CONFIGURATIONS, JSON.stringify(recentConfigs));
      }
    } catch (error) {
      console.error('Failed to cleanup old data:', error);
    }
  }
}

// Export singleton instance
export const persistenceManager = PersistenceManager.getInstance();