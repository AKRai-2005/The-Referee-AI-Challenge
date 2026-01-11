// Unit tests for services API endpoints

import request from 'supertest';
import { getDataManager } from '../../server/services/dataManager';

// Mock the data manager before importing the app
jest.mock('../../server/services/dataManager');
const mockGetDataManager = getDataManager as jest.MockedFunction<typeof getDataManager>;

// Import app after mocking
import app from '../../server/index';

describe('Services API Endpoints', () => {
  const mockServices = [
    {
      id: 'aws-ec2-t3-micro',
      name: 'EC2 t3.micro',
      provider: 'AWS',
      category: 'compute',
      pricing: { hourly: 0.0104, monthly: 7.59 },
      performance: { cpu: 2, memory: 1, storage: 'EBS' },
      availability: { regions: ['us-east-1', 'us-west-2'], uptime: 99.99 },
      features: ['Auto Scaling', 'Load Balancing']
    },
    {
      id: 'azure-vm-b1s',
      name: 'Azure VM B1s',
      provider: 'Azure',
      category: 'compute',
      pricing: { hourly: 0.0104, monthly: 7.59 },
      performance: { cpu: 1, memory: 1, storage: 'Premium SSD' },
      availability: { regions: ['eastus', 'westus2'], uptime: 99.95 },
      features: ['Auto Scaling', 'Load Balancing']
    },
    {
      id: 'gcp-e2-micro',
      name: 'GCP e2-micro',
      provider: 'GCP',
      category: 'compute',
      pricing: { hourly: 0.00651, monthly: 4.75 },
      performance: { cpu: 2, memory: 1, storage: 'Persistent Disk' },
      availability: { regions: ['us-central1', 'us-west1'], uptime: 99.99 },
      features: ['Auto Scaling', 'Preemptible Instances']
    }
  ];

  const mockDataManager = {
    getAllServices: jest.fn().mockResolvedValue(mockServices),
    getServicesByType: jest.fn().mockResolvedValue(mockServices.filter(s => s.category === 'compute')),
    getServicesByProviderAndType: jest.fn().mockResolvedValue([mockServices[0]]),
    fetchServiceData: jest.fn().mockResolvedValue(mockServices),
    refreshCache: jest.fn().mockResolvedValue(undefined),
    getCacheStats: jest.fn().mockReturnValue({
      totalEntries: 3,
      hitRate: 0.85,
      lastRefresh: new Date().toISOString()
    })
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetDataManager.mockReturnValue(mockDataManager as any);
  });

  describe('GET /api/services', () => {
    it('should return all services', async () => {
      const response = await request(app)
        .get('/api/services')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        data: mockServices,
        count: 3,
        filters: {}
      });
    });

    it('should filter services by provider', async () => {
      const response = await request(app)
        .get('/api/services?provider=AWS')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1); // Filtered to only AWS services
      expect(response.body.filters.provider).toBe('AWS');
    });

    it('should filter services by category', async () => {
      const response = await request(app)
        .get('/api/services?category=compute')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.filters.category).toBe('compute');
    });

    it('should filter services by region', async () => {
      const response = await request(app)
        .get('/api/services?region=us-east-1')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.filters.region).toBe('us-east-1');
    });

    it('should return 400 for invalid provider', async () => {
      const response = await request(app)
        .get('/api/services?provider=InvalidProvider')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should return 400 for invalid category', async () => {
      const response = await request(app)
        .get('/api/services?category=invalid')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should handle data manager errors', async () => {
      mockDataManager.getAllServices.mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app)
        .get('/api/services')
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to fetch services');
    });
  });

  describe('GET /api/services/:provider', () => {
    it('should return services for valid provider', async () => {
      const response = await request(app)
        .get('/api/services/AWS')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.provider).toBe('AWS');
    });

    it('should return 400 for invalid provider', async () => {
      const response = await request(app)
        .get('/api/services/InvalidProvider')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should filter by category when provided', async () => {
      const response = await request(app)
        .get('/api/services/AWS?category=compute')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.category).toBe('compute');
    });
  });

  describe('GET /api/services/:provider/:category', () => {
    it('should return services for valid provider and category', async () => {
      const response = await request(app)
        .get('/api/services/AWS/compute')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.provider).toBe('AWS');
      expect(response.body.category).toBe('compute');
    });

    it('should return 400 for invalid provider', async () => {
      const response = await request(app)
        .get('/api/services/InvalidProvider/compute')
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should return 400 for invalid category', async () => {
      const response = await request(app)
        .get('/api/services/AWS/invalid')
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/services/refresh', () => {
    it('should refresh all service data when no provider specified', async () => {
      const response = await request(app)
        .post('/api/services/refresh')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('All service data refreshed successfully');
    });

    it('should refresh specific provider data', async () => {
      const response = await request(app)
        .post('/api/services/refresh')
        .send({ provider: 'AWS' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('AWS service data refreshed successfully');
      expect(response.body.provider).toBe('AWS');
    });

    it('should return 400 for invalid provider', async () => {
      const response = await request(app)
        .post('/api/services/refresh')
        .send({ provider: 'InvalidProvider' })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should handle refresh errors', async () => {
      mockDataManager.refreshCache.mockRejectedValue(new Error('Refresh failed'));

      const response = await request(app)
        .post('/api/services/refresh')
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to refresh service data');
    });
  });

  describe('GET /api/services/cache/stats', () => {
    it('should return cache statistics', async () => {
      const response = await request(app)
        .get('/api/services/cache/stats')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('totalEntries');
      expect(response.body.data).toHaveProperty('hitRate');
      expect(response.body.data).toHaveProperty('lastRefresh');
    });

    it('should handle cache stats errors', async () => {
      mockDataManager.getCacheStats.mockImplementation(() => {
        throw new Error('Cache stats unavailable');
      });

      const response = await request(app)
        .get('/api/services/cache/stats')
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to get cache statistics');
    });
  });
});