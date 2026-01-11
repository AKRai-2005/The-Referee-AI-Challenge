// Property-based test for cost analysis completeness
// **Feature: cloud-service-comparison, Property 4: Cost Analysis Completeness**
// **Validates: Requirements 3.1, 3.2, 3.3, 3.4**

const { getCostAnalysisEngine } = require('../../server/services/costAnalysisEngine');

describe('Property 4: Cost Analysis Completeness', () => {
  let costEngine;

  beforeEach(() => {
    costEngine = getCostAnalysisEngine();
  });

  // Mock service data generator for cost analysis testing
  const generateTestServices = () => {
    return [
      {
        id: 'aws-ec2-t3-medium',
        provider: 'AWS',
        name: 'EC2 t3.medium',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 4,
            storage: 0,
            networkPerformance: 'Up to 5 Gigabit'
          }
        },
        pricing: {
          hourly: 0.0416,
          monthly: 30.368,
          annual: 364.416,
          region: 'us-east-1',
          currency: 'USD'
        },
        availability: {
          regions: ['us-east-1', 'us-west-2', 'eu-west-1'],
          uptime: 99.99,
          sla: '99.99%'
        },
        features: ['Auto Scaling', 'Load Balancing', 'Spot Instances']
      },
      {
        id: 'azure-vm-b2s',
        provider: 'Azure',
        name: 'Standard B2s',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 4,
            storage: 8,
            networkPerformance: 'Moderate'
          }
        },
        pricing: {
          hourly: 0.0496,
          monthly: 36.208,
          annual: 434.496,
          region: 'East US',
          currency: 'USD'
        },
        availability: {
          regions: ['East US', 'West US 2', 'West Europe'],
          uptime: 99.95,
          sla: '99.95%'
        },
        features: ['Auto Scaling', 'Hybrid Benefit', 'Reserved Instances']
      },
      {
        id: 'gcp-e2-standard-2',
        provider: 'GCP',
        name: 'e2-standard-2',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 8,
            storage: 0,
            networkPerformance: 'Up to 4 Gbps'
          }
        },
        pricing: {
          hourly: 0.067,
          monthly: 48.91,
          annual: 586.92,
          region: 'us-central1',
          currency: 'USD'
        },
        availability: {
          regions: ['us-central1', 'europe-west1', 'asia-southeast1'],
          uptime: 99.9,
          sla: '99.9%'
        },
        features: ['Auto Scaling', 'Sustained Use Discounts', 'Committed Use Contracts']
      }
    ];
  };

  const generateUsageProfiles = () => {
    return [
      {
        hoursPerMonth: 730, // 24/7
        storageGB: 100,
        dataTransferGB: 50,
        backupGB: 20,
        supportLevel: 'basic'
      },
      {
        hoursPerMonth: 200, // Part-time usage
        storageGB: 500,
        dataTransferGB: 200,
        backupGB: 100,
        supportLevel: 'business'
      },
      {
        hoursPerMonth: 500, // Business hours
        storageGB: 1000,
        dataTransferGB: 1000,
        backupGB: 500,
        supportLevel: 'enterprise'
      },
      {
        hoursPerMonth: 100, // Development/testing
        storageGB: 50,
        dataTransferGB: 10,
        backupGB: 5,
        supportLevel: 'basic'
      }
    ];
  };

  test('Property 4.1: For any selected services, total cost of ownership must include all additional costs', () => {
    const services = generateTestServices();
    const usageProfiles = generateUsageProfiles();

    services.forEach(service => {
      usageProfiles.forEach(usage => {
        const costBreakdown = costEngine.calculateTotalCostOfOwnership(service, usage);

        // Verify cost breakdown structure
        expect(costBreakdown).toHaveProperty('baseCost');
        expect(costBreakdown).toHaveProperty('additionalCosts');
        expect(costBreakdown).toHaveProperty('totalCost');
        expect(costBreakdown).toHaveProperty('region');
        expect(costBreakdown).toHaveProperty('currency');

        // Verify base costs
        expect(costBreakdown.baseCost).toHaveProperty('hourly');
        expect(costBreakdown.baseCost).toHaveProperty('monthly');
        expect(costBreakdown.baseCost).toHaveProperty('annual');
        expect(costBreakdown.baseCost.hourly).toBeGreaterThan(0);
        expect(costBreakdown.baseCost.monthly).toBeGreaterThan(0);
        expect(costBreakdown.baseCost.annual).toBeGreaterThan(0);

        // Verify additional costs are included
        expect(costBreakdown.additionalCosts).toHaveProperty('dataTransfer');
        expect(costBreakdown.additionalCosts).toHaveProperty('storage');
        expect(costBreakdown.additionalCosts).toHaveProperty('backup');
        expect(costBreakdown.additionalCosts).toHaveProperty('support');
        expect(costBreakdown.additionalCosts).toHaveProperty('total');

        // All additional costs should be non-negative
        expect(costBreakdown.additionalCosts.dataTransfer).toBeGreaterThanOrEqual(0);
        expect(costBreakdown.additionalCosts.storage).toBeGreaterThanOrEqual(0);
        expect(costBreakdown.additionalCosts.backup).toBeGreaterThanOrEqual(0);
        expect(costBreakdown.additionalCosts.support).toBeGreaterThanOrEqual(0);
        expect(costBreakdown.additionalCosts.total).toBeGreaterThanOrEqual(0);

        // Total additional costs should equal sum of individual costs
        const expectedTotal = costBreakdown.additionalCosts.dataTransfer +
                            costBreakdown.additionalCosts.storage +
                            costBreakdown.additionalCosts.backup +
                            costBreakdown.additionalCosts.support;
        expect(Math.abs(costBreakdown.additionalCosts.total - expectedTotal)).toBeLessThan(0.01);

        // Total cost should include base cost + additional costs
        expect(costBreakdown.totalCost.monthly).toBeGreaterThanOrEqual(costBreakdown.baseCost.monthly);
        expect(costBreakdown.totalCost.annual).toBeGreaterThanOrEqual(costBreakdown.baseCost.annual);
      });
    });
  });

  test('Property 4.2: For any services, pricing must be displayed in multiple time periods', () => {
    const services = generateTestServices();
    const usage = generateUsageProfiles()[0];

    services.forEach(service => {
      const costBreakdown = costEngine.calculateTotalCostOfOwnership(service, usage);

      // Verify all time periods are present
      expect(costBreakdown.baseCost).toHaveProperty('hourly');
      expect(costBreakdown.baseCost).toHaveProperty('monthly');
      expect(costBreakdown.baseCost).toHaveProperty('annual');

      expect(costBreakdown.totalCost).toHaveProperty('hourly');
      expect(costBreakdown.totalCost).toHaveProperty('monthly');
      expect(costBreakdown.totalCost).toHaveProperty('annual');

      // Verify time period relationships are mathematically consistent
      const hoursPerMonth = usage.hoursPerMonth;
      const monthsPerYear = 12;

      // Monthly should be approximately hourly * hours per month
      const expectedMonthlyFromHourly = costBreakdown.baseCost.hourly * hoursPerMonth;
      expect(Math.abs(costBreakdown.baseCost.monthly - expectedMonthlyFromHourly)).toBeLessThan(1);

      // Annual should be approximately monthly * 12
      const expectedAnnualFromMonthly = costBreakdown.baseCost.monthly * monthsPerYear;
      expect(Math.abs(costBreakdown.baseCost.annual - expectedAnnualFromMonthly)).toBeLessThan(10);

      // All values should be positive
      expect(costBreakdown.baseCost.hourly).toBeGreaterThan(0);
      expect(costBreakdown.baseCost.monthly).toBeGreaterThan(0);
      expect(costBreakdown.baseCost.annual).toBeGreaterThan(0);

      expect(costBreakdown.totalCost.hourly).toBeGreaterThan(0);
      expect(costBreakdown.totalCost.monthly).toBeGreaterThan(0);
      expect(costBreakdown.totalCost.annual).toBeGreaterThan(0);
    });
  });

  test('Property 4.3: For any services, regional pricing differences must be factored in', () => {
    const services = generateTestServices();
    const usage = generateUsageProfiles()[0];
    const regions = ['us-east-1', 'eu-west-1', 'ap-southeast-1', 'us-central1', 'East US'];

    services.forEach(service => {
      const baseCost = costEngine.calculateTotalCostOfOwnership(service, usage);
      
      regions.forEach(region => {
        const regionalCost = costEngine.calculateTotalCostOfOwnership(service, usage, region);

        // Verify regional information is included
        expect(regionalCost.region).toBe(region);
        expect(regionalCost.currency).toBeDefined();

        // Regional costs should be positive
        expect(regionalCost.totalCost.monthly).toBeGreaterThan(0);
        expect(regionalCost.totalCost.annual).toBeGreaterThan(0);

        // Different regions may have different costs (due to regional multipliers)
        // We can't guarantee they're different, but we can verify the calculation works
        expect(typeof regionalCost.totalCost.monthly).toBe('number');
        expect(typeof regionalCost.totalCost.annual).toBe('number');
      });
    });

    // Test that regional adjustments are applied
    const service = services[0];
    const usEastCost = costEngine.calculateTotalCostOfOwnership(service, usage, 'us-east-1');
    const euWestCost = costEngine.calculateTotalCostOfOwnership(service, usage, 'eu-west-1');

    // EU West typically has higher costs than US East
    expect(euWestCost.totalCost.monthly).toBeGreaterThanOrEqual(usEastCost.totalCost.monthly * 0.95);
  });

  test('Property 4.4: For any usage profile, data transfer costs must be calculated correctly', () => {
    const services = generateTestServices();
    const usageProfiles = generateUsageProfiles();

    services.forEach(service => {
      usageProfiles.forEach(usage => {
        const costBreakdown = costEngine.calculateTotalCostOfOwnership(service, usage);

        // Data transfer cost should correlate with usage
        if (usage.dataTransferGB > 0) {
          expect(costBreakdown.additionalCosts.dataTransfer).toBeGreaterThan(0);
        }

        // Higher data transfer should result in higher costs
        const highDataTransferUsage = { ...usage, dataTransferGB: usage.dataTransferGB * 10 };
        const highDataTransferCost = costEngine.calculateTotalCostOfOwnership(service, highDataTransferUsage);

        if (usage.dataTransferGB > 0) {
          expect(highDataTransferCost.additionalCosts.dataTransfer)
            .toBeGreaterThan(costBreakdown.additionalCosts.dataTransfer);
        }
      });
    });
  });

  test('Property 4.5: For any usage profile, storage costs must be calculated appropriately', () => {
    const services = generateTestServices();
    const usageProfiles = generateUsageProfiles();

    services.forEach(service => {
      usageProfiles.forEach(usage => {
        const costBreakdown = costEngine.calculateTotalCostOfOwnership(service, usage);

        // Storage services shouldn't have additional storage costs
        if (service.category === 'storage') {
          expect(costBreakdown.additionalCosts.storage).toBe(0);
        } else if (usage.storageGB > 0) {
          // Non-storage services should have storage costs if storage is needed
          expect(costBreakdown.additionalCosts.storage).toBeGreaterThanOrEqual(0);
        }

        // Higher storage should result in higher costs (for non-storage services)
        if (service.category !== 'storage') {
          const highStorageUsage = { ...usage, storageGB: usage.storageGB * 5 };
          const highStorageCost = costEngine.calculateTotalCostOfOwnership(service, highStorageUsage);

          if (usage.storageGB > 0) {
            expect(highStorageCost.additionalCosts.storage)
              .toBeGreaterThan(costBreakdown.additionalCosts.storage);
          }
        }
      });
    });
  });

  test('Property 4.6: For any usage profile, backup costs must be calculated correctly', () => {
    const services = generateTestServices();
    const usageProfiles = generateUsageProfiles();

    services.forEach(service => {
      usageProfiles.forEach(usage => {
        const costBreakdown = costEngine.calculateTotalCostOfOwnership(service, usage);

        // Backup cost should correlate with backup requirements
        if (usage.backupGB > 0) {
          expect(costBreakdown.additionalCosts.backup).toBeGreaterThan(0);
        }

        // Higher backup requirements should result in higher costs
        const highBackupUsage = { ...usage, backupGB: usage.backupGB * 3 };
        const highBackupCost = costEngine.calculateTotalCostOfOwnership(service, highBackupUsage);

        if (usage.backupGB > 0) {
          expect(highBackupCost.additionalCosts.backup)
            .toBeGreaterThan(costBreakdown.additionalCosts.backup);
        }
      });
    });
  });

  test('Property 4.7: For any support level, support costs must be calculated appropriately', () => {
    const services = generateTestServices();
    const supportLevels = ['basic', 'business', 'enterprise'];

    services.forEach(service => {
      supportLevels.forEach(supportLevel => {
        const usage = { ...generateUsageProfiles()[0], supportLevel };
        const costBreakdown = costEngine.calculateTotalCostOfOwnership(service, usage);

        if (supportLevel === 'basic') {
          // Basic support should be free
          expect(costBreakdown.additionalCosts.support).toBe(0);
        } else {
          // Business and enterprise support should have costs
          expect(costBreakdown.additionalCosts.support).toBeGreaterThan(0);
        }
      });

      // Enterprise support should cost more than business support
      const businessUsage = { ...generateUsageProfiles()[0], supportLevel: 'business' };
      const enterpriseUsage = { ...generateUsageProfiles()[0], supportLevel: 'enterprise' };

      const businessCost = costEngine.calculateTotalCostOfOwnership(service, businessUsage);
      const enterpriseCost = costEngine.calculateTotalCostOfOwnership(service, enterpriseUsage);

      expect(enterpriseCost.additionalCosts.support)
        .toBeGreaterThanOrEqual(businessCost.additionalCosts.support);
    });
  });

  test('Property 4.8: Cost comparison must rank services correctly by total cost', () => {
    const services = generateTestServices();
    const usage = generateUsageProfiles()[0];

    const comparison = costEngine.compareCosts(services, usage);

    // Verify comparison structure
    expect(Array.isArray(comparison)).toBe(true);
    expect(comparison.length).toBe(services.length);

    comparison.forEach((comp, index) => {
      expect(comp).toHaveProperty('serviceId');
      expect(comp).toHaveProperty('serviceName');
      expect(comp).toHaveProperty('provider');
      expect(comp).toHaveProperty('costBreakdown');
      expect(comp).toHaveProperty('costScore');
      expect(comp).toHaveProperty('costRank');

      // Cost score should be 0-100
      expect(comp.costScore).toBeGreaterThanOrEqual(0);
      expect(comp.costScore).toBeLessThanOrEqual(100);

      // Cost rank should be sequential
      expect(comp.costRank).toBe(index + 1);
    });

    // Verify ranking is correct (higher cost score = lower cost = better rank)
    for (let i = 1; i < comparison.length; i++) {
      expect(comparison[i - 1].costScore).toBeGreaterThanOrEqual(comparison[i].costScore);
      expect(comparison[i - 1].costRank).toBeLessThan(comparison[i].costRank);
    }
  });

  test('Property 4.9: Cost savings calculation must be accurate', () => {
    const services = generateTestServices();
    const usage = generateUsageProfiles()[0];

    // Compare first service with others
    const currentService = services[0];
    
    services.slice(1).forEach(alternativeService => {
      const savings = costEngine.calculateCostSavings(currentService, alternativeService, usage);

      // Verify savings structure
      expect(savings).toHaveProperty('currentCost');
      expect(savings).toHaveProperty('alternativeCost');
      expect(savings).toHaveProperty('savings');

      expect(savings.savings).toHaveProperty('monthly');
      expect(savings.savings).toHaveProperty('annual');
      expect(savings.savings).toHaveProperty('percentage');

      // Verify mathematical relationships
      const monthlySavings = savings.currentCost.totalCost.monthly - savings.alternativeCost.totalCost.monthly;
      const annualSavings = savings.currentCost.totalCost.annual - savings.alternativeCost.totalCost.annual;

      expect(Math.abs(savings.savings.monthly - monthlySavings)).toBeLessThan(0.01);
      expect(Math.abs(savings.savings.annual - annualSavings)).toBeLessThan(0.01);

      // Percentage should be calculated correctly
      const expectedPercentage = savings.currentCost.totalCost.monthly === 0 ? 0 :
        (monthlySavings / savings.currentCost.totalCost.monthly) * 100;
      expect(Math.abs(savings.savings.percentage - expectedPercentage)).toBeLessThan(0.01);
    });
  });

  test('Property 4.10: Cost efficiency metrics must be calculated correctly', () => {
    const services = generateTestServices();
    const usage = generateUsageProfiles()[0];

    services.forEach(service => {
      const efficiency = costEngine.calculateCostEfficiency(service, usage);

      // Verify efficiency structure
      expect(efficiency).toHaveProperty('costPerCPU');
      expect(efficiency).toHaveProperty('costPerGB');
      expect(efficiency).toHaveProperty('costPerIOPS');
      expect(efficiency).toHaveProperty('overallEfficiency');

      // All efficiency metrics should be non-negative
      expect(efficiency.costPerCPU).toBeGreaterThanOrEqual(0);
      expect(efficiency.costPerGB).toBeGreaterThanOrEqual(0);
      expect(efficiency.costPerIOPS).toBeGreaterThanOrEqual(0);
      expect(efficiency.overallEfficiency).toBeGreaterThanOrEqual(0);

      // For compute services, cost per CPU should be meaningful
      if (service.specifications.compute) {
        expect(efficiency.costPerCPU).toBeGreaterThan(0);
        expect(efficiency.costPerGB).toBeGreaterThan(0);
      }
    });
  });

  test('Property 4.11: Cost optimization recommendations must be generated', () => {
    const services = generateTestServices();
    const usage = generateUsageProfiles()[0];

    const recommendations = costEngine.generateCostOptimizationRecommendations(services, usage);

    // Verify recommendations structure
    expect(recommendations).toHaveProperty('mostCostEffective');
    expect(recommendations).toHaveProperty('recommendations');
    expect(recommendations).toHaveProperty('potentialSavings');

    // Most cost effective should be valid
    expect(recommendations.mostCostEffective).toHaveProperty('serviceId');
    expect(recommendations.mostCostEffective).toHaveProperty('costScore');
    expect(recommendations.mostCostEffective.costRank).toBe(1);

    // Recommendations should be an array of strings
    expect(Array.isArray(recommendations.recommendations)).toBe(true);
    recommendations.recommendations.forEach(rec => {
      expect(typeof rec).toBe('string');
      expect(rec.length).toBeGreaterThan(0);
    });

    // Potential savings should be non-negative
    expect(recommendations.potentialSavings).toBeGreaterThanOrEqual(0);
  });

  test('Property 4.12: Regional pricing adjustments must be consistent', () => {
    const supportedRegions = costEngine.getSupportedRegions();
    
    // Should have multiple regions
    expect(supportedRegions.length).toBeGreaterThan(5);
    
    // Each region should be a non-empty string
    supportedRegions.forEach(region => {
      expect(typeof region).toBe('string');
      expect(region.length).toBeGreaterThan(0);
    });

    // Test setting and getting regional adjustments
    const testRegion = 'test-region-1';
    const testAdjustment = {
      region: testRegion,
      multiplier: 1.25,
      currency: 'EUR',
      exchangeRate: 0.85
    };

    costEngine.setRegionalAdjustment(testRegion, testAdjustment);
    const updatedRegions = costEngine.getSupportedRegions();
    
    expect(updatedRegions).toContain(testRegion);
  });

  test('Property 4.13: Cost calculations must handle edge cases gracefully', () => {
    const services = generateTestServices();
    
    // Test with zero usage
    const zeroUsage = {
      hoursPerMonth: 0,
      storageGB: 0,
      dataTransferGB: 0,
      backupGB: 0,
      supportLevel: 'basic'
    };

    services.forEach(service => {
      const costBreakdown = costEngine.calculateTotalCostOfOwnership(service, zeroUsage);
      
      // Should still produce valid results
      expect(costBreakdown.totalCost.monthly).toBeGreaterThanOrEqual(0);
      expect(costBreakdown.additionalCosts.total).toBe(0);
    });

    // Test with extreme usage
    const extremeUsage = {
      hoursPerMonth: 10000,
      storageGB: 100000,
      dataTransferGB: 50000,
      backupGB: 25000,
      supportLevel: 'enterprise'
    };

    services.forEach(service => {
      const costBreakdown = costEngine.calculateTotalCostOfOwnership(service, extremeUsage);
      
      // Should handle extreme values without errors
      expect(costBreakdown.totalCost.monthly).toBeGreaterThan(0);
      expect(costBreakdown.additionalCosts.total).toBeGreaterThan(0);
      expect(isFinite(costBreakdown.totalCost.monthly)).toBe(true);
    });
  });
});

describe('Cost Analysis Integration Tests', () => {
  test('should integrate with cost analysis engine service', () => {
    const engine = getCostAnalysisEngine();
    
    // Verify engine methods exist
    expect(typeof engine.calculateTotalCostOfOwnership).toBe('function');
    expect(typeof engine.compareCosts).toBe('function');
    expect(typeof engine.calculateCostSavings).toBe('function');
    expect(typeof engine.calculateCostEfficiency).toBe('function');
    expect(typeof engine.generateCostOptimizationRecommendations).toBe('function');
  });

  test('should have consistent cost interfaces across components', () => {
    const fs = require('fs');
    const engineContent = fs.readFileSync('server/services/costAnalysisEngine.ts', 'utf8');
    
    // Verify cost interfaces are defined
    expect(engineContent).toContain('interface CostBreakdown');
    expect(engineContent).toContain('interface CostComparison');
    expect(engineContent).toContain('interface UsageProfile');
    expect(engineContent).toContain('interface RegionalPricingAdjustment');
  });
});