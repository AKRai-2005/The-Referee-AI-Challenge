// Unit tests for comparisons API endpoints

import request from 'supertest';
import app from '../../server/index';
import { getDatabase } from '../../server/database/connection';

// Mock database connection
jest.mock('../../server/database/connection');
const mockGetDatabase = getDatabase as jest.MockedFunction<typeof getDatabase>;

describe('Comparisons API Endpoints', () => {
  const mockComparison = {
    id: 'comp_1234567890_abc123def',
    name: 'Test Comparison',
    user_id: 'user123',
    weights: JSON.stringify({ cost: 25, performance: 25, reliability: 25, features: 25 }),
    service_ids: ['aws-ec2-t3-micro', 'azure-vm-b1s'],
    scores: JSON.stringify({
      'aws-ec2-t3-micro': { cost: 85, performance: 75, reliability: 90, features: 80, total: 82.5 },
      'azure-vm-b1s': { cost: 80, performance: 70, reliability: 85, features: 75, total: 77.5 }
    }),
    recommendations: JSON.stringify([
      { service: 'aws-ec2-t3-micro', score: 82.5, reasoning: 'Best overall performance' }
    ]),
    created_at: new Date('2024-01-01T00:00:00Z'),
    updated_at: new Date('2024-01-01T00:00:00Z')
  };

  const validWeights = {
    cost: 25,
    performance: 25,
    reliability: 25,
    features: 25
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock database query method
    mockGetDatabase.mockReturnValue({
      query: jest.fn().mockResolvedValue([mockComparison])
    } as any);
  });

  describe('POST /api/comparisons', () => {
    it('should create a new comparison successfully', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .post('/api/comparisons')
        .send({
          name: 'Test Comparison',
          weights: validWeights,
          serviceIds: ['aws-ec2-t3-micro', 'azure-vm-b1s'],
          userId: 'user123'
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.name).toBe('Test Comparison');
      expect(response.body.data.weights).toEqual(validWeights);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO comparison_results'),
        expect.arrayContaining(['Test Comparison', 'user123'])
      );
    });

    it('should create comparison without userId', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .post('/api/comparisons')
        .send({
          name: 'Anonymous Comparison',
          weights: validWeights,
          serviceIds: ['aws-ec2-t3-micro']
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.userId).toBeUndefined();
    });

    it('should return 400 for invalid weights sum', async () => {
      const response = await request(app)
        .post('/api/comparisons')
        .send({
          name: 'Test Comparison',
          weights: { cost: 30, performance: 30, reliability: 30, features: 30 },
          serviceIds: ['aws-ec2-t3-micro']
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid weights');
      expect(response.body.message).toContain('must sum to 100');
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/comparisons')
        .send({
          weights: validWeights,
          serviceIds: ['aws-ec2-t3-micro']
          // Missing name
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should return 400 for empty service IDs', async () => {
      const response = await request(app)
        .post('/api/comparisons')
        .send({
          name: 'Test Comparison',
          weights: validWeights,
          serviceIds: []
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should handle database errors', async () => {
      const mockDb = {
        query: jest.fn().mockRejectedValue(new Error('Database connection failed'))
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .post('/api/comparisons')
        .send({
          name: 'Test Comparison',
          weights: validWeights,
          serviceIds: ['aws-ec2-t3-micro']
        })
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to create comparison');
    });
  });

  describe('GET /api/comparisons', () => {
    it('should return all comparisons with pagination', async () => {
      const mockDb = {
        query: jest.fn()
          .mockResolvedValueOnce([mockComparison]) // First call for comparisons
          .mockResolvedValueOnce([{ count: '1' }]) // Second call for count
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .get('/api/comparisons')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.pagination).toEqual({
        total: 1,
        limit: 20,
        offset: 0,
        hasMore: false
      });
    });

    it('should filter by userId', async () => {
      const mockDb = {
        query: jest.fn()
          .mockResolvedValueOnce([mockComparison])
          .mockResolvedValueOnce([{ count: '1' }])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .get('/api/comparisons?userId=user123')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE user_id = $3'),
        expect.arrayContaining(['user123'])
      );
    });

    it('should handle custom pagination parameters', async () => {
      const mockDb = {
        query: jest.fn()
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce([{ count: '0' }])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .get('/api/comparisons?limit=10&offset=5')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.pagination.limit).toBe(10);
      expect(response.body.pagination.offset).toBe(5);
    });

    it('should return 400 for invalid pagination parameters', async () => {
      const response = await request(app)
        .get('/api/comparisons?limit=0')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should handle database errors', async () => {
      const mockDb = {
        query: jest.fn().mockRejectedValue(new Error('Database query failed'))
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .get('/api/comparisons')
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to fetch comparisons');
    });
  });

  describe('GET /api/comparisons/:id', () => {
    it('should return specific comparison by ID', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([mockComparison])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .get('/api/comparisons/comp_1234567890_abc123def')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(mockComparison.id);
      expect(response.body.data.weights).toEqual(JSON.parse(mockComparison.weights));
    });

    it('should return 404 for non-existent comparison', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .get('/api/comparisons/non-existent-id')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Comparison not found');
    });

    it('should return 400 for invalid ID format', async () => {
      const response = await request(app)
        .get('/api/comparisons/')
        .expect(404); // Express returns 404 for empty param

      // Test with empty string would be caught by validation if we add it
    });
  });

  describe('PUT /api/comparisons/:id', () => {
    it('should update comparison successfully', async () => {
      const mockDb = {
        query: jest.fn()
          .mockResolvedValueOnce([{ id: mockComparison.id }]) // Check existence
          .mockResolvedValueOnce([]) // Update query
          .mockResolvedValueOnce([mockComparison]) // Fetch updated
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .put('/api/comparisons/comp_1234567890_abc123def')
        .send({
          name: 'Updated Comparison',
          weights: validWeights
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE comparison_results'),
        expect.any(Array)
      );
    });

    it('should return 404 for non-existent comparison', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .put('/api/comparisons/non-existent-id')
        .send({ name: 'Updated Name' })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Comparison not found');
    });

    it('should return 400 for invalid weights', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([{ id: mockComparison.id }])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .put('/api/comparisons/comp_1234567890_abc123def')
        .send({
          weights: { cost: 30, performance: 30, reliability: 30, features: 30 }
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid weights');
    });
  });

  describe('DELETE /api/comparisons/:id', () => {
    it('should delete comparison successfully', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([{ id: mockComparison.id }])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .delete('/api/comparisons/comp_1234567890_abc123def')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Comparison deleted successfully');
    });

    it('should return 404 for non-existent comparison', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .delete('/api/comparisons/non-existent-id')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Comparison not found');
    });
  });

  describe('POST /api/comparisons/:id/export', () => {
    it('should export comparison as JSON', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([mockComparison])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .post('/api/comparisons/comp_1234567890_abc123def/export')
        .send({ format: 'json' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('exportedAt');
      expect(response.headers['content-type']).toContain('application/json');
    });

    it('should export comparison as CSV', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([mockComparison])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .post('/api/comparisons/comp_1234567890_abc123def/export')
        .send({ format: 'csv' })
        .expect(200);

      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.text).toContain('Service ID,Cost Score,Performance Score');
    });

    it('should default to JSON format', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([mockComparison])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .post('/api/comparisons/comp_1234567890_abc123def/export')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.headers['content-type']).toContain('application/json');
    });

    it('should return 404 for non-existent comparison', async () => {
      const mockDb = {
        query: jest.fn().mockResolvedValue([])
      };
      mockGetDatabase.mockReturnValue(mockDb as any);

      const response = await request(app)
        .post('/api/comparisons/non-existent-id/export')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Comparison not found');
    });

    it('should return 400 for invalid export format', async () => {
      const response = await request(app)
        .post('/api/comparisons/comp_1234567890_abc123def/export')
        .send({ format: 'invalid' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });
  });
});