import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { CloudService, ScoringWeights, Recommendation, ComparisonResult } from '../types';
import { persistenceManager } from '../utils/persistence';

// State interface
interface AppState {
  // Configuration state
  weights: ScoringWeights;
  selectedServices: CloudService[];
  
  // Data state
  availableServices: CloudService[];
  recommendations: Recommendation[];
  comparisonResult: ComparisonResult | null;
  
  // UI state
  loading: boolean;
  error: string | null;
  
  // Real-time update tracking
  lastUpdated: Date;
  autoRefresh: boolean;
  
  // Persistence state
  sessionRestored: boolean;
  autoSaveEnabled: boolean;
  lastSaved: Date | null;
}

// Action types
type AppAction =
  | { type: 'SET_WEIGHTS'; payload: ScoringWeights }
  | { type: 'SET_SELECTED_SERVICES'; payload: CloudService[] }
  | { type: 'ADD_SELECTED_SERVICE'; payload: CloudService }
  | { type: 'REMOVE_SELECTED_SERVICE'; payload: string }
  | { type: 'SET_AVAILABLE_SERVICES'; payload: CloudService[] }
  | { type: 'SET_RECOMMENDATIONS'; payload: Recommendation[] }
  | { type: 'SET_COMPARISON_RESULT'; payload: ComparisonResult }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_AUTO_REFRESH'; payload: boolean }
  | { type: 'TRIGGER_UPDATE' }
  | { type: 'RECALCULATE_SCORES' }
  | { type: 'SET_SESSION_RESTORED'; payload: boolean }
  | { type: 'SET_AUTO_SAVE_ENABLED'; payload: boolean }
  | { type: 'SET_LAST_SAVED'; payload: Date | null }
  | { type: 'RESTORE_SESSION'; payload: { weights: ScoringWeights; selectedServiceIds: string[] } };

// Initial state
const initialState: AppState = {
  weights: {
    cost: 25,
    performance: 25,
    reliability: 25,
    features: 25
  },
  selectedServices: [],
  availableServices: [],
  recommendations: [],
  comparisonResult: null,
  loading: false,
  error: null,
  lastUpdated: new Date(),
  autoRefresh: true,
  sessionRestored: false,
  autoSaveEnabled: true,
  lastSaved: null
};

// Reducer function
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_WEIGHTS':
      return {
        ...state,
        weights: action.payload,
        lastUpdated: new Date()
      };
      
    case 'SET_SELECTED_SERVICES':
      return {
        ...state,
        selectedServices: action.payload,
        lastUpdated: new Date()
      };
      
    case 'ADD_SELECTED_SERVICE':
      if (state.selectedServices.find(s => s.id === action.payload.id)) {
        return state; // Service already selected
      }
      return {
        ...state,
        selectedServices: [...state.selectedServices, action.payload],
        lastUpdated: new Date()
      };
      
    case 'REMOVE_SELECTED_SERVICE':
      return {
        ...state,
        selectedServices: state.selectedServices.filter(s => s.id !== action.payload),
        lastUpdated: new Date()
      };
      
    case 'SET_AVAILABLE_SERVICES':
      return {
        ...state,
        availableServices: action.payload,
        lastUpdated: new Date()
      };
      
    case 'SET_RECOMMENDATIONS':
      return {
        ...state,
        recommendations: action.payload,
        lastUpdated: new Date()
      };
      
    case 'SET_COMPARISON_RESULT':
      return {
        ...state,
        comparisonResult: action.payload,
        lastUpdated: new Date()
      };
      
    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload
      };
      
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        loading: false
      };
      
    case 'SET_AUTO_REFRESH':
      return {
        ...state,
        autoRefresh: action.payload
      };
      
    case 'TRIGGER_UPDATE':
      return {
        ...state,
        lastUpdated: new Date()
      };
      
    case 'RECALCULATE_SCORES':
      // This will trigger score recalculation in the effect
      return {
        ...state,
        lastUpdated: new Date()
      };
      
    case 'SET_SESSION_RESTORED':
      return {
        ...state,
        sessionRestored: action.payload
      };
      
    case 'SET_AUTO_SAVE_ENABLED':
      return {
        ...state,
        autoSaveEnabled: action.payload
      };
      
    case 'SET_LAST_SAVED':
      return {
        ...state,
        lastSaved: action.payload
      };
      
    case 'RESTORE_SESSION':
      return {
        ...state,
        weights: action.payload.weights,
        sessionRestored: true,
        lastUpdated: new Date()
      };
      
    default:
      return state;
  }
}

// Context interface
interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  
  // Convenience methods
  updateWeights: (weights: ScoringWeights) => void;
  selectService: (service: CloudService) => void;
  deselectService: (serviceId: string) => void;
  setServices: (services: CloudService[]) => void;
  recalculateScores: () => void;
  clearError: () => void;
  
  // Persistence methods
  restoreFromSession: (weights: ScoringWeights, selectedServiceIds: string[]) => void;
  setAutoSave: (enabled: boolean) => void;
  markSaved: () => void;
}

// Create context
const AppContext = createContext<AppContextType | undefined>(undefined);

// Provider component
interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Convenience methods
  const updateWeights = (weights: ScoringWeights) => {
    dispatch({ type: 'SET_WEIGHTS', payload: weights });
  };

  const selectService = (service: CloudService) => {
    dispatch({ type: 'ADD_SELECTED_SERVICE', payload: service });
  };

  const deselectService = (serviceId: string) => {
    dispatch({ type: 'REMOVE_SELECTED_SERVICE', payload: serviceId });
  };

  const setServices = (services: CloudService[]) => {
    dispatch({ type: 'SET_AVAILABLE_SERVICES', payload: services });
  };

  const recalculateScores = () => {
    dispatch({ type: 'RECALCULATE_SCORES' });
  };

  const clearError = () => {
    dispatch({ type: 'SET_ERROR', payload: null });
  };

  // Persistence methods
  const restoreFromSession = (weights: ScoringWeights, selectedServiceIds: string[]) => {
    dispatch({ type: 'RESTORE_SESSION', payload: { weights, selectedServiceIds } });
  };

  const setAutoSave = (enabled: boolean) => {
    dispatch({ type: 'SET_AUTO_SAVE_ENABLED', payload: enabled });
  };

  const markSaved = () => {
    dispatch({ type: 'SET_LAST_SAVED', payload: new Date() });
  };

  // Initialize persistence on mount
  useEffect(() => {
    const initializePersistence = async () => {
      try {
        // Load user preferences
        const preferences = persistenceManager.loadUserPreferences();
        dispatch({ type: 'SET_AUTO_SAVE_ENABLED', payload: preferences.autoSave });
        dispatch({ type: 'SET_AUTO_REFRESH', payload: preferences.autoRefresh });
        
        // Try to restore session
        const session = persistenceManager.loadCurrentSession();
        if (session && session.autoSave) {
          dispatch({ type: 'RESTORE_SESSION', payload: { 
            weights: session.weights, 
            selectedServiceIds: session.selectedServiceIds 
          }});
          console.log('Session restored from storage');
        }
      } catch (error) {
        console.error('Failed to initialize persistence:', error);
      }
    };

    initializePersistence();
  }, []);

  // Auto-save session when state changes
  useEffect(() => {
    if (!state.autoSaveEnabled || !state.sessionRestored) return;

    const saveTimeout = setTimeout(() => {
      try {
        const session = {
          id: persistenceManager.generateId(),
          weights: state.weights,
          selectedServiceIds: state.selectedServices.map(s => s.id),
          lastUpdated: new Date(),
          autoSave: state.autoSaveEnabled
        };
        
        persistenceManager.saveCurrentSession(session);
        dispatch({ type: 'SET_LAST_SAVED', payload: new Date() });
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    }, 2000); // Debounce auto-save

    return () => clearTimeout(saveTimeout);
  }, [state.weights, state.selectedServices, state.autoSaveEnabled, state.sessionRestored]);

  // Auto-refresh effect - triggers score recalculation when weights or services change
  useEffect(() => {
    if (!state.autoRefresh) return;

    const timeoutId = setTimeout(() => {
      if (state.selectedServices.length > 0) {
        // Simulate score recalculation (in real app, this would call the scoring service)
        const updatedServices = state.selectedServices.map(service => ({
          ...service,
          scores: service.scores ? {
            ...service.scores,
            total: calculateWeightedScore(service.scores, state.weights)
          } : undefined
        }));

        dispatch({ type: 'SET_SELECTED_SERVICES', payload: updatedServices });

        // Generate new recommendations based on updated scores
        const recommendations = generateRecommendations(updatedServices, state.weights);
        dispatch({ type: 'SET_RECOMMENDATIONS', payload: recommendations });
      }
    }, 100); // Debounce updates

    return () => clearTimeout(timeoutId);
  }, [state.weights, state.selectedServices.length, state.autoRefresh]);

  // Error handling effect
  useEffect(() => {
    if (state.error) {
      const timeoutId = setTimeout(() => {
        dispatch({ type: 'SET_ERROR', payload: null });
      }, 5000); // Auto-clear errors after 5 seconds

      return () => clearTimeout(timeoutId);
    }
  }, [state.error]);

  const contextValue: AppContextType = {
    state,
    dispatch,
    updateWeights,
    selectService,
    deselectService,
    setServices,
    recalculateScores,
    clearError,
    restoreFromSession,
    setAutoSave,
    markSaved
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

// Custom hook to use the context
export const useAppContext = (): AppContextType => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

// Helper functions
function calculateWeightedScore(scores: NonNullable<CloudService['scores']>, weights: ScoringWeights): number {
  return (
    (scores.cost * weights.cost / 100) +
    (scores.performance * weights.performance / 100) +
    (scores.reliability * weights.reliability / 100) +
    (scores.features * weights.features / 100)
  );
}

function generateRecommendations(services: CloudService[], weights: ScoringWeights): Recommendation[] {
  // Sort services by total score
  const sortedServices = [...services]
    .filter(service => service.scores)
    .sort((a, b) => (b.scores?.total || 0) - (a.scores?.total || 0));

  return sortedServices.slice(0, 3).map((service, index) => ({
    service,
    rank: index + 1,
    reasoning: generateReasoning(service, weights),
    strengths: generateStrengths(service),
    weaknesses: generateWeaknesses(service)
  }));
}

function generateReasoning(service: CloudService, weights: ScoringWeights): string {
  if (!service.scores) return 'Service scores not available';
  
  const contributions = [
    { name: 'cost', score: service.scores.cost, weight: weights.cost },
    { name: 'performance', score: service.scores.performance, weight: weights.performance },
    { name: 'reliability', score: service.scores.reliability, weight: weights.reliability },
    { name: 'features', score: service.scores.features, weight: weights.features }
  ].sort((a, b) => (b.score * b.weight) - (a.score * a.weight));

  const topTwo = contributions.slice(0, 2);
  return `Strong performance in ${topTwo[0].name} (${topTwo[0].score.toFixed(1)}/100) and ${topTwo[1].name} (${topTwo[1].score.toFixed(1)}/100) drives this recommendation.`;
}

function generateStrengths(service: CloudService): string[] {
  const strengths: string[] = [];
  
  if (service.scores) {
    if (service.scores.cost > 80) strengths.push('Excellent cost efficiency');
    if (service.scores.performance > 80) strengths.push('High performance');
    if (service.scores.reliability > 80) strengths.push('Strong reliability');
    if (service.scores.features > 80) strengths.push('Rich feature set');
  }
  
  if (service.pricing.hourly < 0.05) strengths.push('Low hourly cost');
  if (service.availability.uptime > 99.9) strengths.push('High availability');
  
  return strengths.length > 0 ? strengths : ['Competitive offering'];
}

function generateWeaknesses(service: CloudService): string[] {
  const weaknesses: string[] = [];
  
  if (service.scores) {
    if (service.scores.cost < 60) weaknesses.push('Higher cost compared to alternatives');
    if (service.scores.performance < 60) weaknesses.push('Limited performance capabilities');
    if (service.scores.reliability < 60) weaknesses.push('Reliability concerns');
    if (service.scores.features < 60) weaknesses.push('Limited feature set');
  }
  
  if (service.pricing.hourly > 0.1) weaknesses.push('Premium pricing');
  if (service.availability.uptime < 99.5) weaknesses.push('Lower availability guarantee');
  
  return weaknesses;
}

export default AppContext;