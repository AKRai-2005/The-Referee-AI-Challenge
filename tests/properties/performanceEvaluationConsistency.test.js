// Property-based test for performance evaluation consistency
// **Feature: cloud-service-comparison, Property 5: Performance Evaluation Consistency**
// **Validates: Requirements 4.1, 4.3, 4.4**

const { getPerformanceEvaluationEngine } = require('../../server/services/performanceEvaluationEngine');

describe('Property 5: Performance Evaluation Consistency', () => {
  let performanceEngine;

  beforeEach(() => {
    performanceEngine = getPerformanceEvaluationEngine();
  });

  // Mock service data generator for performance evaluation testing
  const generateTestServices = () => {
    return [
      {
        id: 'aws-c5-xlarge',
        provider: 'AWS',
        name: 'EC2 c5.xlarge',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 4,
            memory: 8,
            storage: 0,
            networkPerformance: 'Up to 10 Gigabit'
          }
        },
        pricing: {
          hourly: 0.17,
          monthly: 124.1,
          annual: 1489.2,
          region: 'us-east-1'
        },
        availability: {
          regions: ['us-east-1', 'us-west-2', 'eu-west-1'],
          uptime: 99.99,
          sla: '99.99%'
        },
        features: ['Enhanced Networking', 'EBS Optimized', 'Nitro System']
      },
      {
        id: 'azure-d4s-v3',
        provider: 'Azure',
        name: 'Standard D4s v3',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 4,
            memory: 16,
            storage: 32,
            networkPerformance: 'Moderate'
          }
        },
        pricing: {
          hourly: 0.192,
          monthly: 140.16,
          annual: 1681.92,
          region: 'East US'
        },
        availability: {
          regions: ['East US', 'West US 2', 'West Europe'],
          uptime: 99.95,
          sla: '99.95%'
        },
        features: ['Premium Storage', 'Accelerated Networking', 'Hybrid Benefit']
      },
      {
        id: 'gcp-n1-standard-4',
        provider: 'GCP',
        name: 'n1-standard-4',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 4,
            memory: 15,
            storage: 0,
            networkPerformance: '10 Gbps'
          }
        },
        pricing: {
          hourly: 0.19,
          monthly: 138.7,
          annual: 1664.4,
          region: 'us-central1'
        },
        availability: {
          regions: ['us-central1', 'europe-west1', 'asia-southeast1'],
          uptime: 99.9,
          sla: '99.9%'
        },
        features: ['Live Migration', 'Custom Machine Types', 'Sustained Use Discounts']
      }
    ];
  };

  const generateVariousServiceTypes = () => {
    return [
      // Compute service
      {
        id: 'compute-service',
        provider: 'AWS',
        name: 'Compute Service',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 8,
            memory: 32,
            storage: 100,
            networkPerformance: '25 Gbps'
          }
        },
        pricing: { hourly: 0.4, monthly: 292, annual: 3504, region: 'us-east-1' },
        availability: { regions: ['us-east-1'], uptime: 99.99, sla: '99.99%' },
        features: ['High Performance']
      },
      // Storage service
      {
        id: 'storage-service',
        provider: 'Azure',
        name: 'Storage Service',
        category: 'storage',
        specifications: {
          storage: {
            capacity: 1000,
            iops: 20000,
            throughput: 500,
            durability: 99.999999999
          }
        },
        pricing: { hourly: 0.1, monthly: 73, annual: 876, region: 'East US' },
        availability: { regions: ['East US'], uptime: 99.9, sla: '99.9%' },
        features: ['High IOPS']
      },
      // Database service
      {
        id: 'database-service',
        provider: 'GCP',
        name: 'Database Service',
        category: 'database',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 8,
            storage: 50,
            networkPerformance: 'High'
          },
          database: {
            engine: 'PostgreSQL',
            version: '13',
            maxConnections: 100,
            backupRetention: 7
          }
        },
        pricing: { hourly: 0.2, monthly: 146, annual: 1752, region: 'us-central1' },
        availability: { regions: ['us-central1'], uptime: 99.95, sla: '99.95%' },
        features: ['Automated Backups', 'High Availability']
      }
    ];
  };

  test('Property 5.1: For any available performance data, CPU, memory, and network specifications must be displayed', () => {
    const services = generateTestServices();
    
    services.forEach(service => {
      const metrics = performanceEngine.processPerformanceMetrics(service);
      
      // CPU specifications must be displayed
      expect(metrics.cpu).toBeDefined();
      expect(metrics.cpu.score).toBeGreaterThanOrEqual(0);
      expect(metrics.cpu.score).toBeLessThanOrEqual(100);
      expect(metrics.cpu.benchmarkType).toBeDefined();
      
      if (service.specifications.compute?.vcpus) {
        expect(metrics.cpu.rawValue).toBe(service.specifications.compute.vcpus);
        expect(metrics.cpu.unit).toBe('vCPUs');
      }
      
      // Memory specifications must be displayed
      expect(metrics.memory).toBeDefined();
      expect(metrics.memory.score).toBeGreaterThanOrEqual(0);
      expect(metrics.memory.score).toBeLessThanOrEqual(100);
      
      if (service.specifications.compute?.memory) {
        expect(metrics.memory.bandwidth).toBeGreaterThan(0);
        expect(metrics.memory.latency).toBeGreaterThan(0);
        expect(metrics.memory.type).toBeDefined();
      }
      
      // Network specifications must be displayed
      expect(metrics.network).toBeDefined();
      expect(metrics.network.score).toBeGreaterThanOrEqual(0);
      expect(metrics.network.score).toBeLessThanOrEqual(100);
      
      if (service.specifications.compute?.networkPerformance) {
        expect(metrics.network.bandwidth).toBeGreaterThan(0);
        expect(metrics.network.latency).toBeGreaterThan(0);
      }
    });
  });

  test('Property 5.2: For any performance data, scores must be calculated based on standardized benchmarks', () => {
    const services = generateTestServices();
    
    services.forEach(service => {
      const metrics = performanceEngine.processPerformanceMetrics(service);
      
      // All scores must be normalized to 0-100 scale
      expect(metrics.cpu.score).toBeGreaterThanOrEqual(0);
      expect(metrics.cpu.score).toBeLessThanOrEqual(100);
      expect(metrics.memory.score).toBeGreaterThanOrEqual(0);
      expect(metrics.memory.score).toBeLessThanOrEqual(100);
      expect(metrics.storage.score).toBeGreaterThanOrEqual(0);
      expect(metrics.storage.score).toBeLessThanOrEqual(100);
      expect(metrics.network.score).toBeGreaterThanOrEqual(0);
      expect(metrics.network.score).toBeLessThanOrEqual(100);
      expect(metrics.overall).toBeGreaterThanOrEqual(0);
      expect(metrics.overall).toBeLessThanOrEqual(100);
      
      // Scores must be numeric
      expect(typeof metrics.cpu.score).toBe('number');
      expect(typeof metrics.memory.score).toBe('number');
      expect(typeof metrics.storage.score).toBe('number');
      expect(typeof metrics.network.score).toBe('number');
      expect(typeof metrics.overall).toBe('number');
      
      // Scores must not be NaN
      expect(isNaN(metrics.cpu.score)).toBe(false);
      expect(isNaN(metrics.memory.score)).toBe(false);
      expect(isNaN(metrics.storage.score)).toBe(false);
      expect(isNaN(metrics.network.score)).toBe(false);
      expect(isNaN(metrics.overall)).toBe(false);
    });
  });

  test('Property 5.3: For any performance comparison, services must be ranked consistently by performance scores', () => {
    const services = generateTestServices();
    
    const comparisons = performanceEngine.comparePerformance(services);
    
    // Verify ranking consistency
    expect(comparisons).toHaveLength(services.length);
    
    // Rankings must be sequential starting from 1
    comparisons.forEach((comparison, index) => {
      expect(comparison.performanceRank).toBe(index + 1);
    });
    
    // Services must be sorted by overall performance score (highest first)
    for (let i = 1; i < comparisons.length; i++) {
      expect(comparisons[i - 1].metrics.overall).toBeGreaterThanOrEqual(comparisons[i].metrics.overall);
    }
    
    // Each comparison must have valid structure
    comparisons.forEach(comparison => {
      expect(comparison.serviceId).toBeDefined();
      expect(comparison.serviceName).toBeDefined();
      expect(comparison.provider).toBeDefined();
      expect(comparison.category).toBeDefined();
      expect(comparison.metrics).toBeDefined();
      expect(comparison.performanceRank).toBeGreaterThan(0);
      expect(Array.isArray(comparison.missingMetrics)).toBe(true);
    });
  });

  test('Property 5.4: For any incomplete performance data, system must indicate missing metrics', () => {
    const incompleteServices = [
      {
        id: 'no-compute',
        provider: 'AWS',
        name: 'No Compute Specs',
        category: 'compute',
        specifications: {}, // No compute specifications
        pricing: { hourly: 0.05, monthly: 36.5, annual: 438, region: 'us-east-1' },
        availability: { regions: ['us-east-1'], uptime: 99.9, sla: '99.9%' },
        features: []
      },
      {
        id: 'partial-specs',
        provider: 'Azure',
        name: 'Partial Specs',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 4
            // Missing storage and networkPerformance
          }
        },
        pricing: { hourly: 0.08, monthly: 58.4, annual: 700.8, region: 'East US' },
        availability: { regions: ['East US'], uptime: 99.95, sla: '99.95%' },
        features: []
      }
    ];
    
    const comparisons = performanceEngine.comparePerformance(incompleteServices);
    
    comparisons.forEach(comparison => {
      // Services with missing data should have missing metrics indicated
      if (comparison.serviceId === 'no-compute') {
        // Should have missing CPU, memory, and network specifications
        expect(comparison.missingMetrics.length).toBeGreaterThan(0);
      }
      
      if (comparison.serviceId === 'partial-specs') {
        // Should handle partial specifications gracefully
        expect(comparison.metrics.cpu.score).toBeGreaterThan(0); // Has vCPUs
        expect(comparison.metrics.memory.score).toBeGreaterThan(0); // Has memory
      }
    });
  });

  test('Property 5.5: For any service type, performance evaluation must handle different categories consistently', () => {
    const variousServices = generateVariousServiceTypes();
    
    variousServices.forEach(service => {
      const metrics = performanceEngine.processPerformanceMetrics(service);
      
      // All services must have performance metrics structure
      expect(metrics).toHaveProperty('cpu');
      expect(metrics).toHaveProperty('memory');
      expect(metrics).toHaveProperty('storage');
      expect(metrics).toHaveProperty('network');
      expect(metrics).toHaveProperty('overall');
      
      // Category-specific handling
      if (service.category === 'compute') {
        // Compute services should have meaningful CPU and memory scores
        if (service.specifications.compute) {
          expect(metrics.cpu.score).toBeGreaterThan(0);
          expect(metrics.memory.score).toBeGreaterThan(0);
        }
      }
      
      if (service.category === 'storage') {
        // Storage services should have meaningful storage scores
        if (service.specifications.storage) {
          expect(metrics.storage.score).toBeGreaterThan(0);
          expect(metrics.storage.iops).toBeDefined();
          expect(metrics.storage.throughput).toBeDefined();
          expect(metrics.storage.type).toBeDefined();
        }
      }
      
      if (service.category === 'database') {
        // Database services should have compute and storage metrics
        if (service.specifications.compute) {
          expect(metrics.cpu.score).toBeGreaterThan(0);
          expect(metrics.memory.score).toBeGreaterThan(0);
        }
      }
    });
  });

  test('Property 5.6: For any provider, performance evaluation must apply consistent provider-specific adjustments', () => {
    const sameSpecServices = [
      {
        id: 'aws-standard',
        provider: 'AWS',
        name: 'AWS Standard',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 4,
            memory: 8,
            storage: 50,
            networkPerformance: '10 Gbps'
          }
        },
        pricing: { hourly: 0.16, monthly: 116.8, annual: 1401.6, region: 'us-east-1' },
        availability: { regions: ['us-east-1'], uptime: 99.99, sla: '99.99%' },
        features: []
      },
      {
        id: 'azure-standard',
        provider: 'Azure',
        name: 'Azure Standard',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 4,
            memory: 8,
            storage: 50,
            networkPerformance: '10 Gbps'
          }
        },
        pricing: { hourly: 0.16, monthly: 116.8, annual: 1401.6, region: 'East US' },
        availability: { regions: ['East US'], uptime: 99.95, sla: '99.95%' },
        features: []
      },
      {
        id: 'gcp-standard',
        provider: 'GCP',
        name: 'GCP Standard',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 4,
            memory: 8,
            storage: 50,
            networkPerformance: '10 Gbps'
          }
        },
        pricing: { hourly: 0.16, monthly: 116.8, annual: 1401.6, region: 'us-central1' },
        availability: { regions: ['us-central1'], uptime: 99.9, sla: '99.9%' },
        features: []
      }
    ];
    
    const awsMetrics = performanceEngine.processPerformanceMetrics(sameSpecServices[0]);
    const azureMetrics = performanceEngine.processPerformanceMetrics(sameSpecServices[1]);
    const gcpMetrics = performanceEngine.processPerformanceMetrics(sameSpecServices[2]);
    
    // Provider-specific adjustments should be applied consistently
    // GCP should have slightly higher CPU performance due to provider multiplier
    expect(gcpMetrics.cpu.score).toBeGreaterThanOrEqual(awsMetrics.cpu.score);
    
    // Azure should have slightly lower CPU performance
    expect(awsMetrics.cpu.score).toBeGreaterThanOrEqual(azureMetrics.cpu.score);
    
    // All should have valid scores
    expect(awsMetrics.overall).toBeGreaterThan(0);
    expect(azureMetrics.overall).toBeGreaterThan(0);
    expect(gcpMetrics.overall).toBeGreaterThan(0);
    
    // Network performance should be parsed consistently
    expect(awsMetrics.network.bandwidth).toBe(10);
    expect(azureMetrics.network.bandwidth).toBe(10);
    expect(gcpMetrics.network.bandwidth).toBe(10);
  });

  test('Property 5.7: For any performance weights, overall score calculation must be mathematically correct', () => {
    const service = generateTestServices()[0];
    
    // Test with different weight configurations
    const weightConfigurations = [
      { cpu: 0.4, memory: 0.25, storage: 0.25, network: 0.1 },
      { cpu: 0.5, memory: 0.2, storage: 0.2, network: 0.1 },
      { cpu: 0.3, memory: 0.3, storage: 0.3, network: 0.1 },
      { cpu: 0.25, memory: 0.25, storage: 0.25, network: 0.25 }
    ];
    
    weightConfigurations.forEach(weights => {
      performanceEngine.setPerformanceWeights(weights);
      const metrics = performanceEngine.processPerformanceMetrics(service);
      
      // Calculate expected overall score manually
      const expectedOverall = (
        (metrics.cpu.score * weights.cpu) +
        (metrics.memory.score * weights.memory) +
        (metrics.storage.score * weights.storage) +
        (metrics.network.score * weights.network)
      );
      
      // Allow for small rounding differences
      expect(Math.abs(metrics.overall - Math.round(expectedOverall))).toBeLessThanOrEqual(1);
    });
  });

  test('Property 5.8: For any network performance string, parsing must be consistent and accurate', () => {
    const networkPerformanceTestCases = [
      { input: 'Up to 10 Gigabit', expectedBandwidth: 10 },
      { input: '25 Gbps', expectedBandwidth: 25 },
      { input: 'High', expectedBandwidth: 25 },
      { input: 'Moderate', expectedBandwidth: 5 },
      { input: 'Low', expectedBandwidth: 1 },
      { input: 'Very High', expectedBandwidth: 100 },
      { input: '100 Gigabit', expectedBandwidth: 100 },
      { input: 'Enhanced', expectedBandwidth: 10 },
      { input: 'up to 4 gbps', expectedBandwidth: 4 },
      { input: 'Unknown format', expectedBandwidth: 1 }
    ];
    
    networkPerformanceTestCases.forEach(testCase => {
      const testService = {
        id: 'network-test',
        provider: 'AWS',
        name: 'Network Test',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 4,
            storage: 0,
            networkPerformance: testCase.input
          }
        },
        pricing: { hourly: 0.05, monthly: 36.5, annual: 438, region: 'us-east-1' },
        availability: { regions: ['us-east-1'], uptime: 99.9, sla: '99.9%' },
        features: []
      };
      
      const metrics = performanceEngine.processPerformanceMetrics(testService);
      
      // Network bandwidth should be parsed correctly
      expect(metrics.network.bandwidth).toBe(testCase.expectedBandwidth);
      
      // Network score should be calculated based on bandwidth
      const expectedScore = Math.min(100, (testCase.expectedBandwidth / 100) * 100);
      expect(metrics.network.score).toBe(Math.round(expectedScore));
    });
  });

  test('Property 5.9: For any storage specifications, IOPS and throughput must be evaluated correctly', () => {
    const storageTestCases = [
      {
        iops: 80000,
        throughput: 2000,
        expectedScore: 100, // Maximum performance
        expectedType: 'NVMe SSD'
      },
      {
        iops: 20000,
        throughput: 800,
        expectedScore: Math.round((20000/80000 * 100 * 0.6) + (800/2000 * 100 * 0.4)), // Weighted score
        expectedType: 'Premium SSD'
      },
      {
        iops: 5000,
        throughput: 200,
        expectedScore: Math.round((5000/80000 * 100 * 0.6) + (200/2000 * 100 * 0.4)),
        expectedType: 'Standard SSD'
      },
      {
        iops: 500,
        throughput: 50,
        expectedScore: Math.round((500/80000 * 100 * 0.6) + (50/2000 * 100 * 0.4)),
        expectedType: 'HDD'
      }
    ];
    
    storageTestCases.forEach(testCase => {
      const storageService = {
        id: 'storage-test',
        provider: 'AWS',
        name: 'Storage Test',
        category: 'storage',
        specifications: {
          storage: {
            capacity: 1000,
            iops: testCase.iops,
            throughput: testCase.throughput,
            durability: 99.999999999
          }
        },
        pricing: { hourly: 0.1, monthly: 73, annual: 876, region: 'us-east-1' },
        availability: { regions: ['us-east-1'], uptime: 99.9, sla: '99.9%' },
        features: []
      };
      
      const metrics = performanceEngine.processPerformanceMetrics(storageService);
      
      // Storage score should be calculated correctly
      expect(metrics.storage.score).toBe(testCase.expectedScore);
      
      // Storage type should be determined correctly
      expect(metrics.storage.type).toBe(testCase.expectedType);
      
      // IOPS and throughput should be preserved
      expect(metrics.storage.iops).toBe(testCase.iops);
      expect(metrics.storage.throughput).toBe(testCase.throughput);
    });
  });

  test('Property 5.10: For any benchmark standardization, scores must be normalized to 0-100 scale', () => {
    const benchmarkTestCases = [
      { value: 25000, type: 'PassMark', category: 'cpu' },
      { value: 4000, type: 'Geekbench', category: 'cpu' },
      { value: 100, type: 'SPEC', category: 'cpu' },
      { value: 50, type: 'Unknown', category: 'cpu' }
    ];
    
    benchmarkTestCases.forEach(testCase => {
      const score = performanceEngine.standardizeBenchmarkScore(
        testCase.value,
        testCase.type,
        testCase.category
      );
      
      // Score must be within 0-100 range
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
      
      // Score must be numeric
      expect(typeof score).toBe('number');
      expect(isNaN(score)).toBe(false);
    });
  });

  test('Property 5.11: For any missing data handling, default values must be reasonable and consistent', () => {
    const incompleteService = {
      id: 'incomplete-service',
      provider: 'AWS',
      name: 'Incomplete Service',
      category: 'compute',
      specifications: {
        compute: {
          vcpus: 2,
          memory: 4
          // Missing storage and networkPerformance
        }
      },
      pricing: { hourly: 0.05, monthly: 36.5, annual: 438, region: 'us-east-1' },
      availability: { regions: ['us-east-1'], uptime: 99.9, sla: '99.9%' },
      features: []
    };
    
    const missingMetrics = [];
    const defaultMetrics = performanceEngine.handleMissingData(incompleteService, missingMetrics);
    
    // Default metrics should have reasonable values
    expect(defaultMetrics.cpu.score).toBeGreaterThan(0);
    expect(defaultMetrics.memory.score).toBeGreaterThan(0);
    expect(defaultMetrics.storage.score).toBeGreaterThanOrEqual(0);
    expect(defaultMetrics.network.score).toBeGreaterThanOrEqual(0);
    expect(defaultMetrics.overall).toBeGreaterThan(0);
    
    // All scores should be within valid range
    expect(defaultMetrics.cpu.score).toBeLessThanOrEqual(100);
    expect(defaultMetrics.memory.score).toBeLessThanOrEqual(100);
    expect(defaultMetrics.storage.score).toBeLessThanOrEqual(100);
    expect(defaultMetrics.network.score).toBeLessThanOrEqual(100);
    expect(defaultMetrics.overall).toBeLessThanOrEqual(100);
    
    // Should use available data when possible
    expect(defaultMetrics.cpu.rawValue).toBe(2); // Uses available vCPUs
    expect(defaultMetrics.cpu.unit).toBe('vCPUs');
  });

  test('Property 5.12: For any performance insights generation, recommendations must be relevant and actionable', () => {
    const services = generateTestServices();
    const comparisons = performanceEngine.comparePerformance(services);
    const insights = performanceEngine.generatePerformanceInsights(comparisons);
    
    // Insights structure must be valid
    expect(insights).toHaveProperty('topPerformer');
    expect(insights).toHaveProperty('insights');
    expect(insights).toHaveProperty('recommendations');
    
    // Top performer must be the highest-ranked service
    expect(insights.topPerformer).toBe(comparisons[0]);
    expect(insights.topPerformer.performanceRank).toBe(1);
    
    // Insights must be an array of strings
    expect(Array.isArray(insights.insights)).toBe(true);
    insights.insights.forEach(insight => {
      expect(typeof insight).toBe('string');
      expect(insight.length).toBeGreaterThan(0);
    });
    
    // Recommendations must be an array of strings
    expect(Array.isArray(insights.recommendations)).toBe(true);
    insights.recommendations.forEach(recommendation => {
      expect(typeof recommendation).toBe('string');
      expect(recommendation.length).toBeGreaterThan(0);
    });
  });

  test('Property 5.13: For any performance evaluation, results must be deterministic for identical inputs', () => {
    const service = generateTestServices()[0];
    
    // Process the same service multiple times
    const metrics1 = performanceEngine.processPerformanceMetrics(service);
    const metrics2 = performanceEngine.processPerformanceMetrics(service);
    const metrics3 = performanceEngine.processPerformanceMetrics(service);
    
    // Results should be identical
    expect(metrics1.cpu.score).toBe(metrics2.cpu.score);
    expect(metrics1.memory.score).toBe(metrics2.memory.score);
    expect(metrics1.storage.score).toBe(metrics2.storage.score);
    expect(metrics1.network.score).toBe(metrics2.network.score);
    expect(metrics1.overall).toBe(metrics2.overall);
    
    expect(metrics2.cpu.score).toBe(metrics3.cpu.score);
    expect(metrics2.memory.score).toBe(metrics3.memory.score);
    expect(metrics2.storage.score).toBe(metrics3.storage.score);
    expect(metrics2.network.score).toBe(metrics3.network.score);
    expect(metrics2.overall).toBe(metrics3.overall);
  });

  test('Property 5.14: For any performance comparison, edge cases must be handled gracefully', () => {
    // Test with single service
    const singleService = [generateTestServices()[0]];
    const singleComparison = performanceEngine.comparePerformance(singleService);
    
    expect(singleComparison).toHaveLength(1);
    expect(singleComparison[0].performanceRank).toBe(1);
    expect(singleComparison[0].metrics.overall).toBeGreaterThan(0);
    
    // Test with identical services
    const identicalServices = [
      generateTestServices()[0],
      { ...generateTestServices()[0], id: 'duplicate-service', name: 'Duplicate Service' }
    ];
    
    const identicalComparison = performanceEngine.comparePerformance(identicalServices);
    
    expect(identicalComparison).toHaveLength(2);
    expect(identicalComparison[0].performanceRank).toBe(1);
    expect(identicalComparison[1].performanceRank).toBe(2);
    
    // Services with identical specs should have identical performance scores
    expect(identicalComparison[0].metrics.overall).toBe(identicalComparison[1].metrics.overall);
    
    // Test with extreme values
    const extremeService = {
      id: 'extreme-service',
      provider: 'AWS',
      name: 'Extreme Service',
      category: 'compute',
      specifications: {
        compute: {
          vcpus: 128, // Very high
          memory: 1024, // Very high
          storage: 10000, // Very high
          networkPerformance: '100 Gbps' // Maximum
        }
      },
      pricing: { hourly: 10, monthly: 7300, annual: 87600, region: 'us-east-1' },
      availability: { regions: ['us-east-1'], uptime: 99.99, sla: '99.99%' },
      features: []
    };
    
    const extremeMetrics = performanceEngine.processPerformanceMetrics(extremeService);
    
    // Should handle extreme values without errors
    expect(extremeMetrics.cpu.score).toBeGreaterThan(0);
    expect(extremeMetrics.cpu.score).toBeLessThanOrEqual(100);
    expect(extremeMetrics.memory.score).toBeGreaterThan(0);
    expect(extremeMetrics.memory.score).toBeLessThanOrEqual(100);
    expect(extremeMetrics.network.score).toBe(100); // Should cap at 100
    expect(extremeMetrics.overall).toBeGreaterThan(0);
    expect(extremeMetrics.overall).toBeLessThanOrEqual(100);
  });
});

describe('Performance Evaluation Consistency Integration Tests', () => {
  test('should integrate with performance evaluation engine service', () => {
    const engine = getPerformanceEvaluationEngine();
    
    // Verify engine methods exist and work correctly
    expect(typeof engine.processPerformanceMetrics).toBe('function');
    expect(typeof engine.comparePerformance).toBe('function');
    expect(typeof engine.handleMissingData).toBe('function');
    expect(typeof engine.standardizeBenchmarkScore).toBe('function');
    expect(typeof engine.generatePerformanceInsights).toBe('function');
  });

  test('should have consistent performance evaluation interfaces across components', () => {
    const fs = require('fs');
    const engineContent = fs.readFileSync('server/services/performanceEvaluationEngine.ts', 'utf8');
    
    // Verify performance interfaces are defined
    expect(engineContent).toContain('interface PerformanceMetrics');
    expect(engineContent).toContain('interface PerformanceComparison');
    expect(engineContent).toContain('interface BenchmarkStandards');
    
    // Verify key methods are implemented
    expect(engineContent).toContain('processPerformanceMetrics');
    expect(engineContent).toContain('comparePerformance');
    expect(engineContent).toContain('handleMissingData');
    expect(engineContent).toContain('standardizeBenchmarkScore');
  });
});