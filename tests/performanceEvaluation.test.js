// Unit tests for performance evaluation engine

const { getPerformanceEvaluationEngine } = require('../server/services/performanceEvaluationEngine');

describe('Performance Evaluation Engine', () => {
  let performanceEngine;

  beforeEach(() => {
    performanceEngine = getPerformanceEvaluationEngine();
  });

  const generateTestServices = () => {
    return [
      {
        id: 'aws-ec2-c5-large',
        provider: 'AWS',
        name: 'EC2 c5.large',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 4,
            storage: 0,
            networkPerformance: 'Up to 10 Gigabit'
          }
        },
        pricing: {
          hourly: 0.085,
          monthly: 62.05,
          annual: 744.6,
          region: 'us-east-1'
        },
        availability: {
          regions: ['us-east-1', 'us-west-2'],
          uptime: 99.99,
          sla: '99.99%'
        },
        features: ['Enhanced Networking', 'EBS Optimized']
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
          regions: ['East US', 'West US 2'],
          uptime: 99.95,
          sla: '99.95%'
        },
        features: ['Premium Storage', 'Accelerated Networking']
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
            networkPerformance: '10 Gbps'
          }
        },
        pricing: {
          hourly: 0.095,
          monthly: 69.35,
          annual: 832.2,
          region: 'us-central1'
        },
        availability: {
          regions: ['us-central1', 'europe-west1'],
          uptime: 99.9,
          sla: '99.9%'
        },
        features: ['Live Migration', 'Custom Machine Types']
      }
    ];
  };

  test('should process performance metrics for a service', () => {
    const services = generateTestServices();
    const service = services[0]; // AWS service

    const metrics = performanceEngine.processPerformanceMetrics(service);

    // Verify structure
    expect(metrics).toHaveProperty('cpu');
    expect(metrics).toHaveProperty('memory');
    expect(metrics).toHaveProperty('storage');
    expect(metrics).toHaveProperty('network');
    expect(metrics).toHaveProperty('overall');

    // Verify CPU metrics
    expect(metrics.cpu.score).toBeGreaterThan(0);
    expect(metrics.cpu.score).toBeLessThanOrEqual(100);
    expect(metrics.cpu.benchmarkType).toBe('vCPU-based estimation');
    expect(metrics.cpu.rawValue).toBe(2);
    expect(metrics.cpu.unit).toBe('vCPUs');

    // Verify memory metrics
    expect(metrics.memory.score).toBeGreaterThan(0);
    expect(metrics.memory.score).toBeLessThanOrEqual(100);
    expect(metrics.memory.bandwidth).toBeGreaterThan(0);
    expect(metrics.memory.latency).toBeGreaterThan(0);

    // Verify network metrics
    expect(metrics.network.score).toBeGreaterThan(0);
    expect(metrics.network.score).toBeLessThanOrEqual(100);
    expect(metrics.network.bandwidth).toBe(10); // Parsed from "Up to 10 Gigabit"

    // Verify overall score
    expect(metrics.overall).toBeGreaterThan(0);
    expect(metrics.overall).toBeLessThanOrEqual(100);
  });

  test('should compare performance across multiple services', () => {
    const services = generateTestServices();

    const comparisons = performanceEngine.comparePerformance(services);

    // Verify structure
    expect(comparisons).toHaveLength(3);
    
    comparisons.forEach((comparison, index) => {
      expect(comparison).toHaveProperty('serviceId');
      expect(comparison).toHaveProperty('serviceName');
      expect(comparison).toHaveProperty('provider');
      expect(comparison).toHaveProperty('category');
      expect(comparison).toHaveProperty('metrics');
      expect(comparison).toHaveProperty('performanceRank');
      expect(comparison).toHaveProperty('missingMetrics');

      // Verify ranking
      expect(comparison.performanceRank).toBe(index + 1);
    });

    // Verify sorting (highest performance first)
    for (let i = 1; i < comparisons.length; i++) {
      expect(comparisons[i - 1].metrics.overall).toBeGreaterThanOrEqual(comparisons[i].metrics.overall);
    }
  });

  test('should handle missing performance data gracefully', () => {
    const serviceWithMissingData = {
      id: 'incomplete-service',
      provider: 'AWS',
      name: 'Incomplete Service',
      category: 'compute',
      specifications: {}, // No specifications
      pricing: {
        hourly: 0.05,
        monthly: 36.5,
        annual: 438,
        region: 'us-east-1'
      },
      availability: {
        regions: ['us-east-1'],
        uptime: 99.9,
        sla: '99.9%'
      },
      features: []
    };

    const metrics = performanceEngine.handleMissingData(serviceWithMissingData, []);

    // Should return default metrics
    expect(metrics.cpu.score).toBe(50);
    expect(metrics.memory.score).toBe(50);
    expect(metrics.storage.score).toBe(50);
    expect(metrics.network.score).toBe(50);
    expect(metrics.overall).toBe(50);
  });

  test('should parse network performance strings correctly', () => {
    const testCases = [
      { input: 'Up to 10 Gigabit', expected: 10 },
      { input: '25 Gbps', expected: 25 },
      { input: 'High', expected: 25 },
      { input: 'Moderate', expected: 5 },
      { input: 'Low', expected: 1 },
      { input: 'Very High', expected: 100 },
      { input: 'Unknown format', expected: 1 }
    ];

    testCases.forEach(testCase => {
      // Create a test service with the network performance string
      const testService = {
        id: 'test-service',
        provider: 'AWS',
        name: 'Test Service',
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
      expect(metrics.network.bandwidth).toBe(testCase.expected);
    });
  });

  test('should standardize benchmark scores correctly', () => {
    // Test CPU benchmark standardization
    const passMarkScore = performanceEngine.standardizeBenchmarkScore(25000, 'PassMark', 'cpu');
    expect(passMarkScore).toBeGreaterThan(0);
    expect(passMarkScore).toBeLessThanOrEqual(100);

    const geekbenchScore = performanceEngine.standardizeBenchmarkScore(4000, 'Geekbench', 'cpu');
    expect(geekbenchScore).toBeGreaterThan(0);
    expect(geekbenchScore).toBeLessThanOrEqual(100);

    // Test unknown benchmark type
    const unknownScore = performanceEngine.standardizeBenchmarkScore(50, 'Unknown', 'cpu');
    expect(unknownScore).toBe(50);
  });

  test('should set and get performance weights correctly', () => {
    const newWeights = {
      cpu: 0.5,
      memory: 0.2,
      storage: 0.2,
      network: 0.1
    };

    performanceEngine.setPerformanceWeights(newWeights);
    const retrievedWeights = performanceEngine.getPerformanceWeights();

    expect(retrievedWeights).toEqual(newWeights);
  });

  test('should reject invalid performance weights', () => {
    const invalidWeights = {
      cpu: 0.6,
      memory: 0.3,
      storage: 0.2,
      network: 0.1
    }; // Sum = 1.2, should be 1.0

    expect(() => {
      performanceEngine.setPerformanceWeights(invalidWeights);
    }).toThrow('Performance weights must sum to 1.0');
  });

  test('should generate performance insights and recommendations', () => {
    const services = generateTestServices();
    const comparisons = performanceEngine.comparePerformance(services);
    
    const insights = performanceEngine.generatePerformanceInsights(comparisons);

    expect(insights).toHaveProperty('topPerformer');
    expect(insights).toHaveProperty('insights');
    expect(insights).toHaveProperty('recommendations');

    expect(insights.topPerformer).toBe(comparisons[0]);
    expect(Array.isArray(insights.insights)).toBe(true);
    expect(Array.isArray(insights.recommendations)).toBe(true);
  });

  test('should estimate storage performance for compute instances', () => {
    const serviceWithStorage = {
      id: 'storage-service',
      provider: 'AWS',
      name: 'Storage Service',
      category: 'compute',
      specifications: {
        compute: {
          vcpus: 4,
          memory: 16,
          storage: 100, // 100 GB storage
          networkPerformance: 'High'
        }
      },
      pricing: { hourly: 0.2, monthly: 146, annual: 1752, region: 'us-east-1' },
      availability: { regions: ['us-east-1'], uptime: 99.9, sla: '99.9%' },
      features: []
    };

    const metrics = performanceEngine.processPerformanceMetrics(serviceWithStorage);

    expect(metrics.storage.score).toBeGreaterThan(0);
    expect(metrics.storage.iops).toBeGreaterThan(0);
    expect(metrics.storage.throughput).toBeGreaterThan(0);
    expect(metrics.storage.type).toBeDefined();
  });

  test('should handle different provider performance characteristics', () => {
    const services = generateTestServices();
    
    // Process metrics for each provider
    const awsMetrics = performanceEngine.processPerformanceMetrics(services[0]); // AWS
    const azureMetrics = performanceEngine.processPerformanceMetrics(services[1]); // Azure
    const gcpMetrics = performanceEngine.processPerformanceMetrics(services[2]); // GCP

    // All should have valid metrics
    expect(awsMetrics.overall).toBeGreaterThan(0);
    expect(azureMetrics.overall).toBeGreaterThan(0);
    expect(gcpMetrics.overall).toBeGreaterThan(0);

    // GCP should have slightly higher CPU performance due to provider multiplier
    expect(gcpMetrics.cpu.score).toBeGreaterThanOrEqual(awsMetrics.cpu.score);
  });

  test('should determine storage types correctly', () => {
    const testCases = [
      { iops: 80000, throughput: 2000, expected: 'NVMe SSD' },
      { iops: 20000, throughput: 800, expected: 'Premium SSD' },
      { iops: 5000, throughput: 200, expected: 'Standard SSD' },
      { iops: 500, throughput: 50, expected: 'HDD' }
    ];

    testCases.forEach(testCase => {
      const service = {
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

      const metrics = performanceEngine.processPerformanceMetrics(service);
      expect(metrics.storage.type).toBe(testCase.expected);
    });
  });
});

describe('Performance Evaluation Integration Tests', () => {
  test('should integrate with performance evaluation engine service', () => {
    const engine = getPerformanceEvaluationEngine();
    
    // Verify engine methods exist
    expect(typeof engine.processPerformanceMetrics).toBe('function');
    expect(typeof engine.comparePerformance).toBe('function');
    expect(typeof engine.handleMissingData).toBe('function');
    expect(typeof engine.standardizeBenchmarkScore).toBe('function');
    expect(typeof engine.setPerformanceWeights).toBe('function');
    expect(typeof engine.getPerformanceWeights).toBe('function');
    expect(typeof engine.generatePerformanceInsights).toBe('function');
  });

  test('should have consistent performance interfaces', () => {
    const fs = require('fs');
    const engineContent = fs.readFileSync('server/services/performanceEvaluationEngine.ts', 'utf8');
    
    // Verify performance interfaces are defined
    expect(engineContent).toContain('interface PerformanceMetrics');
    expect(engineContent).toContain('interface PerformanceComparison');
    expect(engineContent).toContain('interface BenchmarkStandards');
  });
});