// Unit tests for scoring API endpoints

import request from 'supertest';
import app from '../../server/index';
import { ScoringEngineService } from '../../server/services/scoringEngine';
import { getDataManager } from '../../server/services/dataManager';

// Mock dependencies
jest.mock('../../server/services/scoringEngine');
jest.mock('../../server/services/dataManager');

const mockScoringEngine = ScoringEngineService as jest.MockedClass<typeof ScoringEngineService>;
const mockDataManager = getDataManager as jest.MockedFunction<typeof getDataManager>;

describe('Scoring API Endpoints', () => {
  const mockServices = [
    {
      id: 'aws-ec2-t3-micro',
      name: 'EC2 t3.micro',
      provider: 'AWS',
      category: 'compute',
      pricing: { hourly: 0.0104, monthly: 7.59 },
      performance: { cpu: 2, memory: 1, storage: 'EBS' },
      availability: { regions: ['us-east-1'], uptime: 99.99 },
      features: ['Auto Scaling']
    },
    {
      id: 'azure-vm-b1s',
      name: 'Azure VM B1s',
      provider: 'Azure',
      category: 'compute',
      pricing: { hourly: 0.0104, monthly: 7.59 },
      performance: { cpu: 1, memory: 1, storage: 'Premium SSD' },
      availability: { regions: ['eastus'], uptime: 99.95 },
      features: ['Auto Scaling']
    }
  ];

  const validWeights = {
    cost: 25,
    performance: 25,
    reliability: 25,
    features: 25
  };

  const mockScoredServices = [
    {
      service: mockServices[0],
      scores: { cost: 85, performance: 75, reliability: 90, features: 80, total: 82.5 }
    },
    {
      service: mockServices[1],
      scores: { cost: 80, performance: 70, reliability: 85, features: 75, total: 77.5 }
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock data manager
    mockDataManager.mockReturnValue({
      getAllServices: jest.fn().mockResolvedValue(mockServices),
      getServicesByType: jest.fn().mockResolvedValue(mockServices)
    } as any);

    // Mock scoring engine
    mockScoringEngine.mockImplementation(() => ({
      calculateMultipleServiceScores: jest.fn().mockReturnValue(mockScoredServices),
      rankServices: jest.fn().mockReturnValue([
        { service: mockServices[0], score: 82.5, rank: 1 },
        { service: mockServices[1], score: 77.5, rank: 2 }
      ]),
      validateWeights: jest.fn().mockReturnValue({ isValid: true, errors: [] }),
      compareServices: jest.fn().mockReturnValue({
        serviceA: { scores: mockScoredServices[0].scores },
        serviceB: { scores: mockScoredServices[1].scores },
        winner: 'serviceA',
        scoreDifference: 5.0,
        breakdown: {
          cost: { serviceA: 85, serviceB: 80, difference: 5 },
          performance: { serviceA: 75, serviceB: 70, difference: 5 },
          reliability: { serviceA: 90, serviceB: 85, difference: 5 },
          features: { serviceA: 80, serviceB: 75, difference: 5 }
        }
      }),
      getTopServices: jest.fn().mockReturnValue([
        { service: mockServices[0], score: 82.5, rank: 1, reasoning: 'Best overall performance' }
      ]),
      getBestService: jest.fn().mockReturnValue({
        service: mockServices[0],
        score: 82.5,
        reasoning: 'Highest total score'
      })
    } as any));
  });

  describe('POST /api/scoring/calculate', () => {
    it('should calculate scores for valid request', async () => {
      const response = await request(app)
        .post('/api/scoring/calculate')
        .send({
          weights: validWeights,
          serviceIds: ['aws-ec2-t3-micro', 'azure-vm-b1s']
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('services');
      expect(response.body.data).toHaveProperty('rankings');
      expect(response.body.data.weights).toEqual(validWeights);
    });

    it('should return 400 for invalid weights sum', async () => {
      const response = await request(app)
        .post('/api/scoring/calculate')
        .send({
          weights: { cost: 30, performance: 30, reliability: 30, features: 30 },
          serviceIds: ['aws-ec2-t3-micro']
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid weights');
      expect(response.body.message).toContain('must sum to 100');
    });

    it('should return 400 for missing weights', async () => {
      const response = await request(app)
        .post('/api/scoring/calculate')
        .send({
          weights: { cost: 25, performance: 25 }, // Missing reliability and features
          serviceIds: ['aws-ec2-t3-micro']
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should return 400 for empty service IDs', async () => {
      const response = await request(app)
        .post('/api/scoring/calculate')
        .send({
          weights: validWeights,
          serviceIds: []
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should return 404 for non-existent services', async () => {
      mockDataManager.mockReturnValue({
        getAllServices: jest.fn().mockResolvedValue([])
      } as any);

      const response = await request(app)
        .post('/api/scoring/calculate')
        .send({
          weights: validWeights,
          serviceIds: ['non-existent-service']
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('No services found');
    });

    it('should handle scoring engine errors', async () => {
      mockScoringEngine.mockImplementation(() => ({
        calculateMultipleServiceScores: jest.fn().mockImplementation(() => {
          throw new Error('Scoring calculation failed');
        })
      } as any));

      const response = await request(app)
        .post('/api/scoring/calculate')
        .send({
          weights: validWeights,
          serviceIds: ['aws-ec2-t3-micro']
        })
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to calculate scores');
    });
  });

  describe('POST /api/scoring/compare', () => {
    it('should compare two services successfully', async () => {
      const response = await request(app)
        .post('/api/scoring/compare')
        .send({
          weights: validWeights,
          serviceAId: 'aws-ec2-t3-micro',
          serviceBId: 'azure-vm-b1s'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('comparison');
      expect(response.body.data).toHaveProperty('serviceA');
      expect(response.body.data).toHaveProperty('serviceB');
    });

    it('should return 400 for invalid weights', async () => {
      mockScoringEngine.mockImplementation(() => ({
        validateWeights: jest.fn().mockReturnValue({
          isValid: false,
          errors: ['Weights must sum to 100']
        })
      } as any));

      const response = await request(app)
        .post('/api/scoring/compare')
        .send({
          weights: { cost: 30, performance: 30, reliability: 30, features: 30 },
          serviceAId: 'aws-ec2-t3-micro',
          serviceBId: 'azure-vm-b1s'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid weights');
    });

    it('should return 404 for non-existent services', async () => {
      mockDataManager.mockReturnValue({
        getAllServices: jest.fn().mockResolvedValue([mockServices[0]]) // Only one service
      } as any);

      const response = await request(app)
        .post('/api/scoring/compare')
        .send({
          weights: validWeights,
          serviceAId: 'aws-ec2-t3-micro',
          serviceBId: 'non-existent-service'
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Service not found');
    });
  });

  describe('POST /api/scoring/recommendations', () => {
    it('should return recommendations successfully', async () => {
      const response = await request(app)
        .post('/api/scoring/recommendations')
        .send({
          weights: validWeights,
          count: 3
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('recommendations');
      expect(response.body.data.totalServicesEvaluated).toBe(2);
    });

    it('should filter by category', async () => {
      const response = await request(app)
        .post('/api/scoring/recommendations')
        .send({
          weights: validWeights,
          category: 'compute',
          count: 2
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.filters.category).toBe('compute');
    });

    it('should filter by provider', async () => {
      const response = await request(app)
        .post('/api/scoring/recommendations')
        .send({
          weights: validWeights,
          provider: 'AWS',
          count: 1
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.filters.provider).toBe('AWS');
    });

    it('should return 404 when no services match criteria', async () => {
      mockDataManager.mockReturnValue({
        getServicesByType: jest.fn().mockResolvedValue([])
      } as any);

      const response = await request(app)
        .post('/api/scoring/recommendations')
        .send({
          weights: validWeights,
          category: 'compute'
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('No services found');
    });
  });

  describe('POST /api/scoring/validate-weights', () => {
    it('should validate correct weights', async () => {
      const response = await request(app)
        .post('/api/scoring/validate-weights')
        .send({ weights: validWeights })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.isValid).toBe(true);
      expect(response.body.data.sum).toBe(100);
    });

    it('should return validation errors for invalid weights', async () => {
      mockScoringEngine.mockImplementation(() => ({
        validateWeights: jest.fn().mockReturnValue({
          isValid: false,
          errors: ['Cost weight must be between 0 and 100']
        })
      } as any));

      const response = await request(app)
        .post('/api/scoring/validate-weights')
        .send({
          weights: { cost: -10, performance: 25, reliability: 25, features: 60 }
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.isValid).toBe(false);
      expect(response.body.data.errors).toContain('Cost weight must be between 0 and 100');
    });
  });

  describe('GET /api/scoring/best/:category', () => {
    it('should return best service in category', async () => {
      const response = await request(app)
        .get('/api/scoring/best/compute')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('bestService');
      expect(response.body.data.category).toBe('compute');
    });

    it('should filter by provider when specified', async () => {
      const response = await request(app)
        .get('/api/scoring/best/compute?provider=AWS')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.provider).toBe('AWS');
    });

    it('should return 400 for invalid category', async () => {
      const response = await request(app)
        .get('/api/scoring/best/invalid-category')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should return 404 when no services found', async () => {
      mockDataManager.mockReturnValue({
        getServicesByType: jest.fn().mockResolvedValue([])
      } as any);

      const response = await request(app)
        .get('/api/scoring/best/compute')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('No services found');
    });

    it('should return 404 when no best service determined', async () => {
      mockScoringEngine.mockImplementation(() => ({
        getBestService: jest.fn().mockReturnValue(null)
      } as any));

      const response = await request(app)
        .get('/api/scoring/best/compute')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('No best service found');
    });
  });
});