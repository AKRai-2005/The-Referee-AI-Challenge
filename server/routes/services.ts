// Service data API routes

import { Router, Request, Response } from 'express';
import { CloudProvider, ServiceCategory } from '../../src/types';
import { getDataManager } from '../services/dataManager';
import { validateRequest, handleAsyncRoute } from '../middleware/validation';
import { body, param, query } from 'express-validator';

const router = Router();

/**
 * GET /api/services/cache/stats
 * Get cache statistics
 */
router.get('/cache/stats',
  handleAsyncRoute(async (req: Request, res: Response) => {
    try {
      const dataManager = getDataManager();
      const stats = dataManager.getCacheStats();
      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error getting cache stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get cache statistics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * POST /api/services/refresh
 * Refresh service data cache
 */
router.post('/refresh',
  body('provider').optional().isIn(['AWS', 'Azure', 'GCP']),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { provider } = req.body;

    try {
      const dataManager = getDataManager();
      if (provider) {
        // Refresh specific provider
        await dataManager.fetchServiceData(provider as CloudProvider);
        res.json({
          success: true,
          message: `${provider} service data refreshed successfully`,
          provider
        });
      } else {
        // Refresh all providers
        await dataManager.refreshCache();
        res.json({
          success: true,
          message: 'All service data refreshed successfully'
        });
      }
    } catch (error) {
      console.error('Error refreshing service data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to refresh service data',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * GET /api/services
 * Get all services with optional filtering
 */
router.get('/', 
  query('provider').optional().isIn(['AWS', 'Azure', 'GCP']),
  query('category').optional().isIn(['compute', 'storage', 'database']),
  query('region').optional().isString(),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { provider, category, region } = req.query;

    try {
      const dataManager = getDataManager();
      let services;

      if (category) {
        services = await dataManager.getServicesByType(category as ServiceCategory);
      } else {
        services = await dataManager.getAllServices();
      }

      // Filter by provider if specified
      if (provider) {
        services = services.filter(service => service.provider === provider);
      }

      // Filter by region if specified
      if (region) {
        services = services.filter(service => 
          service.availability.regions.includes(region as string)
        );
      }

      res.json({
        success: true,
        data: services,
        count: services.length,
        filters: { provider, category, region }
      });
    } catch (error) {
      console.error('Error fetching services:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch services',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * GET /api/services/:provider
 * Get services from a specific provider
 */
router.get('/:provider',
  param('provider').isIn(['AWS', 'Azure', 'GCP']),
  query('category').optional().isIn(['compute', 'storage', 'database']),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { provider } = req.params;
    const { category } = req.query;

    try {
      const dataManager = getDataManager();
      let services;

      if (category) {
        services = await dataManager.getServicesByProviderAndType(
          provider as CloudProvider, 
          category as ServiceCategory
        );
      } else {
        const serviceData = await dataManager.fetchServiceData(provider as CloudProvider);
        services = serviceData; // Convert if needed
      }

      res.json({
        success: true,
        data: services,
        count: services.length,
        provider,
        category: category || 'all'
      });
    } catch (error) {
      console.error(`Error fetching ${provider} services:`, error);
      res.status(500).json({
        success: false,
        error: `Failed to fetch ${provider} services`,
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * GET /api/services/:provider/:category
 * Get services from a specific provider and category
 */
router.get('/:provider/:category',
  param('provider').isIn(['AWS', 'Azure', 'GCP']),
  param('category').isIn(['compute', 'storage', 'database']),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { provider, category } = req.params;

    try {
      const dataManager = getDataManager();
      const services = await dataManager.getServicesByProviderAndType(
        provider as CloudProvider,
        category as ServiceCategory
      );

      res.json({
        success: true,
        data: services,
        count: services.length,
        provider,
        category
      });
    } catch (error) {
      console.error(`Error fetching ${provider} ${category} services:`, error);
      res.status(500).json({
        success: false,
        error: `Failed to fetch ${provider} ${category} services`,
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

export default router;