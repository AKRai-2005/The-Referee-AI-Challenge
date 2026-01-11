import { useCallback, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { 
  persistenceManager, 
  UserSession, 
  StoredConfiguration, 
  HistoryItem, 
  UserPreferences 
} from '../utils/persistence';
import { ScoringWeights, CloudService, Recommendation } from '../types';

// Custom hook for persistence operations
export const usePersistence = () => {
  const { state, dispatch, updateWeights } = useAppContext();
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSaveRef = useRef<Date>(new Date());

  // Auto-save current session
  const saveCurrentSession = useCallback(() => {
    try {
      const session: UserSession = {
        id: persistenceManager.generateId(),
        weights: state.weights,
        selectedServiceIds: state.selectedServices.map(s => s.id),
        lastUpdated: new Date(),
        autoSave: true
      };
      
      persistenceManager.saveCurrentSession(session);
      lastSaveRef.current = new Date();
    } catch (error) {
      console.error('Failed to save session:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to save session' });
    }
  }, [state.weights, state.selectedServices, dispatch]);

  // Load and restore session
  const restoreSession = useCallback(() => {
    try {
      const session = persistenceManager.loadCurrentSession();
      if (!session) return false;

      // Restore weights
      updateWeights(session.weights);
      
      // Note: In a real app, we would need to fetch and restore selected services
      // For now, we'll just restore the weights as the services are loaded separately
      
      return true;
    } catch (error) {
      console.error('Failed to restore session:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to restore session' });
      return false;
    }
  }, [updateWeights, dispatch]);

  // Save configuration with name
  const saveConfiguration = useCallback((name: string) => {
    try {
      const config: StoredConfiguration = {
        id: persistenceManager.generateId(),
        name,
        weights: state.weights,
        serviceTypes: [...new Set(state.selectedServices.map(s => s.category))],
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      persistenceManager.saveConfiguration(config);
      return config.id;
    } catch (error) {
      console.error('Failed to save configuration:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to save configuration' });
      return null;
    }
  }, [state.weights, state.selectedServices, dispatch]);

  // Load configuration by ID
  const loadConfiguration = useCallback((configId: string) => {
    try {
      const configurations = persistenceManager.loadConfigurations();
      const config = configurations.find(c => c.id === configId);
      
      if (!config) {
        dispatch({ type: 'SET_ERROR', payload: 'Configuration not found' });
        return false;
      }
      
      updateWeights(config.weights);
      return true;
    } catch (error) {
      console.error('Failed to load configuration:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load configuration' });
      return false;
    }
  }, [updateWeights, dispatch]);

  // Get all saved configurations
  const getSavedConfigurations = useCallback(() => {
    try {
      return persistenceManager.loadConfigurations();
    } catch (error) {
      console.error('Failed to get configurations:', error);
      return [];
    }
  }, []);

  // Delete configuration
  const deleteConfiguration = useCallback((configId: string) => {
    try {
      persistenceManager.deleteConfiguration(configId);
      return true;
    } catch (error) {
      console.error('Failed to delete configuration:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to delete configuration' });
      return false;
    }
  }, [dispatch]);

  // Add comparison to history
  const addToHistory = useCallback((name?: string) => {
    try {
      if (state.selectedServices.length === 0) return null;
      
      const topRecommendation = state.recommendations.length > 0 
        ? state.recommendations[0].service.name 
        : 'No recommendations';
      
      const avgScore = state.selectedServices
        .filter(s => s.scores)
        .reduce((sum, s) => sum + (s.scores?.total || 0), 0) / 
        Math.max(1, state.selectedServices.filter(s => s.scores).length);

      const historyItem: HistoryItem = {
        id: persistenceManager.generateId(),
        name: name || `Comparison ${new Date().toLocaleDateString()}`,
        configurationId: persistenceManager.generateId(), // In real app, this would be the actual config ID
        serviceIds: state.selectedServices.map(s => s.id),
        timestamp: new Date(),
        summary: {
          topRecommendation,
          totalServices: state.selectedServices.length,
          avgScore: Math.round(avgScore * 100) / 100
        }
      };
      
      persistenceManager.addToHistory(historyItem);
      return historyItem.id;
    } catch (error) {
      console.error('Failed to add to history:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to save to history' });
      return null;
    }
  }, [state.selectedServices, state.recommendations, dispatch]);

  // Get comparison history
  const getHistory = useCallback(() => {
    try {
      return persistenceManager.loadHistory();
    } catch (error) {
      console.error('Failed to get history:', error);
      return [];
    }
  }, []);

  // Clear history
  const clearHistory = useCallback(() => {
    try {
      persistenceManager.clearHistory();
      return true;
    } catch (error) {
      console.error('Failed to clear history:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to clear history' });
      return false;
    }
  }, [dispatch]);

  // User preferences management
  const saveUserPreferences = useCallback((preferences: UserPreferences) => {
    try {
      persistenceManager.saveUserPreferences(preferences);
      return true;
    } catch (error) {
      console.error('Failed to save preferences:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to save preferences' });
      return false;
    }
  }, [dispatch]);

  const getUserPreferences = useCallback(() => {
    try {
      return persistenceManager.loadUserPreferences();
    } catch (error) {
      console.error('Failed to get preferences:', error);
      return persistenceManager.loadUserPreferences(); // Returns defaults on error
    }
  }, []);

  // Export/Import functionality
  const exportData = useCallback(() => {
    try {
      return persistenceManager.exportData();
    } catch (error) {
      console.error('Failed to export data:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to export data' });
      return null;
    }
  }, [dispatch]);

  const importData = useCallback((jsonData: string) => {
    try {
      persistenceManager.importData(jsonData);
      // Restore session after import
      restoreSession();
      return true;
    } catch (error) {
      console.error('Failed to import data:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to import data' });
      return false;
    }
  }, [dispatch, restoreSession]);

  // Storage management
  const getStorageInfo = useCallback(() => {
    return persistenceManager.getStorageUsage();
  }, []);

  const cleanupStorage = useCallback(() => {
    try {
      persistenceManager.cleanupOldData();
      return true;
    } catch (error) {
      console.error('Failed to cleanup storage:', error);
      return false;
    }
  }, []);

  // Debounced auto-save effect
  useEffect(() => {
    const preferences = getUserPreferences();
    if (!preferences.autoSave) return;

    // Clear existing timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    // Set new timeout for auto-save
    autoSaveTimeoutRef.current = setTimeout(() => {
      saveCurrentSession();
    }, 2000); // Auto-save after 2 seconds of inactivity

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [state.weights, state.selectedServices, saveCurrentSession, getUserPreferences]);

  // Restore session on mount
  useEffect(() => {
    const restored = restoreSession();
    if (restored) {
      console.log('Session restored successfully');
    }
  }, [restoreSession]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      // Final save on unmount
      saveCurrentSession();
    };
  }, [saveCurrentSession]);

  // Periodic cleanup
  useEffect(() => {
    const cleanup = () => {
      cleanupStorage();
    };

    // Run cleanup on mount and then periodically
    cleanup();
    const interval = setInterval(cleanup, 24 * 60 * 60 * 1000); // Daily cleanup

    return () => clearInterval(interval);
  }, [cleanupStorage]);

  return {
    // Session management
    saveCurrentSession,
    restoreSession,
    
    // Configuration management
    saveConfiguration,
    loadConfiguration,
    getSavedConfigurations,
    deleteConfiguration,
    
    // History management
    addToHistory,
    getHistory,
    clearHistory,
    
    // Preferences management
    saveUserPreferences,
    getUserPreferences,
    
    // Data management
    exportData,
    importData,
    getStorageInfo,
    cleanupStorage,
    
    // State
    lastSaved: lastSaveRef.current,
    
    // Computed values
    hasStoredData: getSavedConfigurations().length > 0 || getHistory().length > 0,
    storageUsage: getStorageInfo()
  };
};

export default usePersistence;