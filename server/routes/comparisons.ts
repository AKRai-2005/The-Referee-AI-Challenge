// Comparison management API routes

import { Router, Request, Response } from 'express';
import { ScoringWeights } from '../../src/types';
import { validateRequest, handleAsyncRoute } from '../middleware/validation';
import { body, param, query } from 'express-validator';
import { getDatabase } from '../database/connection';

const router = Router();
const db = getDatabase();

/**
 * POST /api/comparisons
 * Create a new comparison
 */
router.post('/',
  body('name').isString().notEmpty().isLength({ max: 255 }),
  body('weights').isObject(),
  body('weights.cost').isFloat({ min: 0, max: 100 }),
  body('weights.performance').isFloat({ min: 0, max: 100 }),
  body('weights.reliability').isFloat({ min: 0, max: 100 }),
  body('weights.features').isFloat({ min: 0, max: 100 }),
  body('serviceIds').isArray().notEmpty(),
  body('serviceIds.*').isString(),
  body('userId').optional().isString(),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { name, weights, serviceIds, userId } = req.body;

    try {
      // Validate weights sum to 100
      const weightSum = Object.values(weights).reduce((sum: number, weight: any) => sum + weight, 0);
      if (Math.abs(weightSum - 100) > 0.01) {
        return res.status(400).json({
          success: false,
          error: 'Invalid weights',
          message: `Weights must sum to 100, got ${weightSum}`
        });
      }

      // Create comparison record
      const comparisonId = `comp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      await db.query(`
        INSERT INTO comparison_results (
          id, name, user_id, weights, service_ids, created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())
      `, [
        comparisonId,
        name,
        userId || null,
        JSON.stringify(weights),
        serviceIds
      ]);

      res.status(201).json({
        success: true,
        data: {
          id: comparisonId,
          name,
          weights,
          serviceIds,
          userId,
          createdAt: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error creating comparison:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create comparison',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * GET /api/comparisons
 * Get all comparisons with optional filtering
 */
router.get('/',
  query('userId').optional().isString(),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 }),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { userId, limit = 20, offset = 0 } = req.query;

    try {
      let whereClause = '';
      let params: any[] = [limit, offset];
      
      if (userId) {
        whereClause = 'WHERE user_id = $3';
        params.push(userId);
      }

      const comparisons = await db.query<{
        id: string;
        name: string;
        user_id: string;
        weights: string;
        service_ids: string[];
        created_at: Date;
        updated_at: Date;
      }>(`
        SELECT id, name, user_id, weights, service_ids, created_at, updated_at
        FROM comparison_results 
        ${whereClause}
        ORDER BY created_at DESC 
        LIMIT $1 OFFSET $2
      `, params);

      const totalCount = await db.query<{ count: string }>(`
        SELECT COUNT(*) as count FROM comparison_results ${whereClause}
      `, userId ? [userId] : []);

      const formattedComparisons = comparisons.map(comp => ({
        id: comp.id,
        name: comp.name,
        userId: comp.user_id,
        weights: JSON.parse(comp.weights),
        serviceIds: comp.service_ids,
        createdAt: comp.created_at,
        updatedAt: comp.updated_at
      }));

      res.json({
        success: true,
        data: formattedComparisons,
        pagination: {
          total: parseInt(totalCount[0].count),
          limit: Number(limit),
          offset: Number(offset),
          hasMore: parseInt(totalCount[0].count) > Number(offset) + Number(limit)
        }
      });
    } catch (error) {
      console.error('Error fetching comparisons:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch comparisons',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * GET /api/comparisons/:id
 * Get a specific comparison by ID
 */
router.get('/:id',
  param('id').isString().notEmpty(),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
      const comparison = await db.query<{
        id: string;
        name: string;
        user_id: string;
        weights: string;
        service_ids: string[];
        scores: string;
        recommendations: string;
        created_at: Date;
        updated_at: Date;
      }>(`
        SELECT * FROM comparison_results WHERE id = $1
      `, [id]);

      if (comparison.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Comparison not found',
          message: `No comparison found with ID: ${id}`
        });
      }

      const comp = comparison[0];
      const formattedComparison = {
        id: comp.id,
        name: comp.name,
        userId: comp.user_id,
        weights: JSON.parse(comp.weights),
        serviceIds: comp.service_ids,
        scores: comp.scores ? JSON.parse(comp.scores) : null,
        recommendations: comp.recommendations ? JSON.parse(comp.recommendations) : null,
        createdAt: comp.created_at,
        updatedAt: comp.updated_at
      };

      res.json({
        success: true,
        data: formattedComparison
      });
    } catch (error) {
      console.error('Error fetching comparison:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch comparison',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * PUT /api/comparisons/:id
 * Update a comparison
 */
router.put('/:id',
  param('id').isString().notEmpty(),
  body('name').optional().isString().isLength({ max: 255 }),
  body('weights').optional().isObject(),
  body('serviceIds').optional().isArray(),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { name, weights, serviceIds } = req.body;

    try {
      // Check if comparison exists
      const existing = await db.query(`
        SELECT id FROM comparison_results WHERE id = $1
      `, [id]);

      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Comparison not found',
          message: `No comparison found with ID: ${id}`
        });
      }

      // Validate weights if provided
      if (weights) {
        const weightSum = Object.values(weights).reduce((sum: number, weight: any) => sum + weight, 0);
        if (Math.abs(weightSum - 100) > 0.01) {
          return res.status(400).json({
            success: false,
            error: 'Invalid weights',
            message: `Weights must sum to 100, got ${weightSum}`
          });
        }
      }

      // Build update query dynamically
      const updates: string[] = [];
      const params: any[] = [];
      let paramIndex = 1;

      if (name !== undefined) {
        updates.push(`name = $${paramIndex++}`);
        params.push(name);
      }

      if (weights !== undefined) {
        updates.push(`weights = $${paramIndex++}`);
        params.push(JSON.stringify(weights));
      }

      if (serviceIds !== undefined) {
        updates.push(`service_ids = $${paramIndex++}`);
        params.push(serviceIds);
      }

      updates.push(`updated_at = NOW()`);
      params.push(id);

      await db.query(`
        UPDATE comparison_results 
        SET ${updates.join(', ')}
        WHERE id = $${paramIndex}
      `, params);

      // Fetch updated comparison
      const updated = await db.query<{
        id: string;
        name: string;
        user_id: string;
        weights: string;
        service_ids: string[];
        created_at: Date;
        updated_at: Date;
      }>(`
        SELECT id, name, user_id, weights, service_ids, created_at, updated_at
        FROM comparison_results WHERE id = $1
      `, [id]);

      const comp = updated[0];
      res.json({
        success: true,
        data: {
          id: comp.id,
          name: comp.name,
          userId: comp.user_id,
          weights: JSON.parse(comp.weights),
          serviceIds: comp.service_ids,
          createdAt: comp.created_at,
          updatedAt: comp.updated_at
        }
      });
    } catch (error) {
      console.error('Error updating comparison:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update comparison',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * DELETE /api/comparisons/:id
 * Delete a comparison
 */
router.delete('/:id',
  param('id').isString().notEmpty(),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
      const result = await db.query(`
        DELETE FROM comparison_results WHERE id = $1
      `, [id]);

      if (result.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Comparison not found',
          message: `No comparison found with ID: ${id}`
        });
      }

      res.json({
        success: true,
        message: 'Comparison deleted successfully',
        id
      });
    } catch (error) {
      console.error('Error deleting comparison:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete comparison',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * POST /api/comparisons/:id/export
 * Export comparison results
 */
router.post('/:id/export',
  param('id').isString().notEmpty(),
  body('format').optional().isIn(['json', 'csv']),
  validateRequest,
  handleAsyncRoute(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { format = 'json' } = req.body;

    try {
      const comparison = await db.query<{
        id: string;
        name: string;
        weights: string;
        service_ids: string[];
        scores: string;
        recommendations: string;
        created_at: Date;
      }>(`
        SELECT id, name, weights, service_ids, scores, recommendations, created_at
        FROM comparison_results WHERE id = $1
      `, [id]);

      if (comparison.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Comparison not found',
          message: `No comparison found with ID: ${id}`
        });
      }

      const comp = comparison[0];
      const exportData = {
        id: comp.id,
        name: comp.name,
        weights: JSON.parse(comp.weights),
        serviceIds: comp.service_ids,
        scores: comp.scores ? JSON.parse(comp.scores) : null,
        recommendations: comp.recommendations ? JSON.parse(comp.recommendations) : null,
        createdAt: comp.created_at,
        exportedAt: new Date().toISOString()
      };

      if (format === 'csv') {
        // Convert to CSV format
        const csvHeader = 'Service ID,Cost Score,Performance Score,Reliability Score,Features Score,Total Score\n';
        let csvContent = csvHeader;
        
        if (exportData.scores) {
          Object.entries(exportData.scores).forEach(([serviceId, scores]: [string, any]) => {
            csvContent += `${serviceId},${scores.cost},${scores.performance},${scores.reliability},${scores.features},${scores.total}\n`;
          });
        }

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="comparison-${id}.csv"`);
        res.send(csvContent);
      } else {
        // JSON format
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="comparison-${id}.json"`);
        res.json({
          success: true,
          data: exportData
        });
      }
    } catch (error) {
      console.error('Error exporting comparison:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to export comparison',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

export default router;