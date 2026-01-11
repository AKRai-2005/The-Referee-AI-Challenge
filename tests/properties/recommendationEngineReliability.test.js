// Property-based test for recommendation engine reliability
// **Feature: cloud-service-comparison, Property 7: Recommendation Engine Reliability**
// **Validates: Requirements 6.1, 6.2, 6.3, 6.5**

const fc = require('fast-check');
const { ScoringEngineService } = require('../../server/services/scoringEngine');

describe('Property 7: Recommendation Engine Reliability', () => {
  let scoringEngine;

  beforeEach(() => {
    scoringEngine = new ScoringEngineService();
  });

  // Generator for valid cloud services
  const cloudServiceArb = fc.record({
    id: fc.string({ minLength: 1, maxLength: 50 }),
    provider: fc.constantFrom('AWS', 'Azure', 'GCP'),
    name: fc.string({ minLength: 1, maxLength: 100 }),
    category: fc.constantFrom('compute', 'storage', 'database'),
    specifications: fc.record({
      compute: fc.option(fc.record({
        vcpus: fc.integer({ min: 1, max: 128 }),
        memory: fc.float({ min: 0.5, max: 1024 }),
        storage: fc.integer({ min: 0, max: 10000 }),
        networkPerformance: fc.constantFrom('Low', 'Moderate', 'High', 'Up to 10 Gigabit', '5 Gbps')
      }))
    }),
    pricing: fc.record({
      hourly: fc.float({ min: 0.001, max: 100 }),
      monthly: fc.float({ min: 1, max: 10000 }),
      annual: fc.float({ min: 10, max: 100000 }),
      region: fc.string({ minLength: 1, maxLength: 20 }),
      additionalCosts: fc.option(fc.record({
        dataTransfer: fc.option(fc.float({ min: 0, max: 1000 })),
        storage: fc.option(fc.float({ min: 0, max: 1000 })),
        backup: fc.option(fc.float({ min: 0, max: 1000 }))
      }))
    }),
    availability: fc.record({
      regions: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 1, maxLength: 10 }),
      uptime: fc.float({ min: 90, max: 100 }),
      sla: fc.string({ minLength: 1, maxLength: 10 })
    }),
    features: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 0, maxLength: 20 }),
    lastUpdated: fc.date()
  });

  // Generator for valid scoring weights that sum to 100
  const validWeightsArb = fc.tuple(
    fc.float({ min: 0, max: 100 }),
    fc.float({ min: 0, max: 100 }),
    fc.float({ min: 0, max: 100 })
  ).map(([a, b, c]) => {
    const total = a + b + c;
    if (total === 0) {
      return { cost: 25, performance: 25, reliability: 25, features: 25 };
    }
    const scale = 100 / total;
    const cost = Math.round(a * scale * 100) / 100;
    const performance = Math.round(b * scale * 100) / 100;
    const reliability = Math.round(c * scale * 100) / 100;
    const features = Math.round((100 - cost - performance - reliability) * 100) / 100;
    return { cost, performance, reliability, features };
  });

  // Property 1: Services are ranked by total score (Requirement 6.1)
  it('should rank services by total weighted score in descending order', () => {
    fc.assert(fc.property(
      fc.array(cloudServiceArb, { minLength: 2, maxLength: 10 }),
      validWeightsArb,
      (services, weights) => {
        const rankedServices = scoringEngine.rankServices(services, weights);
        
        // Check that services are ranked in descending order by total score
        for (let i = 0; i < rankedServices.length - 1; i++) {
          expect(rankedServices[i].totalScore).toBeGreaterThanOrEqual(rankedServices[i + 1].totalScore);
        }
        
        // Check that ranks are sequential starting from 1
        rankedServices.forEach((rankedService, index) => {
          expect(rankedService.rank).toBe(index + 1);
        });
        
        // Check that all original services are included
        expect(rankedServices).toHaveLength(services.length);
      }
    ), { numRuns: 100 });
  });

  // Property 2: Top 3 services are correctly identified (Requirement 6.2)
  it('should return top 3 services with highest scores', () => {
    fc.assert(fc.property(
      fc.array(cloudServiceArb, { minLength: 5, maxLength: 20 }),
      validWeightsArb,
      (services, weights) => {
        const topServices = scoringEngine.getTopServices(services, weights, 3);
        const allRanked = scoringEngine.rankServices(services, weights);
        
        // Should return exactly 3 services (or fewer if less than 3 total)
        const expectedCount = Math.min(3, services.length);
        expect(topServices).toHaveLength(expectedCount);
        
        // Top services should match the first 3 from full ranking
        for (let i = 0; i < expectedCount; i++) {
          expect(topServices[i].service.id).toBe(allRanked[i].service.id);
          expect(topServices[i].totalScore).toBe(allRanked[i].totalScore);
          expect(topServices[i].rank).toBe(i + 1);
        }
        
        // Scores should be in descending order
        for (let i = 0; i < topServices.length - 1; i++) {
          expect(topServices[i].totalScore).toBeGreaterThanOrEqual(topServices[i + 1].totalScore);
        }
      }
    ), { numRuns: 100 });
  });

  // Property 3: Weight changes update recommendations (Requirement 6.4)
  it('should produce different rankings when weights change significantly', () => {
    fc.assert(fc.property(
      fc.array(cloudServiceArb, { minLength: 3, maxLength: 8 }),
      fc.tuple(validWeightsArb, validWeightsArb),
      (services, [weights1, weights2]) => {
        // Skip if weights are too similar
        const weightDiff = Math.abs(weights1.cost - weights2.cost) + 
                          Math.abs(weights1.performance - weights2.performance) +
                          Math.abs(weights1.reliability - weights2.reliability) +
                          Math.abs(weights1.features - weights2.features);
        
        if (weightDiff < 20) return; // Skip similar weight configurations
        
        const ranking1 = scoringEngine.rankServices(services, weights1);
        const ranking2 = scoringEngine.rankServices(services, weights2);
        
        // Rankings should be different for significantly different weights
        const topService1 = ranking1[0]?.service.id;
        const topService2 = ranking2[0]?.service.id;
        
        // At least one of the following should be true:
        // 1. Different top service
        // 2. Different order in top 3
        const differentTopService = topService1 !== topService2;
        const differentTop3Order = ranking1.slice(0, 3).map(r => r.service.id).join(',') !== 
                                  ranking2.slice(0, 3).map(r => r.service.id).join(',');
        
        expect(differentTopService || differentTop3Order).toBe(true);
      }
    ), { numRuns: 100 });
  });

  // Property 4: Tied services are handled appropriately (Requirement 6.5)
  it('should handle tied services consistently', () => {
    fc.assert(fc.property(
      validWeightsArb,
      (weights) => {
        // Create services with identical specifications to force ties
        const baseService = {
          id: 'base-service',
          provider: 'AWS',
          name: 'Base Service',
          category: 'compute',
          specifications: {
            compute: {
              vcpus: 4,
              memory: 8,
              storage: 100,
              networkPerformance: 'High'
            }
          },
          pricing: {
            hourly: 0.1,
            monthly: 73,
            annual: 876,
            region: 'us-east-1'
          },
          availability: {
            regions: ['us-east-1', 'us-west-2'],
            uptime: 99.9,
            sla: '99.9%'
          },
          features: ['Feature1', 'Feature2'],
          lastUpdated: new Date()
        };
        
        // Create multiple identical services (should tie)
        const identicalServices = [
          { ...baseService, id: 'service-1' },
          { ...baseService, id: 'service-2' },
          { ...baseService, id: 'service-3' }
        ];
        
        const rankedServices = scoringEngine.rankServices(identicalServices, weights);
        
        // All services should have the same total score
        const firstScore = rankedServices[0].totalScore;
        rankedServices.forEach(service => {
          expect(Math.abs(service.totalScore - firstScore)).toBeLessThan(0.01);
        });
        
        // Ranks should still be sequential (1, 2, 3)
        rankedServices.forEach((service, index) => {
          expect(service.rank).toBe(index + 1);
        });
      }
    ), { numRuns: 100 });
  });

  // Property 5: Best service selection is consistent
  it('should return the highest scoring service as best service', () => {
    fc.assert(fc.property(
      fc.array(cloudServiceArb, { minLength: 1, maxLength: 15 }),
      validWeightsArb,
      (services, weights) => {
        const bestService = scoringEngine.getBestService(services, weights);
        const rankedServices = scoringEngine.rankServices(services, weights);
        
        if (services.length === 0) {
          expect(bestService).toBeNull();
        } else {
          expect(bestService).not.toBeNull();
          expect(bestService.service.id).toBe(rankedServices[0].service.id);
          expect(bestService.totalScore).toBe(rankedServices[0].totalScore);
          expect(bestService.rank).toBe(1);
        }
      }
    ), { numRuns: 100 });
  });

  // Property 6: Service comparison produces consistent winner
  it('should consistently identify winner in pairwise comparisons', () => {
    fc.assert(fc.property(
      fc.tuple(cloudServiceArb, cloudServiceArb),
      validWeightsArb,
      ([serviceA, serviceB], weights) => {
        // Skip identical services
        if (serviceA.id === serviceB.id) return;
        
        const comparison = scoringEngine.compareServices(serviceA, serviceB, weights);
        
        // Winner should have higher or equal total score
        const scoresA = scoringEngine.calculateServiceScoreWithContext(serviceA, [serviceA, serviceB], weights);
        const scoresB = scoringEngine.calculateServiceScoreWithContext(serviceB, [serviceA, serviceB], weights);
        
        if (scoresA.total >= scoresB.total) {
          expect(comparison.winner.id).toBe(serviceA.id);
          expect(comparison.loser.id).toBe(serviceB.id);
        } else {
          expect(comparison.winner.id).toBe(serviceB.id);
          expect(comparison.loser.id).toBe(serviceA.id);
        }
        
        // Score difference should be non-negative
        expect(comparison.scoreDifference).toBeGreaterThanOrEqual(0);
        
        // Breakdown should contain valid scores
        Object.values(comparison.breakdown).forEach(category => {
          expect(category.winner).toBeGreaterThanOrEqual(0);
          expect(category.winner).toBeLessThanOrEqual(100);
          expect(category.loser).toBeGreaterThanOrEqual(0);
          expect(category.loser).toBeLessThanOrEqual(100);
        });
      }
    ), { numRuns: 100 });
  });
});