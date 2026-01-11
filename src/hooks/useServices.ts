import { useCallback, useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { CloudService, CloudProvider, ServiceCategory } from '../types';
import { apiClient } from '../services/apiClient';

// Custom hook for service management operations
export const useServices = () => {
  const { state, dispatch, selectService, deselectService, setServices } = useAppContext();
  const [filters, setFilters] = useState({
    provider: 'all' as CloudProvider | 'all',
    category: 'all' as ServiceCategory | 'all',
    searchTerm: ''
  });

  // Load services from backend API
  const loadServices = useCallback(async (apiFilters?: any) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    
    try {
      const services = await apiClient.getServices(apiFilters);
      setServices(services);
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error) {
      console.error('Failed to load services:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load services from server' });
      
      // Fallback to mock data if API fails
      const mockServices: CloudService[] = [
        {
          id: 'aws-ec2-t3-medium',
          provider: 'AWS',
          name: 'EC2 t3.medium',
          category: 'compute',
          specifications: {
            compute: {
              vcpus: 2,
              memory: 4,
              storage: 20,
              networkPerformance: 'Up to 5 Gigabit'
            }
          },
          pricing: {
            hourly: 0.0416,
            monthly: 30.37,
            annual: 364.42,
            region: 'us-east-1'
          },
          availability: {
            regions: ['us-east-1', 'us-west-2', 'eu-west-1'],
            uptime: 99.99,
            sla: '99.99%'
          },
          features: ['Auto Scaling', 'Load Balancing', 'Spot Instances'],
          lastUpdated: new Date()
        },
        {
          id: 'azure-b2s',
          provider: 'Azure',
          name: 'Standard B2s',
          category: 'compute',
          specifications: {
            compute: {
              vcpus: 2,
              memory: 4,
              storage: 8,
              networkPerformance: 'Moderate'
            }
          },
          pricing: {
            hourly: 0.0496,
            monthly: 36.21,
            annual: 434.50,
            region: 'eastus'
          },
          availability: {
            regions: ['eastus', 'westus2', 'northeurope'],
            uptime: 99.95,
            sla: '99.95%'
          },
          features: ['Auto Scaling', 'Reserved Instances'],
          lastUpdated: new Date()
        },
        {
          id: 'gcp-e2-standard-2',
          provider: 'GCP',
          name: 'e2-standard-2',
          category: 'compute',
          specifications: {
            compute: {
              vcpus: 2,
              memory: 8,
              storage: 10,
              networkPerformance: 'Up to 4 Gbps'
            }
          },
          pricing: {
            hourly: 0.0670,
            monthly: 48.91,
            annual: 586.92,
            region: 'us-central1'
          },
          availability: {
            regions: ['us-central1', 'us-east1', 'europe-west1'],
            uptime: 99.99,
            sla: '99.99%'
          },
          features: ['Auto Scaling', 'Live Migration', 'Preemptible Instances'],
          lastUpdated: new Date()
        },
        {
          id: 'aws-s3-standard',
          provider: 'AWS',
          name: 'S3 Standard',
          category: 'storage',
          specifications: {
            storage: {
              capacity: 1000000, // 1TB in GB
              iops: 3000,
              throughput: 250,
              durability: 99.999999999
            }
          },
          pricing: {
            hourly: 0.023,
            monthly: 16.78,
            annual: 201.36,
            region: 'us-east-1'
          },
          availability: {
            regions: ['us-east-1', 'us-west-2', 'eu-west-1'],
            uptime: 99.99,
            sla: '99.99%'
          },
          features: ['Versioning', 'Cross-Region Replication', 'Lifecycle Management'],
          lastUpdated: new Date()
        },
        {
          id: 'azure-blob-hot',
          provider: 'Azure',
          name: 'Blob Storage Hot',
          category: 'storage',
          specifications: {
            storage: {
              capacity: 1000000,
              iops: 2000,
              throughput: 200,
              durability: 99.999999999
            }
          },
          pricing: {
            hourly: 0.0184,
            monthly: 13.43,
            annual: 161.16,
            region: 'eastus'
          },
          availability: {
            regions: ['eastus', 'westus2', 'northeurope'],
            uptime: 99.9,
            sla: '99.9%'
          },
          features: ['Geo-Redundancy', 'Access Tiers', 'Lifecycle Management'],
          lastUpdated: new Date()
        }
      ];
      
      setServices(mockServices);
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [dispatch, setServices]);

  // Refresh services from backend
  const refreshServices = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    
    try {
      const provider = filters.provider !== 'all' ? filters.provider : undefined;
      await apiClient.refreshServiceData(provider);
      
      // Build filters for API call
      const apiFilters: any = {};
      if (filters.provider !== 'all') {
        apiFilters.provider = filters.provider;
      }
      if (filters.category !== 'all') {
        apiFilters.category = filters.category;
      }
      
      await loadServices(apiFilters);
    } catch (error) {
      console.error('Failed to refresh services:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to refresh services' });
    }
  }, [loadServices, filters.provider, filters.category, dispatch]);

  // Filter services based on current filters
  const filteredServices = useCallback(() => {
    let filtered = state.availableServices;
    
    if (filters.provider !== 'all') {
      filtered = filtered.filter(service => service.provider === filters.provider);
    }
    
    if (filters.category !== 'all') {
      filtered = filtered.filter(service => service.category === filters.category);
    }
    
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(service => 
        service.name.toLowerCase().includes(searchLower) ||
        service.provider.toLowerCase().includes(searchLower) ||
        service.category.toLowerCase().includes(searchLower)
      );
    }
    
    return filtered;
  }, [state.availableServices, filters]);

  // Toggle service selection
  const toggleServiceSelection = useCallback((service: CloudService) => {
    const isSelected = state.selectedServices.some(s => s.id === service.id);
    
    if (isSelected) {
      deselectService(service.id);
    } else {
      selectService(service);
    }
  }, [state.selectedServices, selectService, deselectService]);

  // Check if service is selected
  const isServiceSelected = useCallback((serviceId: string) => {
    return state.selectedServices.some(s => s.id === serviceId);
  }, [state.selectedServices]);

  // Get services by category
  const getServicesByCategory = useCallback((category: ServiceCategory) => {
    return state.availableServices.filter(service => service.category === category);
  }, [state.availableServices]);

  // Get services by provider
  const getServicesByProvider = useCallback((provider: CloudProvider) => {
    return state.availableServices.filter(service => service.provider === provider);
  }, [state.availableServices]);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<typeof filters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  // Clear all selections
  const clearSelections = useCallback(() => {
    dispatch({ type: 'SET_SELECTED_SERVICES', payload: [] });
  }, [dispatch]);

  // Load services on mount and when filters change
  useEffect(() => {
    if (state.availableServices.length === 0) {
      // Initial load without filters
      loadServices();
    }
  }, [loadServices, state.availableServices.length]);

  // Load services when filters change (but not on initial mount)
  useEffect(() => {
    if (state.availableServices.length > 0) {
      // Build filters for API call
      const apiFilters: any = {};
      if (filters.provider !== 'all') {
        apiFilters.provider = filters.provider;
      }
      if (filters.category !== 'all') {
        apiFilters.category = filters.category;
      }
      
      loadServices(apiFilters);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.provider, filters.category]); // Intentionally exclude loadServices to prevent infinite loop

  return {
    // State
    availableServices: state.availableServices,
    selectedServices: state.selectedServices,
    filteredServices: filteredServices(),
    filters,
    loading: state.loading,
    error: state.error,
    
    // Actions
    loadServices,
    toggleServiceSelection,
    selectService,
    deselectService,
    clearSelections,
    updateFilters,
    
    // Queries
    isServiceSelected,
    getServicesByCategory,
    getServicesByProvider,
    
    // Computed values
    totalAvailableServices: state.availableServices.length,
    totalSelectedServices: state.selectedServices.length,
    hasSelections: state.selectedServices.length > 0,
    
    // Filter options
    availableProviders: [...new Set(state.availableServices.map(s => s.provider))],
    availableCategories: [...new Set(state.availableServices.map(s => s.category))]
  };
};

export default useServices;