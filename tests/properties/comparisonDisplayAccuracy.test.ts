/**
 * Property-Based Tests for Comparison Display Accuracy
 * 
 * **Feature: cloud-service-comparison, Property 6: Comparison Display Accuracy**
 * 
 * Tests the property: "For any set of services and scoring weights, the comparison 
 * display must accurately reflect the calculated scores, maintain consistent ranking 
 * order, and provide correct export data without data loss or corruption."
 * 
 * **Validates: Requirements 5.1, 5.2, 5.3, 5.5**
 */

import * as fc from 'fast-check';
import { CloudService, ScoringWeights, ServiceScores } from '../../src/types';

// Mock comparison display functions to test accuracy logic
interface ComparisonDisplayData {
  services: Array<{
    service: CloudService;
    calculatedScores: ServiceScores;
    displayRank: number;
  }>;
  exportData: {
    timestamp: string;
    weights: ScoringWeights;
    services: Array<{
      name: string;
      provider: string;
      scores: ServiceScores;
    }>;
  };
}

class MockComparisonDisplay {
  private weights: ScoringWeights;

  constructor(weights: ScoringWeights) {
    this.weights = weights;
  }

  // Calculate weighted score for a service
  calculateScore(service: CloudService): ServiceScores {
    const baseScores = service.scores || {
      cost: 0,
      performance: 0,
      reliability: 0,
      features: 0,
      total: 0
    };
    
    // Check for NaN values and replace with 0
    const safeCost = isNaN(baseScores.cost) ? 0 : baseScores.cost;
    const safePerformance = isNaN(baseScores.performance) ? 0 : baseScores.performance;
    const safeReliability = isNaN(baseScores.reliability) ? 0 : baseScores.reliability;
    const safeFeatures = isNaN(baseScores.features) ? 0 : baseScores.features;
    
    // Calculate weighted total
    const total = (
      (safeCost * this.weights.cost / 100) +
      (safePerformance * this.weights.performance / 100) +
      (safeReliability * this.weights.reliability / 100) +
      (safeFeatures * this.weights.features / 100)
    );

    return {
      cost: safeCost,
      performance: safePerformance,
      reliability: safeReliability,
      features: safeFeatures,
      total: isNaN(total) ? 0 : Math.round(total * 100) / 100 // Round to 2 decimal places
    };
  }

  // Generate comparison display data
  generateDisplayData(services: CloudService[]): ComparisonDisplayData {
    // Calculate scores for all services
    const servicesWithScores = services.map(service => ({
      service,
      calculatedScores: this.calculateScore(service),
      displayRank: 0 // Will be set after sorting
    }));

    // Sort by total score (descending) and assign ranks
    servicesWithScores.sort((a, b) => b.calculatedScores.total - a.calculatedScores.total);
    servicesWithScores.forEach((item, index) => {
      item.displayRank = index + 1;
    });

    // Generate export data
    const exportData = {
      timestamp: new Date().toISOString(),
      weights: this.weights,
      services: servicesWithScores.map(item => ({
        name: item.service.name,
        provider: item.service.provider,
        scores: item.calculatedScores
      }))
    };

    return {
      services: servicesWithScores,
      exportData
    };
  }

  // Validate display accuracy
  validateDisplayAccuracy(displayData: ComparisonDisplayData): {
    isAccurate: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Check ranking consistency
    for (let i = 0; i < displayData.services.length - 1; i++) {
      const current = displayData.services[i];
      const next = displayData.services[i + 1];
      
      if (current.calculatedScores.total < next.calculatedScores.total) {
        errors.push(`Ranking inconsistency: Service at rank ${current.displayRank} has lower score than rank ${next.displayRank}`);
      }
      
      if (current.displayRank !== i + 1) {
        errors.push(`Incorrect rank assignment: Expected ${i + 1}, got ${current.displayRank}`);
      }
    }

    // Check export data completeness
    if (displayData.exportData.services.length !== displayData.services.length) {
      errors.push('Export data missing services');
    }

    // Check export data accuracy
    displayData.services.forEach((displayService, index) => {
      const exportService = displayData.exportData.services[index];
      if (!exportService) {
        errors.push(`Missing export data for service ${displayService.service.name}`);
        return;
      }

      if (exportService.name !== displayService.service.name) {
        errors.push(`Export name mismatch: ${exportService.name} vs ${displayService.service.name}`);
      }

      if (exportService.provider !== displayService.service.provider) {
        errors.push(`Export provider mismatch: ${exportService.provider} vs ${displayService.service.provider}`);
      }

      // Check score accuracy (within floating point precision)
      const scoreDiff = Math.abs(exportService.scores.total - displayService.calculatedScores.total);
      if (scoreDiff > 0.01) {
        errors.push(`Export score mismatch for ${exportService.name}: ${exportService.scores.total} vs ${displayService.calculatedScores.total}`);
      }
    });

    return {
      isAccurate: errors.length === 0,
      errors
    };
  }
}

// Generators for property-based testing
const scoringWeightsArbitrary = fc.record({
  cost: fc.integer({ min: 0, max: 100 }),
  performance: fc.integer({ min: 0, max: 100 }),
  reliability: fc.integer({ min: 0, max: 100 }),
  features: fc.integer({ min: 0, max: 100 })
}).filter(weights => {
  const sum = weights.cost + weights.performance + weights.reliability + weights.features;
  return sum === 100;
});

const serviceScoresArbitrary = fc.record({
  cost: fc.float({ min: Math.fround(0), max: Math.fround(100) }),
  performance: fc.float({ min: Math.fround(0), max: Math.fround(100) }),
  reliability: fc.float({ min: Math.fround(0), max: Math.fround(100) }),
  features: fc.float({ min: Math.fround(0), max: Math.fround(100) }),
  total: fc.float({ min: Math.fround(0), max: Math.fround(100) })
});

const cloudServiceArbitrary = fc.record({
  id: fc.string({ minLength: 1, maxLength: 20 }),
  provider: fc.constantFrom('AWS', 'Azure', 'GCP'),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  category: fc.constantFrom('compute', 'storage', 'database'),
  specifications: fc.record({
    compute: fc.record({
      vcpus: fc.integer({ min: 1, max: 64 }),
      memory: fc.integer({ min: 1, max: 512 }),
      storage: fc.integer({ min: 1, max: 1000 }),
      networkPerformance: fc.string()
    })
  }),
  pricing: fc.record({
    hourly: fc.float({ min: Math.fround(0.001), max: Math.fround(10.0) }),
    monthly: fc.float({ min: Math.fround(1), max: Math.fround(7000) }),
    annual: fc.float({ min: Math.fround(10), max: Math.fround(80000) }),
    region: fc.string()
  }),
  availability: fc.record({
    regions: fc.array(fc.string(), { minLength: 1, maxLength: 5 }),
    uptime: fc.float({ min: Math.fround(95.0), max: Math.fround(100.0) }),
    sla: fc.string()
  }),
  features: fc.array(fc.string(), { maxLength: 10 }),
  lastUpdated: fc.constant(new Date()),
  scores: serviceScoresArbitrary
}) as fc.Arbitrary<CloudService>;

describe('Comparison Display Accuracy Properties', () => {
  /**
   * Property 6.1: Score Calculation Accuracy
   * 
   * For any service and weight configuration, the displayed scores must 
   * accurately reflect the weighted calculation without rounding errors.
   */
  it('Property 6.1: Score calculations are accurate', () => {
    fc.assert(
      fc.property(
        cloudServiceArbitrary,
        scoringWeightsArbitrary,
        (service: CloudService, weights: ScoringWeights) => {
          const display = new MockComparisonDisplay(weights);
          const calculatedScores = display.calculateScore(service);

          // Ensure service has scores
          if (!service.scores) {
            return true; // Skip services without scores
          }

          // Handle NaN values in original scores
          const safeCost = isNaN(service.scores.cost) ? 0 : service.scores.cost;
          const safePerformance = isNaN(service.scores.performance) ? 0 : service.scores.performance;
          const safeReliability = isNaN(service.scores.reliability) ? 0 : service.scores.reliability;
          const safeFeatures = isNaN(service.scores.features) ? 0 : service.scores.features;

          // Verify weighted total calculation
          const expectedTotal = (
            (safeCost * weights.cost / 100) +
            (safePerformance * weights.performance / 100) +
            (safeReliability * weights.reliability / 100) +
            (safeFeatures * weights.features / 100)
          );

          const roundedExpected = isNaN(expectedTotal) ? 0 : Math.round(expectedTotal * 100) / 100;
          
          // Allow for small floating point differences
          expect(Math.abs(calculatedScores.total - roundedExpected)).toBeLessThan(0.01);
          
          // Verify individual scores are preserved (with NaN handling)
          expect(calculatedScores.cost).toBe(safeCost);
          expect(calculatedScores.performance).toBe(safePerformance);
          expect(calculatedScores.reliability).toBe(safeReliability);
          expect(calculatedScores.features).toBe(safeFeatures);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 6.2: Ranking Consistency
   * 
   * For any set of services, the ranking order must be consistent with 
   * the calculated total scores (highest score = rank 1).
   */
  it('Property 6.2: Rankings are consistent with scores', () => {
    fc.assert(
      fc.property(
        fc.array(cloudServiceArbitrary, { minLength: 2, maxLength: 10 }),
        scoringWeightsArbitrary,
        (services: CloudService[], weights: ScoringWeights) => {
          const display = new MockComparisonDisplay(weights);
          const displayData = display.generateDisplayData(services);

          // Verify ranking order
          for (let i = 0; i < displayData.services.length - 1; i++) {
            const current = displayData.services[i];
            const next = displayData.services[i + 1];
            
            // Higher ranked service should have higher or equal score
            expect(current.calculatedScores.total).toBeGreaterThanOrEqual(next.calculatedScores.total);
            
            // Rank should be sequential
            expect(current.displayRank).toBe(i + 1);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property 6.3: Export Data Completeness
   * 
   * For any comparison display, the export data must contain all services 
   * with complete and accurate information.
   */
  it('Property 6.3: Export data is complete and accurate', () => {
    fc.assert(
      fc.property(
        fc.array(cloudServiceArbitrary, { minLength: 1, maxLength: 8 }),
        scoringWeightsArbitrary,
        (services: CloudService[], weights: ScoringWeights) => {
          const display = new MockComparisonDisplay(weights);
          const displayData = display.generateDisplayData(services);

          // Verify export completeness
          expect(displayData.exportData.services.length).toBe(services.length);
          expect(displayData.exportData.weights).toEqual(weights);
          expect(displayData.exportData.timestamp).toBeDefined();

          // Verify each service in export
          displayData.exportData.services.forEach((exportService, index) => {
            const originalService = displayData.services[index].service;
            const calculatedScores = displayData.services[index].calculatedScores;

            expect(exportService.name).toBe(originalService.name);
            expect(exportService.provider).toBe(originalService.provider);
            expect(exportService.scores).toEqual(calculatedScores);
          });
        }
      ),
      { numRuns: 40 }
    );
  });

  /**
   * Property 6.4: Display Accuracy Validation
   * 
   * For any comparison display, the validation function must correctly 
   * identify accuracy issues and return appropriate error messages.
   */
  it('Property 6.4: Display accuracy validation works correctly', () => {
    fc.assert(
      fc.property(
        fc.array(cloudServiceArbitrary, { minLength: 1, maxLength: 6 }),
        scoringWeightsArbitrary,
        (services: CloudService[], weights: ScoringWeights) => {
          const display = new MockComparisonDisplay(weights);
          const displayData = display.generateDisplayData(services);
          const validation = display.validateDisplayAccuracy(displayData);

          // Valid display should pass validation
          expect(validation.isAccurate).toBe(true);
          expect(validation.errors).toHaveLength(0);

          // Test with corrupted data
          if (displayData.services.length > 1) {
            // Corrupt ranking
            const corruptedData = {
              ...displayData,
              services: [...displayData.services]
            };
            
            // Swap ranks to create inconsistency
            const temp = corruptedData.services[0].displayRank;
            corruptedData.services[0].displayRank = corruptedData.services[1].displayRank;
            corruptedData.services[1].displayRank = temp;

            const corruptedValidation = display.validateDisplayAccuracy(corruptedData);
            expect(corruptedValidation.isAccurate).toBe(false);
            expect(corruptedValidation.errors.length).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 30 }
    );
  });

  /**
   * Property 6.5: Weight Change Consistency
   * 
   * For any service set, changing weights must result in consistent 
   * recalculation and re-ranking without data corruption.
   */
  it('Property 6.5: Weight changes maintain consistency', () => {
    fc.assert(
      fc.property(
        fc.array(cloudServiceArbitrary, { minLength: 2, maxLength: 5 }),
        scoringWeightsArbitrary,
        scoringWeightsArbitrary,
        (services: CloudService[], weights1: ScoringWeights, weights2: ScoringWeights) => {
          const display1 = new MockComparisonDisplay(weights1);
          const display2 = new MockComparisonDisplay(weights2);

          const displayData1 = display1.generateDisplayData(services);
          const displayData2 = display2.generateDisplayData(services);

          // Both displays should be valid
          const validation1 = display1.validateDisplayAccuracy(displayData1);
          const validation2 = display2.validateDisplayAccuracy(displayData2);

          expect(validation1.isAccurate).toBe(true);
          expect(validation2.isAccurate).toBe(true);

          // Service count should remain the same
          expect(displayData1.services.length).toBe(displayData2.services.length);
          expect(displayData1.services.length).toBe(services.length);

          // All original services should be present in both displays
          services.forEach(originalService => {
            const found1 = displayData1.services.find(s => s.service.id === originalService.id);
            const found2 = displayData2.services.find(s => s.service.id === originalService.id);
            
            expect(found1).toBeDefined();
            expect(found2).toBeDefined();
          });

          // If weights are different, rankings might be different
          // But the calculation should be consistent for each weight set
          displayData1.services.forEach(serviceData => {
            const recalculated = display1.calculateScore(serviceData.service);
            expect(Math.abs(recalculated.total - serviceData.calculatedScores.total)).toBeLessThan(0.01);
          });

          displayData2.services.forEach(serviceData => {
            const recalculated = display2.calculateScore(serviceData.service);
            expect(Math.abs(recalculated.total - serviceData.calculatedScores.total)).toBeLessThan(0.01);
          });
        }
      ),
      { numRuns: 25 }
    );
  });

  /**
   * Property 6.6: Data Integrity Preservation
   * 
   * For any comparison operation, the original service data must remain 
   * unchanged and display operations must not cause data loss.
   */
  it('Property 6.6: Original data integrity is preserved', () => {
    fc.assert(
      fc.property(
        fc.array(cloudServiceArbitrary, { minLength: 1, maxLength: 4 }),
        scoringWeightsArbitrary,
        (services: CloudService[], weights: ScoringWeights) => {
          // Create deep copies of original data for comparison
          const originalServicesJson = JSON.stringify(services);
          const originalWeightsJson = JSON.stringify(weights);

          const display = new MockComparisonDisplay(weights);
          const displayData = display.generateDisplayData(services);

          // Verify original data is unchanged by comparing JSON strings
          expect(JSON.stringify(services)).toBe(originalServicesJson);
          expect(JSON.stringify(weights)).toBe(originalWeightsJson);

          // Verify display operations don't modify input
          services.forEach((service, index) => {
            expect(service.id).toBeDefined();
            expect(service.name).toBeDefined();
            expect(service.provider).toBeDefined();
          });

          // Verify calculated data is separate from original
          displayData.services.forEach(serviceData => {
            const originalService = services.find(s => s.id === serviceData.service.id);
            expect(originalService).toBeDefined();
            
            // Service reference should be the same, but scores might be different
            expect(serviceData.service.id).toBe(originalService!.id);
            expect(serviceData.service.name).toBe(originalService!.name);
            expect(serviceData.service.provider).toBe(originalService!.provider);
          });
        }
      ),
      { numRuns: 40 }
    );
  });
});