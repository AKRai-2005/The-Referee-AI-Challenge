import { useCallback, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { CloudService, ScoringWeights, ServiceScores } from '../types';
import { apiClient } from '../services/apiClient';

// Custom hook for scoring-related operations
export const useScoring = () => {
  const { state, dispatch, updateWeights, recalculateScores } = useAppContext();

  // Calculate scores for selected services using backend API
  const calculateScores = useCallback(async (weights?: ScoringWeights) => {
    const currentWeights = weights || state.weights;
    
    if (state.selectedServices.length === 0) {
      return;
    }

    dispatch({ type: 'SET_LOADING', payload: true });

    try {
      const serviceIds = state.selectedServices.map(service => service.id);
      const result = await apiClient.calculateScores({
        weights: currentWeights,
        serviceIds
      });

      // Update services with calculated scores
      const updatedServices = result.services.map((scoredService: any) => ({
        ...scoredService.service,
        scores: scoredService.scores
      }));

      dispatch({ type: 'SET_SELECTED_SERVICES', payload: updatedServices });
      dispatch({ type: 'SET_LOADING', payload: false });
      
      return result;
    } catch (error) {
      console.error('Failed to calculate scores:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to calculate scores' });
      
      // Fallback to local calculation
      const updatedServices = state.selectedServices.map(service => ({
        ...service,
        scores: calculateServiceScoreLocal(service, currentWeights)
      }));
      
      dispatch({ type: 'SET_SELECTED_SERVICES', payload: updatedServices });
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [state.selectedServices, state.weights, dispatch]);

  // Local fallback scoring calculation
  const calculateServiceScoreLocal = useCallback((service: CloudService, weights: ScoringWeights): ServiceScores => {
    const baseScores = {
      cost: Math.random() * 40 + 60, // 60-100 range
      performance: Math.random() * 40 + 60,
      reliability: Math.random() * 40 + 60,
      features: Math.random() * 40 + 60
    };

    // Apply some logic based on service characteristics
    if (service.provider === 'AWS') {
      baseScores.reliability += 5;
      baseScores.features += 3;
    } else if (service.provider === 'Azure') {
      baseScores.cost += 3;
      baseScores.performance += 2;
    } else if (service.provider === 'GCP') {
      baseScores.performance += 5;
      baseScores.features += 4;
    }

    // Normalize scores to 0-100 range
    Object.keys(baseScores).forEach(key => {
      baseScores[key as keyof typeof baseScores] = Math.min(100, Math.max(0, baseScores[key as keyof typeof baseScores]));
    });

    // Calculate weighted total
    const total = (
      (baseScores.cost * weights.cost / 100) +
      (baseScores.performance * weights.performance / 100) +
      (baseScores.reliability * weights.reliability / 100) +
      (baseScores.features * weights.features / 100)
    );

    return {
      ...baseScores,
      total
    };
  }, []);

  // Get recommendations from backend API
  const getRecommendations = useCallback(async (count = 3, category?: string, provider?: string) => {
    try {
      const result = await apiClient.getRecommendations({
        weights: state.weights,
        count,
        category: category as any,
        provider: provider as any
      });
      
      return result.recommendations;
    } catch (error) {
      console.error('Failed to get recommendations:', error);
      throw error;
    }
  }, [state.weights]);

  // Compare two services using backend API
  const compareServices = useCallback(async (serviceAId: string, serviceBId: string) => {
    try {
      const result = await apiClient.compareServices({
        weights: state.weights,
        serviceAId,
        serviceBId
      });
      
      return result.comparison;
    } catch (error) {
      console.error('Failed to compare services:', error);
      throw error;
    }
  }, [state.weights]);

  // Update weights and trigger recalculation
  const updateScoringWeights = useCallback(async (newWeights: ScoringWeights) => {
    updateWeights(newWeights);
    
    // Recalculate scores with new weights
    if (state.selectedServices.length > 0) {
      await calculateScores(newWeights);
    }
  }, [updateWeights, calculateScores, state.selectedServices.length]);

  // Validate weights using backend API
  const validateWeights = useCallback(async (weights: ScoringWeights): Promise<string[]> => {
    try {
      const result = await apiClient.validateWeights(weights);
      return result.isValid ? [] : result.errors;
    } catch (error) {
      console.error('Failed to validate weights:', error);
      
      // Fallback to local validation
      const errors: string[] = [];
      
      // Check individual weight ranges
      Object.entries(weights).forEach(([key, value]) => {
        if (value < 0 || value > 100) {
          errors.push(`${key} weight must be between 0 and 100`);
        }
      });
      
      // Check sum equals 100
      const sum = Object.values(weights).reduce((acc, val) => acc + val, 0);
      if (Math.abs(sum - 100) > 0.01) {
        errors.push(`Total weights must equal 100 (current: ${sum.toFixed(1)})`);
      }
      
      return errors;
    }
  }, []);

  // Local validation for immediate feedback
  const validateWeightsLocal = useCallback((weights: ScoringWeights): string[] => {
    const errors: string[] = [];
    
    // Check individual weight ranges
    Object.entries(weights).forEach(([key, value]) => {
      if (value < 0 || value > 100) {
        errors.push(`${key} weight must be between 0 and 100`);
      }
    });
    
    // Check sum equals 100
    const sum = Object.values(weights).reduce((acc, val) => acc + val, 0);
    if (Math.abs(sum - 100) > 0.01) {
      errors.push(`Total weights must equal 100 (current: ${sum.toFixed(1)})`);
    }
    
    return errors;
  }, []);

  // Get current scoring configuration
  const getScoringConfig = useCallback(() => ({
    weights: state.weights,
    isValid: validateWeightsLocal(state.weights).length === 0,
    errors: validateWeightsLocal(state.weights)
  }), [state.weights, validateWeightsLocal]);

  // Auto-recalculate when services or weights change
  useEffect(() => {
    if (state.selectedServices.length > 0) {
      calculateScores();
    }
  }, [state.selectedServices.length, state.weights]);

  return {
    // State
    weights: state.weights,
    selectedServices: state.selectedServices,
    loading: state.loading,
    error: state.error,
    
    // Actions
    updateScoringWeights,
    calculateScores,
    recalculateScores,
    getRecommendations,
    compareServices,
    
    // Validation
    validateWeights,
    validateWeightsLocal,
    getScoringConfig,
    
    // Computed values
    isValidConfiguration: validateWeightsLocal(state.weights).length === 0,
    totalSelectedServices: state.selectedServices.length,
    hasScores: state.selectedServices.some(service => service.scores)
  };
};

export default useScoring;