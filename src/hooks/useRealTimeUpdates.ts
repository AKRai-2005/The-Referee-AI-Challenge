import { useCallback, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';

// Custom hook for managing real-time updates
export const useRealTimeUpdates = () => {
  const { state, dispatch } = useAppContext();
  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastUpdateRef = useRef<Date>(new Date());

  // Enable/disable auto-refresh
  const setAutoRefresh = useCallback((enabled: boolean) => {
    dispatch({ type: 'SET_AUTO_REFRESH', payload: enabled });
  }, [dispatch]);

  // Trigger immediate update
  const triggerUpdate = useCallback(() => {
    dispatch({ type: 'TRIGGER_UPDATE' });
  }, [dispatch]);

  // Debounced update function
  const debouncedUpdate = useCallback((callback: () => void, delay: number = 300) => {
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    updateTimeoutRef.current = setTimeout(() => {
      callback();
      lastUpdateRef.current = new Date();
    }, delay);
  }, []);

  // Check if updates are needed based on time elapsed
  const needsUpdate = useCallback((maxAge: number = 30000) => { // 30 seconds default
    const now = new Date();
    const timeSinceUpdate = now.getTime() - state.lastUpdated.getTime();
    return timeSinceUpdate > maxAge;
  }, [state.lastUpdated]);

  // Force refresh all data
  const forceRefresh = useCallback(() => {
    dispatch({ type: 'SET_LOADING', payload: true });
    
    // Simulate data refresh
    setTimeout(() => {
      dispatch({ type: 'TRIGGER_UPDATE' });
      dispatch({ type: 'SET_LOADING', payload: false });
    }, 1000);
  }, [dispatch]);

  // Subscribe to weight changes for automatic score recalculation
  useEffect(() => {
    if (!state.autoRefresh) return;

    const handleWeightChange = () => {
      if (state.selectedServices.length > 0) {
        debouncedUpdate(() => {
          dispatch({ type: 'RECALCULATE_SCORES' });
        }, 100);
      }
    };

    // Trigger on weight changes
    handleWeightChange();
  }, [state.weights, state.autoRefresh, state.selectedServices.length, debouncedUpdate, dispatch]);

  // Subscribe to service selection changes for automatic recommendation updates
  useEffect(() => {
    if (!state.autoRefresh) return;

    const handleSelectionChange = () => {
      if (state.selectedServices.length > 0) {
        debouncedUpdate(() => {
          // Generate new recommendations
          const recommendations = state.selectedServices
            .filter(service => service.scores)
            .sort((a, b) => (b.scores?.total || 0) - (a.scores?.total || 0))
            .slice(0, 3)
            .map((service, index) => ({
              service,
              rank: index + 1,
              reasoning: `Recommended based on current scoring configuration`,
              strengths: ['Good overall performance'],
              weaknesses: []
            }));
          
          dispatch({ type: 'SET_RECOMMENDATIONS', payload: recommendations });
        }, 200);
      } else {
        dispatch({ type: 'SET_RECOMMENDATIONS', payload: [] });
      }
    };

    handleSelectionChange();
  }, [state.selectedServices, state.autoRefresh, debouncedUpdate, dispatch]);

  // Periodic update check
  useEffect(() => {
    if (!state.autoRefresh) return;

    const interval = setInterval(() => {
      if (needsUpdate(60000)) { // Check every minute if data is older than 1 minute
        triggerUpdate();
      }
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [state.autoRefresh, needsUpdate, triggerUpdate]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, []);

  // Performance monitoring
  const getUpdateStats = useCallback(() => {
    const now = new Date();
    const timeSinceLastUpdate = now.getTime() - state.lastUpdated.getTime();
    
    return {
      lastUpdated: state.lastUpdated,
      timeSinceLastUpdate,
      autoRefreshEnabled: state.autoRefresh,
      needsUpdate: needsUpdate(),
      isLoading: state.loading
    };
  }, [state.lastUpdated, state.autoRefresh, state.loading, needsUpdate]);

  return {
    // State
    autoRefresh: state.autoRefresh,
    lastUpdated: state.lastUpdated,
    loading: state.loading,
    
    // Actions
    setAutoRefresh,
    triggerUpdate,
    forceRefresh,
    debouncedUpdate,
    
    // Queries
    needsUpdate,
    getUpdateStats,
    
    // Computed values
    timeSinceLastUpdate: new Date().getTime() - state.lastUpdated.getTime(),
    isStale: needsUpdate(300000), // 5 minutes
    isRealTimeEnabled: state.autoRefresh
  };
};

export default useRealTimeUpdates;