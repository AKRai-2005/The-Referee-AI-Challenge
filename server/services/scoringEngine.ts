// Scoring Engine service implementation

import { CloudService, ScoringWeights, ServiceScores, RankedService } from '../../src/types';
import { ScoringEngine } from '../types/interfaces';
import {
  calculateServiceScore,
  normalizeMetrics,
  rankServices,
  validateWeights
} from '../../src/utils/scoring';

export class ScoringEngineService implements ScoringEngine {
  /**
   * Calculates weighted scores for a single service
   */
  calculateServiceScore(service: CloudService, weights: ScoringWeights): ServiceScores {
    // Validate weights first
    const validation = validateWeights(weights);
    if (!validation.isValid) {
      throw new Error(`Invalid weights: ${validation.errors.join(', ')}`);
    }
    
    // For single service scoring, we need to provide context of other services
    // In practice, this would come from the database or cache
    // For now, we'll calculate with just this service (scores will be 50/100)
    return calculateServiceScore(service, [service], weights);
  }

  /**
   * Calculates scores for a service within the context of other services
   */
  calculateServiceScoreWithContext(
    service: CloudService, 
    allServices: CloudService[], 
    weights: ScoringWeights
  ): ServiceScores {
    const validation = validateWeights(weights);
    if (!validation.isValid) {
      throw new Error(`Invalid weights: ${validation.errors.join(', ')}`);
    }
    
    return calculateServiceScore(service, allServices, weights);
  }

  /**
   * Normalizes metrics across all services for fair comparison
   */
  normalizeMetrics(services: CloudService[]): CloudService[] {
    if (!services || services.length === 0) {
      return [];
    }
    
    return normalizeMetrics(services);
  }

  /**
   * Ranks services by their weighted total score
   */
  rankServices(services: CloudService[], weights: ScoringWeights): RankedService[] {
    const validation = validateWeights(weights);
    if (!validation.isValid) {
      throw new Error(`Invalid weights: ${validation.errors.join(', ')}`);
    }
    
    if (!services || services.length === 0) {
      return [];
    }
    
    return rankServices(services, weights);
  }

  /**
   * Validates scoring weights
   */
  validateWeights(weights: ScoringWeights): { isValid: boolean; errors: string[] } {
    return validateWeights(weights);
  }

  /**
   * Calculates scores for multiple services efficiently
   */
  calculateMultipleServiceScores(
    services: CloudService[], 
    weights: ScoringWeights
  ): Array<{ service: CloudService; scores: ServiceScores }> {
    const validation = validateWeights(weights);
    if (!validation.isValid) {
      throw new Error(`Invalid weights: ${validation.errors.join(', ')}`);
    }
    
    if (!services || services.length === 0) {
      return [];
    }
    
    const normalizedServices = normalizeMetrics(services);
    
    return normalizedServices.map(service => ({
      service,
      scores: calculateServiceScore(service, normalizedServices, weights)
    }));
  }

  /**
   * Gets the best service based on weighted scoring
   */
  getBestService(services: CloudService[], weights: ScoringWeights): RankedService | null {
    const rankedServices = this.rankServices(services, weights);
    return rankedServices.length > 0 ? rankedServices[0] : null;
  }

  /**
   * Gets top N services based on weighted scoring
   */
  getTopServices(
    services: CloudService[], 
    weights: ScoringWeights, 
    count: number = 3
  ): RankedService[] {
    const rankedServices = this.rankServices(services, weights);
    return rankedServices.slice(0, count);
  }

  /**
   * Compares two services and returns the winner with explanation
   */
  compareServices(
    serviceA: CloudService,
    serviceB: CloudService,
    weights: ScoringWeights
  ): {
    winner: CloudService;
    loser: CloudService;
    scoreDifference: number;
    breakdown: {
      cost: { winner: number; loser: number };
      performance: { winner: number; loser: number };
      reliability: { winner: number; loser: number };
      features: { winner: number; loser: number };
    };
  } {
    const services = [serviceA, serviceB];
    const scoresA = calculateServiceScore(serviceA, services, weights);
    const scoresB = calculateServiceScore(serviceB, services, weights);
    
    const isAWinner = scoresA.total >= scoresB.total;
    
    return {
      winner: isAWinner ? serviceA : serviceB,
      loser: isAWinner ? serviceB : serviceA,
      scoreDifference: Math.abs(scoresA.total - scoresB.total),
      breakdown: {
        cost: { 
          winner: isAWinner ? scoresA.cost : scoresB.cost,
          loser: isAWinner ? scoresB.cost : scoresA.cost
        },
        performance: { 
          winner: isAWinner ? scoresA.performance : scoresB.performance,
          loser: isAWinner ? scoresB.performance : scoresA.performance
        },
        reliability: { 
          winner: isAWinner ? scoresA.reliability : scoresB.reliability,
          loser: isAWinner ? scoresB.reliability : scoresA.reliability
        },
        features: { 
          winner: isAWinner ? scoresA.features : scoresB.features,
          loser: isAWinner ? scoresB.features : scoresA.features
        }
      }
    };
  }
}