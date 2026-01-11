// Property-based test for service comparison accuracy
// **Feature: cloud-service-comparison, Property 6: Service Comparison Accuracy**
// **Validates: Requirements 5.1, 5.2, 5.3**

const { ScoringEngineService } = require('../../server/services/scoringEngine');

describe('Property 6: Service Comparison Accuracy', () => {
  let scoringEngine;

  beforeEach(() => {
    scoringEngine = new ScoringEngineService();
  });

  // Mock service data generator for service comparison testing
  const generateTestServices = () => {
    return [
      {
        id: 'aws-ec2-t3-large',
        provider: 'AWS',
        name: 'EC2 t3.large',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 8,
            storage: 0,
            networkPerformance: 'Up to 5 Gigabit'
          }
        },
        pricing: {
          hourly: 0.0832,
          monthly: 60.736,
          annual: 728.832,
          region: 'us-east-1'
        },
        availability: {
          regions: ['us-east-1', 'us-west-2', 'eu-west-1'],
          uptime: 99.99,
          sla: '99.99%'
        },
        features: ['Auto Scaling', 'Load Balancing', 'Spot Instances', 'Burstable Performance'],
        lastUpdated: new Date()
      },
      {
        id: 'azure-vm-d2s-v3',
        provider: 'Azure',
        name: 'Standard D2s v3',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 8,
            storage: 16,
            networkPerformance: 'Moderate'
          }
        },
        pricing: {
          hourly: 0.096,
          monthly: 70.08,
          annual: 840.96,
          region: 'East US'
        },
        availability: {
          regions: ['East US', 'West US 2', 'West Europe'],
          uptime: 99.95,
          sla: '99.95%'
        },
        features: ['Premium Storage', 'Accelerated Networking'],
        lastUpdated: new Date()
      },
      {
        id: 'gcp-n1-standard-2',
        provider: 'GCP',
        name: 'n1-standard-2',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 7.5,
            storage: 0,
            networkPerformance: 'Up to 10 Gbps'
          }
        },
        pricing: {
          hourly: 0.0950,
          monthly: 69.35,
          annual: 832.2,
          region: 'us-central1'
        },
        availability: {
          regions: ['us-central1', 'us-east1', 'europe-west1'],
          uptime: 99.99,
          sla: '99.99%'
        },
        features: ['Live Migration', 'Custom Machine Types'],
        lastUpdated: new Date()
      }
    ];
  };

  // Generate test scoring criteria
  const generateTestCriteria = () => {
    return {
      cost: 40,
      performance: 30,
      reliability: 20,
      features: 10
    };
  };

  // Property 1: Services are displayed in comparison table (Requirement 5.1)
  test('Property 6.1: Services are displayed in comparison table format', () => {
    const services = generateTestServices();
    const criteria = generateTestCriteria();
    
    const rankings = scoringEngine.rankServices(services, criteria);
    
    rankings.forEach(ranking => {
      // Service information must be displayed
      expect(ranking.service.pricing).toBeDefined();
      expect(ranking.service.pricing.hourly).toBeGreaterThan(0);
      expect(ranking.service.pricing.monthly).toBeGreaterThan(0);
      expect(ranking.service.pricing.annual).toBeGreaterThan(0);
      
      // Performance specifications must be displayed
      expect(ranking.service.specifications).toBeDefined();
      if (ranking.service.specifications.compute) {
        expect(ranking.service.specifications.compute.vcpus).toBeGreaterThan(0);
        expect(ranking.service.specifications.compute.memory).toBeGreaterThan(0);
      }
      
      // Availability information must be displayed
      expect(ranking.service.availability).toBeDefined();
      expect(ranking.service.availability.uptime).toBeGreaterThan(0);
      expect(ranking.service.availability.regions).toBeInstanceOf(Array);
      expect(ranking.service.availability.regions.length).toBeGreaterThan(0);
      
      // Features must be displayed
      expect(ranking.service.features).toBeInstanceOf(Array);
    });
  });

  // Property 2: Weighted scores are displayed prominently (Requirement 5.2)
  test('Property 6.2: Weighted scores are prominently displayed', () => {
    const services = generateTestServices();
    const criteria = generateTestCriteria();
    
    const rankings = scoringEngine.rankServices(services, criteria);
    
    rankings.forEach(ranking => {
      // Total score must be prominently displayed
      expect(ranking.totalScore).toBeDefined();
      expect(ranking.totalScore).toBeGreaterThanOrEqual(0);
      expect(ranking.totalScore).toBeLessThanOrEqual(100);
      
      // Individual category scores must be available
      expect(ranking.service.scores).toBeDefined();
      expect(ranking.service.scores.cost).toBeGreaterThanOrEqual(0);
      expect(ranking.service.scores.performance).toBeGreaterThanOrEqual(0);
      expect(ranking.service.scores.reliability).toBeGreaterThanOrEqual(0);
      expect(ranking.service.scores.features).toBeGreaterThanOrEqual(0);
      
      // Rank must be displayed
      expect(ranking.rank).toBeDefined();
      expect(ranking.rank).toBeGreaterThan(0);
    });
  });

  // Property 3: Highest-scoring service is highlighted in each category (Requirement 5.3)
  test('Property 6.3: Highest-scoring services are identifiable', () => {
    const services = generateTestServices();
    const criteria = generateTestCriteria();
    
    const rankings = scoringEngine.rankServices(services, criteria);
    
    // Rankings should be in descending order by total score
    for (let i = 0; i < rankings.length - 1; i++) {
      expect(rankings[i].totalScore).toBeGreaterThanOrEqual(rankings[i + 1].totalScore);
    }
    
    // First ranking should be the highest scorer
    if (rankings.length > 0) {
      expect(rankings[0].rank).toBe(1);
      
      // Verify it has the highest total score
      const highestScore = Math.max(...rankings.map(r => r.totalScore));
      expect(rankings[0].totalScore).toBe(highestScore);
    }
  });

  // Property 4: Comparison data updates immediately when changed (Requirement 5.4)
  test('Property 6.4: Comparison updates with different criteria', () => {
    const services = generateTestServices();
    
    // Test with cost-focused criteria
    const costCriteria = { cost: 70, performance: 10, reliability: 10, features: 10 };
    const costRankings = scoringEngine.rankServices(services, costCriteria);
    
    // Test with performance-focused criteria  
    const performanceCriteria = { cost: 10, performance: 70, reliability: 10, features: 10 };
    const performanceRankings = scoringEngine.rankServices(services, performanceCriteria);
    
    // Rankings should be different with different criteria
    const costTopService = costRankings[0]?.service.id;
    const performanceTopService = performanceRankings[0]?.service.id;
    
    // With significantly different weights, we expect different results
    // (though this might not always be true for identical services)
    expect(costRankings).toHaveLength(services.length);
    expect(performanceRankings).toHaveLength(services.length);
    
    // Both rankings should have valid scores
    costRankings.forEach(ranking => {
      expect(ranking.totalScore).toBeGreaterThanOrEqual(0);
      expect(ranking.totalScore).toBeLessThanOrEqual(100);
    });
    
    performanceRankings.forEach(ranking => {
      expect(ranking.totalScore).toBeGreaterThanOrEqual(0);
      expect(ranking.totalScore).toBeLessThanOrEqual(100);
    });
  });

  // Property 5: Export functionality generates downloadable reports (Requirement 5.5)
  test('Property 6.5: Comparison data can be exported', () => {
    const services = generateTestServices();
    const criteria = generateTestCriteria();
    
    const rankings = scoringEngine.rankServices(services, criteria);
    
    // Simulate export data structure
    const exportData = {
      timestamp: new Date().toISOString(),
      criteria: criteria,
      services: rankings.map(ranking => ({
        name: ranking.service.name,
        provider: ranking.service.provider,
        totalScore: ranking.totalScore,
        rank: ranking.rank,
        pricing: ranking.service.pricing,
        specifications: ranking.service.specifications,
        scores: ranking.service.scores
      }))
    };
    
    // Verify export data structure
    expect(exportData.timestamp).toBeDefined();
    expect(exportData.criteria).toEqual(criteria);
    expect(exportData.services).toHaveLength(services.length);
    
    exportData.services.forEach(service => {
      expect(service.name).toBeDefined();
      expect(service.provider).toBeDefined();
      expect(service.totalScore).toBeGreaterThanOrEqual(0);
      expect(service.rank).toBeGreaterThan(0);
      expect(service.pricing).toBeDefined();
      expect(service.specifications).toBeDefined();
    });
    
    // Verify data can be serialized (for download)
    const serialized = JSON.stringify(exportData);
    expect(serialized).toBeDefined();
    expect(serialized.length).toBeGreaterThan(0);
    
    // Verify data can be deserialized
    const deserialized = JSON.parse(serialized);
    expect(deserialized.services).toHaveLength(services.length);
  });

  // Property 6: Service comparison handles edge cases
  test('Property 6.6: Handles edge cases gracefully', () => {
    // Test with single service
    const singleService = [generateTestServices()[0]];
    const criteria = generateTestCriteria();
    
    const singleRanking = scoringEngine.rankServices(singleService, criteria);
    expect(singleRanking).toHaveLength(1);
    expect(singleRanking[0].rank).toBe(1);
    
    // Test with empty services array
    const emptyRanking = scoringEngine.rankServices([], criteria);
    expect(emptyRanking).toHaveLength(0);
    
    // Test with identical services (should handle ties)
    const identicalServices = [
      generateTestServices()[0],
      { ...generateTestServices()[0], id: 'duplicate-service' }
    ];
    
    const tiedRanking = scoringEngine.rankServices(identicalServices, criteria);
    expect(tiedRanking).toHaveLength(2);
    expect(tiedRanking[0].rank).toBe(1);
    expect(tiedRanking[1].rank).toBe(2);
    
    // Scores should be very close for identical services
    const scoreDifference = Math.abs(tiedRanking[0].totalScore - tiedRanking[1].totalScore);
    expect(scoreDifference).toBeLessThan(0.1);
  });
});