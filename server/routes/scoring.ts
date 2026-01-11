// Scoring and comparison API routes

import { Router, Request, Response } from 'express';
import { ScoringWeights, CloudService } from '../../src/types';
import { ScoringEngineService } from '../services/scoringEngine';
import { getDataManager } from '../services/dataManager';
import { validateRequest, handleAsyncRoute } from '../middleware/validation';
import { body, param, query } from 'express-validator';

const router = Router();

/**
 * POST /api/scoring/calculate
 * Calculate scores for services with given weights
 */
router.post('/calculate',
  body('weights').isObject(),
  body('weights.cost').isFloat({ min: 0, max: 100 }),
  body('weights.performance').isFloat({ min: 0, max: 100 }),
  body('weights.reliability').isFloat({ min: 0, max: 100 }),
  body('weights.features').isFloat({ min: 0, max: 100 }),
  body('serviceIds').isArray().notEmpty(),
  body('serviceIds.*').isString(),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { weights, serviceIds } = req.body;

    try {
      // Get service instances
      const scoringEngine = new ScoringEngineService();
      const dataManager = getDataManager();

      // Validate weights sum to 100
      const weightSum = Object.values(weights).reduce((sum: number, weight: any) => sum + weight, 0);
      if (Math.abs(weightSum - 100) > 0.01) {
        return res.status(400).json({
          success: false,
          error: 'Invalid weights',
          message: `Weights must sum to 100, got ${weightSum}`
        });
      }

      // Get all services to provide context for scoring
      const allServices = await dataManager.getAllServices();
      
      // Filter to requested services
      const requestedServices = allServices.filter(service => 
        serviceIds.includes(service.id)
      );

      if (requestedServices.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'No services found',
          message: 'None of the requested service IDs were found'
        });
      }

      // Calculate scores for each service
      const scoredServices = scoringEngine.calculateMultipleServiceScores(
        requestedServices,
        weights as ScoringWeights
      );

      // Rank the services
      const rankedServices = scoringEngine.rankServices(requestedServices, weights as ScoringWeights);

      res.json({
        success: true,
        data: {
          services: scoredServices,
          rankings: rankedServices,
          weights,
          totalServices: scoredServices.length
        }
      });
    } catch (error) {
      console.error('Error calculating scores:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to calculate scores',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * POST /api/scoring/compare
 * Compare two specific services
 */
router.post('/compare',
  body('weights').isObject(),
  body('weights.cost').isFloat({ min: 0, max: 100 }),
  body('weights.performance').isFloat({ min: 0, max: 100 }),
  body('weights.reliability').isFloat({ min: 0, max: 100 }),
  body('weights.features').isFloat({ min: 0, max: 100 }),
  body('serviceAId').isString().notEmpty(),
  body('serviceBId').isString().notEmpty(),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { weights, serviceAId, serviceBId } = req.body;

    try {
      // Get service instances
      const scoringEngine = new ScoringEngineService();
      const dataManager = getDataManager();

      // Validate weights
      const validation = scoringEngine.validateWeights(weights);
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          error: 'Invalid weights',
          message: validation.errors.join(', ')
        });
      }

      // Get services
      const allServices = await dataManager.getAllServices();
      const serviceA = allServices.find(s => s.id === serviceAId);
      const serviceB = allServices.find(s => s.id === serviceBId);

      if (!serviceA || !serviceB) {
        return res.status(404).json({
          success: false,
          error: 'Service not found',
          message: `One or both services not found: ${serviceAId}, ${serviceBId}`
        });
      }

      // Compare services
      const comparison = scoringEngine.compareServices(serviceA, serviceB, weights);

      res.json({
        success: true,
        data: {
          comparison,
          serviceA: {
            id: serviceA.id,
            name: serviceA.name,
            provider: serviceA.provider
          },
          serviceB: {
            id: serviceB.id,
            name: serviceB.name,
            provider: serviceB.provider
          },
          weights
        }
      });
    } catch (error) {
      console.error('Error comparing services:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to compare services',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * POST /api/scoring/recommendations
 * Get top N service recommendations
 */
router.post('/recommendations',
  body('weights').isObject(),
  body('weights.cost').isFloat({ min: 0, max: 100 }),
  body('weights.performance').isFloat({ min: 0, max: 100 }),
  body('weights.reliability').isFloat({ min: 0, max: 100 }),
  body('weights.features').isFloat({ min: 0, max: 100 }),
  body('category').optional().isIn(['compute', 'storage', 'database']),
  body('provider').optional().isIn(['AWS', 'Azure', 'GCP']),
  body('count').optional().isInt({ min: 1, max: 10 }),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { weights, category, provider, count = 3 } = req.body;

    try {
      // Get service instances
      const scoringEngine = new ScoringEngineService();
      const dataManager = getDataManager();

      // Validate weights
      const validation = scoringEngine.validateWeights(weights);
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          error: 'Invalid weights',
          message: validation.errors.join(', ')
        });
      }

      // Get services based on filters
      let services;
      if (category) {
        services = await dataManager.getServicesByType(category);
      } else {
        services = await dataManager.getAllServices();
      }

      // Filter by provider if specified
      if (provider) {
        services = services.filter(service => service.provider === provider);
      }

      if (services.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'No services found',
          message: 'No services match the specified criteria'
        });
      }

      // Get top recommendations
      const recommendations = scoringEngine.getTopServices(services, weights, count);

      res.json({
        success: true,
        data: {
          recommendations,
          filters: { category, provider },
          weights,
          totalServicesEvaluated: services.length
        }
      });
    } catch (error) {
      console.error('Error getting recommendations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get recommendations',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * POST /api/scoring/validate-weights
 * Validate scoring weights
 */
router.post('/validate-weights',
  body('weights').isObject(),
  body('weights.cost').isFloat({ min: 0, max: 100 }),
  body('weights.performance').isFloat({ min: 0, max: 100 }),
  body('weights.reliability').isFloat({ min: 0, max: 100 }),
  body('weights.features').isFloat({ min: 0, max: 100 }),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { weights } = req.body;

    try {
      const scoringEngine = new ScoringEngineService();
      const validation = scoringEngine.validateWeights(weights);

      res.json({
        success: true,
        data: {
          isValid: validation.isValid,
          errors: validation.errors,
          weights,
          sum: Object.values(weights).reduce((sum: number, weight: any) => sum + weight, 0)
        }
      });
    } catch (error) {
      console.error('Error validating weights:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to validate weights',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * GET /api/scoring/best/:category
 * Get the best service in a category with default weights
 */
router.get('/best/:category',
  param('category').isIn(['compute', 'storage', 'database']),
  query('provider').optional().isIn(['AWS', 'Azure', 'GCP']),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { category } = req.params;
    const { provider } = req.query;

    try {
      // Get service instances
      const scoringEngine = new ScoringEngineService();
      const dataManager = getDataManager();

      // Use default balanced weights
      const defaultWeights: ScoringWeights = {
        cost: 25,
        performance: 25,
        reliability: 25,
        features: 25
      };

      // Get services
      let services = await dataManager.getServicesByType(category as any);

      // Filter by provider if specified
      if (provider) {
        services = services.filter(service => service.provider === provider);
      }

      if (services.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'No services found',
          message: `No ${category} services found${provider ? ` for ${provider}` : ''}`
        });
      }

      // Get best service
      const bestService = scoringEngine.getBestService(services, defaultWeights);

      if (!bestService) {
        return res.status(404).json({
          success: false,
          error: 'No best service found',
          message: 'Unable to determine best service'
        });
      }

      res.json({
        success: true,
        data: {
          bestService,
          category,
          provider: provider || 'all',
          weights: defaultWeights,
          totalServicesEvaluated: services.length
        }
      });
    } catch (error) {
      console.error('Error getting best service:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get best service',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

export default router;