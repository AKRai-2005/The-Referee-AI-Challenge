// Integration tests for API client and backend communication

import { apiClient } from '../../src/services/apiClient';

// Mock fetch for testing
global.fetch = jest.fn();
const mockFetch = fetch as jest.MockedFunction<typeof fetch>;

describe('API Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Services API Integration', () => {
    it('should fetch services successfully', async () => {
      const mockServices = [
        {
          id: 'aws-ec2-t3-micro',
          name: 'EC2 t3.micro',
          provider: 'AWS',
          category: 'compute'
        }
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockServices })
      } as Response);

      const result = await apiClient.getServices();

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/services',
        expect.objectContaining({
          headers: { 'Content-Type': 'application/json' }
        })
      );
      expect(result).toEqual(mockServices);
    });

    it('should handle API errors gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ success: false, error: 'Server Error' })
      } as Response);

      await expect(apiClient.getServices()).rejects.toThrow('Server Error');
    });

    it('should apply filters correctly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: [] })
      } as Response);

      await apiClient.getServices({ provider: 'AWS', category: 'compute' });

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/services?provider=AWS&category=compute',
        expect.any(Object)
      );
    });
  });

  describe('Scoring API Integration', () => {
    it('should calculate scores successfully', async () => {
      const mockRequest = {
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        serviceIds: ['aws-ec2-t3-micro']
      };

      const mockResponse = {
        services: [
          {
            service: { id: 'aws-ec2-t3-micro', name: 'EC2 t3.micro' },
            scores: { cost: 85, performance: 75, reliability: 90, features: 80, total: 82.5 }
          }
        ]
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockResponse })
      } as Response);

      const result = await apiClient.calculateScores(mockRequest);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/scoring/calculate',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(mockRequest)
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it('should validate weights correctly', async () => {
      const weights = { cost: 25, performance: 25, reliability: 25, features: 25 };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ 
          success: true, 
          data: { isValid: true, errors: [] }
        })
      } as Response);

      const result = await apiClient.validateWeights(weights);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/scoring/validate-weights',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ weights })
        })
      );
      expect(result.isValid).toBe(true);
    });

    it('should get recommendations successfully', async () => {
      const request = {
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        count: 3
      };

      const mockRecommendations = [
        { service: { id: 'aws-ec2-t3-micro' }, score: 85, reasoning: 'Best value' }
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ 
          success: true, 
          data: { recommendations: mockRecommendations }
        })
      } as Response);

      const result = await apiClient.getRecommendations(request);

      expect(result.recommendations).toEqual(mockRecommendations);
    });
  });

  describe('Comparisons API Integration', () => {
    it('should create comparison successfully', async () => {
      const comparisonData = {
        name: 'Test Comparison',
        weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
        serviceIds: ['aws-ec2-t3-micro']
      };

      const mockResponse = {
        id: 'comp_123',
        ...comparisonData,
        createdAt: '2024-01-01T00:00:00Z'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ success: true, data: mockResponse })
      } as Response);

      const result = await apiClient.createComparison(comparisonData);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/comparisons',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(comparisonData)
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it('should fetch comparisons with pagination', async () => {
      const mockComparisons = [
        { id: 'comp_1', name: 'Comparison 1' },
        { id: 'comp_2', name: 'Comparison 2' }
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockComparisons })
      } as Response);

      const result = await apiClient.getComparisons('user123', 10, 0);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/comparisons?userId=user123&limit=10&offset=0',
        expect.any(Object)
      );
      expect(result).toEqual(mockComparisons);
    });

    it('should export comparison in different formats', async () => {
      const comparisonId = 'comp_123';

      // Test JSON export
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { id: comparisonId } })
      } as Response);

      await apiClient.exportComparison(comparisonId, 'json');

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/comparisons/comp_123/export',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ format: 'json' })
        })
      );

      // Test CSV export
      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => 'csv,data,here'
      } as Response);

      const csvResult = await apiClient.exportComparison(comparisonId, 'csv');

      expect(csvResult).toBe('csv,data,here');
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network Error'));

      await expect(apiClient.getServices()).rejects.toThrow('Network Error');
    });

    it('should handle HTTP error responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ 
          success: false, 
          error: 'Internal Server Error',
          message: 'Database connection failed'
        })
      } as Response);

      await expect(apiClient.getServices()).rejects.toThrow('Database connection failed');
    });

    it('should handle malformed JSON responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: jest.fn().mockRejectedValue(new Error('Invalid JSON'))
      } as any);

      await expect(apiClient.getServices()).rejects.toThrow('Invalid JSON');
    });
  });

  describe('Request Configuration', () => {
    it('should use correct base URL from environment', async () => {
      // Test with different environment
      const originalEnv = process.env.REACT_APP_API_URL;
      process.env.REACT_APP_API_URL = 'https://api.example.com/v1';

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: [] })
      } as Response);

      await apiClient.getServices();

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/v1/services',
        expect.any(Object)
      );

      // Restore original environment
      process.env.REACT_APP_API_URL = originalEnv;
    });

    it('should include proper headers', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: [] })
      } as Response);

      await apiClient.getServices();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json'
          })
        })
      );
    });
  });
});