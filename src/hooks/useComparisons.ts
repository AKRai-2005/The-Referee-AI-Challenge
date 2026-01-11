// Custom hook for managing saved comparisons

import { useState, useCallback, useEffect } from 'react';
import { ScoringWeights } from '../types';
import { apiClient } from '../services/apiClient';

interface ComparisonData {
  id?: string;
  name: string;
  weights: ScoringWeights;
  serviceIds: string[];
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface UseComparisonsOptions {
  userId?: string;
  autoLoad?: boolean;
}

export const useComparisons = (options: UseComparisonsOptions = {}) => {
  const [comparisons, setComparisons] = useState<ComparisonData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { userId, autoLoad = false } = options;

  // Load comparisons from backend
  const loadComparisons = useCallback(async (limit = 20, offset = 0) => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiClient.getComparisons(userId, limit, offset);
      setComparisons(result.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load comparisons');
      console.error('Error loading comparisons:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Create a new comparison
  const createComparison = useCallback(async (comparisonData: Omit<ComparisonData, 'id'>) => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiClient.createComparison(comparisonData);
      
      // Add to local state
      setComparisons(prev => [result, ...prev]);
      
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create comparison');
      console.error('Error creating comparison:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Update an existing comparison
  const updateComparison = useCallback(async (id: string, updates: Partial<ComparisonData>) => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiClient.updateComparison(id, updates);
      
      // Update local state
      setComparisons(prev => 
        prev.map(comp => comp.id === id ? { ...comp, ...result } : comp)
      );
      
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update comparison');
      console.error('Error updating comparison:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Delete a comparison
  const deleteComparison = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);

    try {
      await apiClient.deleteComparison(id);
      
      // Remove from local state
      setComparisons(prev => prev.filter(comp => comp.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete comparison');
      console.error('Error deleting comparison:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Get a specific comparison
  const getComparison = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiClient.getComparison(id);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get comparison');
      console.error('Error getting comparison:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Export a comparison
  const exportComparison = useCallback(async (id: string, format: 'json' | 'csv' = 'json') => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiClient.exportComparison(id, format);
      
      // Trigger download
      const blob = new Blob([format === 'csv' ? result : JSON.stringify(result, null, 2)], {
        type: format === 'csv' ? 'text/csv' : 'application/json'
      });
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `comparison-${id}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export comparison');
      console.error('Error exporting comparison:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Save current comparison state
  const saveCurrentComparison = useCallback(async (
    name: string,
    weights: ScoringWeights,
    serviceIds: string[]
  ) => {
    return createComparison({
      name,
      weights,
      serviceIds,
      userId
    });
  }, [createComparison, userId]);

  // Load comparisons on mount if autoLoad is enabled
  useEffect(() => {
    if (autoLoad) {
      loadComparisons();
    }
  }, [autoLoad, loadComparisons]);

  return {
    // State
    comparisons,
    loading,
    error,
    
    // Actions
    loadComparisons,
    createComparison,
    updateComparison,
    deleteComparison,
    getComparison,
    exportComparison,
    saveCurrentComparison,
    
    // Computed values
    totalComparisons: comparisons.length,
    hasComparisons: comparisons.length > 0
  };
};

export default useComparisons;