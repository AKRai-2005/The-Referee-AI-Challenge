// API client for connecting frontend to backend services

import { CloudService, ScoringWeights, ServiceCategory, CloudProvider } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

interface ServiceFilters {
  provider?: CloudProvider;
  category?: ServiceCategory;
  region?: string;
}

interface ScoringRequest {
  weights: ScoringWeights;
  serviceIds: string[];
}

interface ComparisonRequest {
  weights: ScoringWeights;
  serviceAId: string;
  serviceBId: string;
}

interface RecommendationRequest {
  weights: ScoringWeights;
  category?: ServiceCategory;
  provider?: CloudProvider;
  count?: number;
}

interface ComparisonData {
  id?: string;
  name: string;
  weights: ScoringWeights;
  serviceIds: string[];
  userId?: string;
}

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${API_BASE_URL}${endpoint}`;
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'API request failed');
      }

      return data;
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Services API
  async getServices(filters: ServiceFilters = {}): Promise<CloudService[]> {
    const params = new URLSearchParams();
    if (filters.provider) params.append('provider', filters.provider);
    if (filters.category) params.append('category', filters.category);
    if (filters.region) params.append('region', filters.region);

    const queryString = params.toString();
    const endpoint = `/services${queryString ? `?${queryString}` : ''}`;
    
    const response = await this.request<CloudService[]>(endpoint);
    return response.data || [];
  }

  async getServicesByProvider(provider: CloudProvider, category?: ServiceCategory): Promise<CloudService[]> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);

    const queryString = params.toString();
    const endpoint = `/services/${provider}${queryString ? `?${queryString}` : ''}`;
    
    const response = await this.request<CloudService[]>(endpoint);
    return response.data || [];
  }

  async getServicesByProviderAndCategory(
    provider: CloudProvider,
    category: ServiceCategory
  ): Promise<CloudService[]> {
    const response = await this.request<CloudService[]>(`/services/${provider}/${category}`);
    return response.data || [];
  }

  async refreshServiceData(provider?: CloudProvider): Promise<void> {
    await this.request('/services/refresh', {
      method: 'POST',
      body: JSON.stringify(provider ? { provider } : {}),
    });
  }

  async getCacheStats(): Promise<any> {
    const response = await this.request('/services/cache/stats');
    return response.data;
  }

  // Scoring API
  async calculateScores(request: ScoringRequest): Promise<any> {
    const response = await this.request('/scoring/calculate', {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response.data;
  }

  async compareServices(request: ComparisonRequest): Promise<any> {
    const response = await this.request('/scoring/compare', {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response.data;
  }

  async getRecommendations(request: RecommendationRequest): Promise<any> {
    const response = await this.request('/scoring/recommendations', {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response.data;
  }

  async validateWeights(weights: ScoringWeights): Promise<any> {
    const response = await this.request('/scoring/validate-weights', {
      method: 'POST',
      body: JSON.stringify({ weights }),
    });
    return response.data;
  }

  async getBestService(category: ServiceCategory, provider?: CloudProvider): Promise<any> {
    const params = new URLSearchParams();
    if (provider) params.append('provider', provider);

    const queryString = params.toString();
    const endpoint = `/scoring/best/${category}${queryString ? `?${queryString}` : ''}`;
    
    const response = await this.request(endpoint);
    return response.data;
  }

  // Comparisons API
  async createComparison(comparison: ComparisonData): Promise<any> {
    const response = await this.request('/comparisons', {
      method: 'POST',
      body: JSON.stringify(comparison),
    });
    return response.data;
  }

  async getComparisons(userId?: string, limit = 20, offset = 0): Promise<any> {
    const params = new URLSearchParams();
    if (userId) params.append('userId', userId);
    params.append('limit', limit.toString());
    params.append('offset', offset.toString());

    const queryString = params.toString();
    const endpoint = `/comparisons?${queryString}`;
    
    const response = await this.request(endpoint);
    return response.data;
  }

  async getComparison(id: string): Promise<any> {
    const response = await this.request(`/comparisons/${id}`);
    return response.data;
  }

  async updateComparison(id: string, updates: Partial<ComparisonData>): Promise<any> {
    const response = await this.request(`/comparisons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return response.data;
  }

  async deleteComparison(id: string): Promise<void> {
    await this.request(`/comparisons/${id}`, {
      method: 'DELETE',
    });
  }

  async exportComparison(id: string, format: 'json' | 'csv' = 'json'): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/comparisons/${id}/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ format }),
    });

    if (format === 'csv') {
      return response.text();
    } else {
      return response.json();
    }
  }
}

export const apiClient = new ApiClient();
export default apiClient;