// ComparisonResult database model

import { ComparisonResult, Recommendation, ServiceScores } from '../../src/types';

export interface ComparisonResultRow {
  id: string;
  configuration_id: string;
  services: string[]; // Array of service IDs
  scores: any; // JSONB - Record<string, ServiceScores>
  recommendations: any; // JSONB - Recommendation[]
  created_at: Date;
}

export class ComparisonResultModel {
  /**
   * Converts database row to ComparisonResult object
   */
  static fromRow(row: ComparisonResultRow): ComparisonResult {
    return {
      id: row.id,
      configurationId: row.configuration_id,
      services: row.services,
      scores: this.parseScores(row.scores),
      recommendations: this.parseRecommendations(row.recommendations),
      createdAt: row.created_at
    };
  }

  /**
   * Converts ComparisonResult object to database row format
   */
  static toRow(result: ComparisonResult): Omit<ComparisonResultRow, 'created_at'> {
    return {
      id: result.id,
      configuration_id: result.configurationId,
      services: result.services,
      scores: JSON.stringify(result.scores),
      recommendations: JSON.stringify(result.recommendations)
    };
  }

  /**
   * Validates ComparisonResult data structure
   */
  static validate(result: Partial<ComparisonResult>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Required fields
    if (!result.id) errors.push('Comparison result ID is required');
    if (!result.configurationId) errors.push('Configuration ID is required');

    // Validate services array
    if (!result.services || !Array.isArray(result.services)) {
      errors.push('Services must be an array');
    } else {
      if (result.services.length === 0) {
        errors.push('At least one service is required for comparison');
      }
      if (result.services.length > 50) {
        errors.push('Cannot compare more than 50 services at once');
      }
      // Check for duplicate service IDs
      const uniqueServices = new Set(result.services);
      if (uniqueServices.size !== result.services.length) {
        errors.push('Duplicate service IDs are not allowed');
      }
    }

    // Validate scores
    if (!result.scores) {
      errors.push('Scores are required');
    } else {
      const scoresErrors = this.validateScores(result.scores, result.services || []);
      errors.push(...scoresErrors);
    }

    // Validate recommendations
    if (!result.recommendations || !Array.isArray(result.recommendations)) {
      errors.push('Recommendations must be an array');
    } else {
      const recommendationErrors = this.validateRecommendations(result.recommendations);
      errors.push(...recommendationErrors);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validates scores object
   */
  private static validateScores(scores: Record<string, ServiceScores>, serviceIds: string[]): string[] {
    const errors: string[] = [];

    // Check that all services have scores
    serviceIds.forEach(serviceId => {
      if (!scores[serviceId]) {
        errors.push(`Missing scores for service: ${serviceId}`);
      } else {
        const scoreErrors = this.validateServiceScores(scores[serviceId], serviceId);
        errors.push(...scoreErrors);
      }
    });

    // Check for extra scores (scores for services not in the comparison)
    Object.keys(scores).forEach(serviceId => {
      if (!serviceIds.includes(serviceId)) {
        errors.push(`Unexpected scores for service not in comparison: ${serviceId}`);
      }
    });

    return errors;
  }

  /**
   * Validates individual service scores
   */
  private static validateServiceScores(scores: ServiceScores, serviceId: string): string[] {
    const errors: string[] = [];

    const scoreFields = ['cost', 'performance', 'reliability', 'features', 'total'];
    scoreFields.forEach(field => {
      const value = scores[field as keyof ServiceScores];
      if (typeof value !== 'number') {
        errors.push(`${field} score for service ${serviceId} must be a number`);
      } else if (value < 0) {
        errors.push(`${field} score for service ${serviceId} cannot be negative`);
      } else if (field !== 'total' && value > 100) {
        errors.push(`${field} score for service ${serviceId} cannot exceed 100`);
      }
    });

    return errors;
  }

  /**
   * Validates recommendations array
   */
  private static validateRecommendations(recommendations: Recommendation[]): string[] {
    const errors: string[] = [];

    if (recommendations.length === 0) {
      errors.push('At least one recommendation is required');
    }

    if (recommendations.length > 10) {
      errors.push('Cannot have more than 10 recommendations');
    }

    recommendations.forEach((rec, index) => {
      if (!rec.service) {
        errors.push(`Recommendation ${index + 1} is missing service information`);
      }
      
      if (typeof rec.rank !== 'number' || rec.rank < 1) {
        errors.push(`Recommendation ${index + 1} must have a valid rank (positive integer)`);
      }

      if (!rec.reasoning || typeof rec.reasoning !== 'string' || rec.reasoning.trim().length === 0) {
        errors.push(`Recommendation ${index + 1} must have reasoning`);
      }

      if (!Array.isArray(rec.strengths)) {
        errors.push(`Recommendation ${index + 1} strengths must be an array`);
      }

      if (!Array.isArray(rec.weaknesses)) {
        errors.push(`Recommendation ${index + 1} weaknesses must be an array`);
      }
    });

    // Check for duplicate ranks
    const ranks = recommendations.map(r => r.rank);
    const uniqueRanks = new Set(ranks);
    if (uniqueRanks.size !== ranks.length) {
      errors.push('Recommendation ranks must be unique');
    }

    return errors;
  }

  /**
   * Parses scores from database JSON
   */
  private static parseScores(scores: any): Record<string, ServiceScores> {
    if (typeof scores === 'string') {
      scores = JSON.parse(scores);
    }
    return scores as Record<string, ServiceScores>;
  }

  /**
   * Parses recommendations from database JSON
   */
  private static parseRecommendations(recommendations: any): Recommendation[] {
    if (typeof recommendations === 'string') {
      recommendations = JSON.parse(recommendations);
    }
    return recommendations as Recommendation[];
  }

  /**
   * Creates a new comparison result ID
   */
  static generateId(configurationId: string): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    const configPrefix = configurationId.substring(0, 8);
    return `comparison-${configPrefix}-${timestamp}-${random}`;
  }

  /**
   * Validates comparison result for database insertion
   */
  static validateForInsert(result: ComparisonResult): { isValid: boolean; errors: string[] } {
    const validation = this.validate(result);
    
    // Additional checks for database insertion
    if (validation.isValid) {
      // Ensure timestamp is present
      if (!result.createdAt) {
        result.createdAt = new Date();
      }
    }

    return validation;
  }

  /**
   * Sanitizes comparison result data for safe database storage
   */
  static sanitize(result: ComparisonResult): ComparisonResult {
    return {
      ...result,
      services: [...new Set(result.services)], // Remove duplicates
      recommendations: result.recommendations.map(rec => ({
        ...rec,
        reasoning: rec.reasoning.trim(),
        strengths: rec.strengths.map(s => s.trim()).filter(s => s.length > 0),
        weaknesses: rec.weaknesses.map(w => w.trim()).filter(w => w.length > 0)
      })),
      createdAt: result.createdAt || new Date()
    };
  }

  /**
   * Gets top N recommendations from comparison result
   */
  static getTopRecommendations(result: ComparisonResult, count: number = 3): Recommendation[] {
    return result.recommendations
      .sort((a, b) => a.rank - b.rank)
      .slice(0, count);
  }

  /**
   * Calculates summary statistics from comparison result
   */
  static calculateSummary(result: ComparisonResult): {
    totalServices: number;
    averageScores: ServiceScores;
    bestService: string;
    worstService: string;
    scoreRange: {
      min: number;
      max: number;
      spread: number;
    };
  } {
    const scores = Object.values(result.scores);
    const totalServices = scores.length;

    if (totalServices === 0) {
      throw new Error('No services in comparison result');
    }

    // Calculate average scores
    const averageScores: ServiceScores = {
      cost: scores.reduce((sum, s) => sum + s.cost, 0) / totalServices,
      performance: scores.reduce((sum, s) => sum + s.performance, 0) / totalServices,
      reliability: scores.reduce((sum, s) => sum + s.reliability, 0) / totalServices,
      features: scores.reduce((sum, s) => sum + s.features, 0) / totalServices,
      total: scores.reduce((sum, s) => sum + s.total, 0) / totalServices
    };

    // Round to 2 decimal places
    Object.keys(averageScores).forEach(key => {
      averageScores[key as keyof ServiceScores] = Math.round(averageScores[key as keyof ServiceScores] * 100) / 100;
    });

    // Find best and worst services
    const serviceEntries = Object.entries(result.scores);
    const bestEntry = serviceEntries.reduce((best, current) => 
      current[1].total > best[1].total ? current : best
    );
    const worstEntry = serviceEntries.reduce((worst, current) => 
      current[1].total < worst[1].total ? current : worst
    );

    // Calculate score range
    const totalScores = scores.map(s => s.total);
    const minScore = Math.min(...totalScores);
    const maxScore = Math.max(...totalScores);

    return {
      totalServices,
      averageScores,
      bestService: bestEntry[0],
      worstService: worstEntry[0],
      scoreRange: {
        min: minScore,
        max: maxScore,
        spread: maxScore - minScore
      }
    };
  }
}