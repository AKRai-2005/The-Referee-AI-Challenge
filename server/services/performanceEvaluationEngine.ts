// Performance evaluation engine for processing and scoring performance metrics

import { CloudService, ServiceCategory, CloudProvider } from '../../src/types';

export interface PerformanceMetrics {
  cpu: {
    score: number;          // 0-100 normalized score
    benchmarkType: string;  // e.g., 'PassMark', 'Geekbench', 'SPEC'
    rawValue?: number;      // Original benchmark value
    unit?: string;          // e.g., 'points', 'ops/sec'
  };
  memory: {
    score: number;          // 0-100 normalized score
    bandwidth?: number;     // GB/s
    latency?: number;       // nanoseconds
    type?: string;          // e.g., 'DDR4', 'DDR5'
  };
  storage: {
    score: number;          // 0-100 normalized score
    iops?: number;          // Input/Output operations per second
    throughput?: number;    // MB/s
    type?: string;          // e.g., 'SSD', 'NVMe', 'HDD'
  };
  network: {
    score: number;          // 0-100 normalized score
    bandwidth?: number;     // Gbps
    latency?: number;       // milliseconds
    packetLoss?: number;    // percentage
  };
  overall: number;          // 0-100 weighted overall performance score
}

export interface PerformanceComparison {
  serviceId: string;
  serviceName: string;
  provider: CloudProvider;
  category: ServiceCategory;
  metrics: PerformanceMetrics;
  performanceRank: number;
  missingMetrics: string[];
}

export interface BenchmarkStandards {
  cpu: {
    [key: string]: {
      min: number;
      max: number;
      unit: string;
      description: string;
    };
  };
  memory: {
    bandwidth: { min: number; max: number; unit: string };
    latency: { min: number; max: number; unit: string };
  };
  storage: {
    iops: { min: number; max: number; unit: string };
    throughput: { min: number; max: number; unit: string };
  };
  network: {
    bandwidth: { min: number; max: number; unit: string };
    latency: { min: number; max: number; unit: string };
  };
}

export class PerformanceEvaluationEngine {
  private benchmarkStandards: BenchmarkStandards;
  private performanceWeights: {
    cpu: number;
    memory: number;
    storage: number;
    network: number;
  };

  constructor() {
    // Initialize benchmark standards first
    this.benchmarkStandards = {
      cpu: {},
      memory: {
        bandwidth: { min: 10, max: 200, unit: 'GB/s' },
        latency: { min: 50, max: 200, unit: 'ns' }
      },
      storage: {
        iops: { min: 100, max: 80000, unit: 'IOPS' },
        throughput: { min: 50, max: 2000, unit: 'MB/s' }
      },
      network: {
        bandwidth: { min: 0.1, max: 100, unit: 'Gbps' },
        latency: { min: 0.1, max: 10, unit: 'ms' }
      }
    };
    
    this.initializeBenchmarkStandards();
    this.performanceWeights = {
      cpu: 0.4,      // 40% weight for CPU performance
      memory: 0.25,  // 25% weight for memory performance
      storage: 0.25, // 25% weight for storage performance
      network: 0.1   // 10% weight for network performance
    };
  }

  /**
   * Process and normalize performance metrics for a service
   */
  processPerformanceMetrics(service: CloudService): PerformanceMetrics {
    const missingMetrics: string[] = [];
    
    // Process CPU metrics
    const cpuMetrics = this.processCpuMetrics(service, missingMetrics);
    
    // Process memory metrics
    const memoryMetrics = this.processMemoryMetrics(service, missingMetrics);
    
    // Process storage metrics
    const storageMetrics = this.processStorageMetrics(service, missingMetrics);
    
    // Process network metrics
    const networkMetrics = this.processNetworkMetrics(service, missingMetrics);
    
    // Calculate overall performance score
    const overall = this.calculateOverallScore(cpuMetrics, memoryMetrics, storageMetrics, networkMetrics);
    
    return {
      cpu: cpuMetrics,
      memory: memoryMetrics,
      storage: storageMetrics,
      network: networkMetrics,
      overall
    };
  }

  /**
   * Process CPU performance metrics
   */
  private processCpuMetrics(service: CloudService, missingMetrics: string[]): PerformanceMetrics['cpu'] {
    if (!service.specifications.compute) {
      missingMetrics.push('CPU specifications');
      return {
        score: 0,
        benchmarkType: 'unknown'
      };
    }

    const compute = service.specifications.compute;
    
    // Estimate CPU performance based on vCPUs and provider-specific multipliers
    const providerMultipliers = {
      AWS: 1.0,    // Baseline
      Azure: 0.95, // Slightly lower performance per vCPU
      GCP: 1.05    // Slightly higher performance per vCPU
    };

    const baseScore = compute.vcpus * 100; // Base score per vCPU
    const providerMultiplier = providerMultipliers[service.provider] || 1.0;
    const adjustedScore = baseScore * providerMultiplier;

    // Normalize to 0-100 scale based on typical vCPU ranges (1-128 vCPUs)
    const normalizedScore = Math.min(100, (adjustedScore / (128 * 100)) * 100);

    return {
      score: Math.round(normalizedScore),
      benchmarkType: 'vCPU-based estimation',
      rawValue: compute.vcpus,
      unit: 'vCPUs'
    };
  }

  /**
   * Process memory performance metrics
   */
  private processMemoryMetrics(service: CloudService, missingMetrics: string[]): PerformanceMetrics['memory'] {
    if (!service.specifications.compute) {
      missingMetrics.push('Memory specifications');
      return {
        score: 0
      };
    }

    const memory = service.specifications.compute.memory;
    
    // Estimate memory performance based on amount and provider characteristics
    const providerBandwidthMultipliers = {
      AWS: 1.0,    // Baseline bandwidth
      Azure: 0.9,  // Slightly lower bandwidth
      GCP: 1.1     // Higher bandwidth
    };

    const estimatedBandwidth = (memory / 4) * (providerBandwidthMultipliers[service.provider] || 1.0); // GB/s estimate
    const estimatedLatency = 100 - (memory / 256) * 20; // Lower latency for more memory (rough estimate)

    // Normalize memory score based on typical ranges (1-768 GB)
    const memoryScore = Math.min(100, (memory / 768) * 100);

    return {
      score: Math.round(memoryScore),
      bandwidth: Math.round(estimatedBandwidth * 100) / 100,
      latency: Math.max(50, Math.round(estimatedLatency)),
      type: 'DDR4' // Default assumption
    };
  }

  /**
   * Process storage performance metrics
   */
  private processStorageMetrics(service: CloudService, missingMetrics: string[]): PerformanceMetrics['storage'] {
    if (!service.specifications.storage && !service.specifications.compute?.storage) {
      missingMetrics.push('Storage specifications');
      return {
        score: 0
      };
    }

    let storageSpecs = service.specifications.storage;
    
    // If no dedicated storage specs, use compute storage
    if (!storageSpecs && service.specifications.compute?.storage) {
      // Create estimated storage specs for compute instances
      const computeStorage = service.specifications.compute.storage;
      storageSpecs = {
        capacity: computeStorage,
        iops: this.estimateIOPS(service.provider, computeStorage),
        throughput: this.estimateThroughput(service.provider, computeStorage),
        durability: 99.999999999 // Default 11 9's
      };
    }

    if (!storageSpecs) {
      missingMetrics.push('Storage specifications');
      return {
        score: 0
      };
    }

    // Calculate storage performance score based on IOPS and throughput
    const iopsScore = Math.min(100, (storageSpecs.iops / 80000) * 100); // Max 80k IOPS = 100 score
    const throughputScore = Math.min(100, (storageSpecs.throughput / 2000) * 100); // Max 2GB/s = 100 score
    
    // Weighted average of IOPS and throughput
    const storageScore = (iopsScore * 0.6) + (throughputScore * 0.4);

    return {
      score: Math.round(storageScore),
      iops: storageSpecs.iops,
      throughput: storageSpecs.throughput,
      type: this.determineStorageType(storageSpecs.iops, storageSpecs.throughput)
    };
  }

  /**
   * Process network performance metrics
   */
  private processNetworkMetrics(service: CloudService, missingMetrics: string[]): PerformanceMetrics['network'] {
    if (!service.specifications.compute?.networkPerformance) {
      missingMetrics.push('Network specifications');
      return {
        score: 0
      };
    }

    const networkPerf = service.specifications.compute.networkPerformance;
    const bandwidth = this.parseNetworkPerformance(networkPerf);
    
    if (bandwidth === 0) {
      missingMetrics.push('Parseable network performance');
      return {
        score: 0
      };
    }

    // Normalize network score based on typical ranges (0.1-100 Gbps)
    const networkScore = Math.min(100, (bandwidth / 100) * 100);
    
    // Estimate latency based on provider and bandwidth
    const estimatedLatency = this.estimateNetworkLatency(service.provider, bandwidth);

    return {
      score: Math.round(networkScore),
      bandwidth: bandwidth,
      latency: estimatedLatency,
      packetLoss: 0.01 // Default low packet loss
    };
  }

  /**
   * Calculate overall performance score
   */
  private calculateOverallScore(
    cpu: PerformanceMetrics['cpu'],
    memory: PerformanceMetrics['memory'],
    storage: PerformanceMetrics['storage'],
    network: PerformanceMetrics['network']
  ): number {
    const weightedScore = (
      (cpu.score * this.performanceWeights.cpu) +
      (memory.score * this.performanceWeights.memory) +
      (storage.score * this.performanceWeights.storage) +
      (network.score * this.performanceWeights.network)
    );

    return Math.round(weightedScore);
  }

  /**
   * Compare performance across multiple services
   */
  comparePerformance(services: CloudService[]): PerformanceComparison[] {
    const comparisons: PerformanceComparison[] = services.map(service => {
      const missingMetrics: string[] = [];
      const metrics = this.processPerformanceMetricsWithMissingTracking(service, missingMetrics);
      
      return {
        serviceId: service.id,
        serviceName: service.name,
        provider: service.provider,
        category: service.category,
        metrics,
        performanceRank: 0, // Will be set after sorting
        missingMetrics
      };
    });

    // Sort by overall performance score (highest first) and assign ranks
    comparisons.sort((a, b) => b.metrics.overall - a.metrics.overall);
    comparisons.forEach((comparison, index) => {
      comparison.performanceRank = index + 1;
    });

    return comparisons;
  }

  /**
   * Process performance metrics with missing data tracking
   */
  private processPerformanceMetricsWithMissingTracking(service: CloudService, missingMetrics: string[]): PerformanceMetrics {
    // Process CPU metrics
    const cpuMetrics = this.processCpuMetrics(service, missingMetrics);
    
    // Process memory metrics
    const memoryMetrics = this.processMemoryMetrics(service, missingMetrics);
    
    // Process storage metrics
    const storageMetrics = this.processStorageMetrics(service, missingMetrics);
    
    // Process network metrics
    const networkMetrics = this.processNetworkMetrics(service, missingMetrics);
    
    // Calculate overall performance score
    const overall = this.calculateOverallScore(cpuMetrics, memoryMetrics, storageMetrics, networkMetrics);
    
    return {
      cpu: cpuMetrics,
      memory: memoryMetrics,
      storage: storageMetrics,
      network: networkMetrics,
      overall
    };
  }

  /**
   * Handle missing performance data
   */
  handleMissingData(service: CloudService, missingMetrics: string[]): PerformanceMetrics {
    // Create default performance metrics for services with missing data
    const defaultMetrics: PerformanceMetrics = {
      cpu: {
        score: 50, // Default middle score
        benchmarkType: 'estimated'
      },
      memory: {
        score: 50
      },
      storage: {
        score: 50
      },
      network: {
        score: 50
      },
      overall: 50
    };

    // Try to estimate based on available information
    if (service.specifications.compute) {
      const compute = service.specifications.compute;
      
      // Estimate CPU performance
      if (compute.vcpus) {
        defaultMetrics.cpu = this.processCpuMetrics(service, []);
      }
      
      // Estimate memory performance
      if (compute.memory) {
        defaultMetrics.memory = this.processMemoryMetrics(service, []);
      }
      
      // Recalculate overall score
      defaultMetrics.overall = this.calculateOverallScore(
        defaultMetrics.cpu,
        defaultMetrics.memory,
        defaultMetrics.storage,
        defaultMetrics.network
      );
    }

    return defaultMetrics;
  }

  /**
   * Standardize benchmark scores across different measurement systems
   */
  standardizeBenchmarkScore(
    rawValue: number,
    benchmarkType: string,
    category: 'cpu' | 'memory' | 'storage' | 'network'
  ): number {
    const standards = this.benchmarkStandards[category];
    
    if (category === 'cpu' && 'cpu' in this.benchmarkStandards) {
      const cpuStandards = this.benchmarkStandards.cpu;
      if (benchmarkType in cpuStandards) {
        const standard = cpuStandards[benchmarkType];
        const normalizedScore = ((rawValue - standard.min) / (standard.max - standard.min)) * 100;
        return Math.max(0, Math.min(100, normalizedScore));
      }
    }
    
    // For other categories, use default normalization
    return Math.max(0, Math.min(100, rawValue));
  }

  /**
   * Estimate IOPS based on provider and storage capacity
   */
  private estimateIOPS(provider: CloudProvider, capacity: number): number {
    const baseIOPSPerGB = {
      AWS: 3,     // EBS gp3 baseline
      Azure: 2.5, // Premium SSD baseline
      GCP: 3.5    // Persistent disk baseline
    };

    const base = baseIOPSPerGB[provider] || 3;
    return Math.min(80000, capacity * base); // Cap at 80k IOPS
  }

  /**
   * Estimate throughput based on provider and storage capacity
   */
  private estimateThroughput(provider: CloudProvider, capacity: number): number {
    const baseThroughputPerGB = {
      AWS: 0.25,   // MB/s per GB
      Azure: 0.2,  // MB/s per GB
      GCP: 0.3     // MB/s per GB
    };

    const base = baseThroughputPerGB[provider] || 0.25;
    return Math.min(2000, capacity * base); // Cap at 2GB/s
  }

  /**
   * Determine storage type based on performance characteristics
   */
  private determineStorageType(iops: number, throughput: number): string {
    if (iops > 50000 || throughput > 1000) {
      return 'NVMe SSD';
    } else if (iops > 10000 || throughput > 500) {
      return 'Premium SSD';
    } else if (iops > 3000 || throughput > 100) {
      return 'Standard SSD';
    } else {
      return 'HDD';
    }
  }

  /**
   * Parse network performance string to bandwidth in Gbps
   */
  private parseNetworkPerformance(networkPerf: string): number {
    const perf = networkPerf.toLowerCase();
    
    // Extract numeric values and units
    const gbpsMatch = perf.match(/(\d+(?:\.\d+)?)\s*gbps/);
    if (gbpsMatch) {
      return parseFloat(gbpsMatch[1]);
    }
    
    const gigabitMatch = perf.match(/(\d+(?:\.\d+)?)\s*gigabit/);
    if (gigabitMatch) {
      return parseFloat(gigabitMatch[1]);
    }
    
    // Handle qualitative descriptions
    if (perf.includes('very high') || perf.includes('100 gigabit')) return 100;
    if (perf.includes('high') || perf.includes('25 gigabit')) return 25;
    if (perf.includes('enhanced') || perf.includes('10 gigabit')) return 10;
    if (perf.includes('moderate') || perf.includes('up to 5')) return 5;
    if (perf.includes('low') || perf.includes('up to 1')) return 1;
    
    // Default fallback
    return 1;
  }

  /**
   * Estimate network latency based on provider and bandwidth
   */
  private estimateNetworkLatency(provider: CloudProvider, bandwidth: number): number {
    const baseLatency = {
      AWS: 0.5,    // ms
      Azure: 0.6,  // ms
      GCP: 0.4     // ms
    };

    const base = baseLatency[provider] || 0.5;
    
    // Higher bandwidth typically means lower latency
    const latencyReduction = Math.log10(bandwidth + 1) * 0.1;
    return Math.max(0.1, base - latencyReduction);
  }

  /**
   * Initialize benchmark standards for normalization
   */
  private initializeBenchmarkStandards(): void {
    this.benchmarkStandards.cpu = {
      'PassMark': {
        min: 1000,
        max: 50000,
        unit: 'points',
        description: 'PassMark CPU benchmark score'
      },
      'Geekbench': {
        min: 500,
        max: 8000,
        unit: 'points',
        description: 'Geekbench single-core score'
      },
      'SPEC': {
        min: 10,
        max: 200,
        unit: 'SPECint',
        description: 'SPEC CPU integer benchmark'
      }
    };
  }

  /**
   * Set custom performance weights
   */
  setPerformanceWeights(weights: {
    cpu: number;
    memory: number;
    storage: number;
    network: number;
  }): void {
    // Validate weights sum to 1.0
    const sum = weights.cpu + weights.memory + weights.storage + weights.network;
    if (Math.abs(sum - 1.0) > 0.01) {
      throw new Error('Performance weights must sum to 1.0');
    }
    
    this.performanceWeights = weights;
  }

  /**
   * Get current performance weights
   */
  getPerformanceWeights(): typeof this.performanceWeights {
    return { ...this.performanceWeights };
  }

  /**
   * Generate performance insights and recommendations
   */
  generatePerformanceInsights(comparisons: PerformanceComparison[]): {
    topPerformer: PerformanceComparison;
    insights: string[];
    recommendations: string[];
  } {
    const topPerformer = comparisons[0]; // Already sorted by performance
    const insights: string[] = [];
    const recommendations: string[] = [];

    // Generate insights
    if (topPerformer.metrics.cpu.score > 80) {
      insights.push(`${topPerformer.serviceName} offers excellent CPU performance with ${topPerformer.metrics.cpu.rawValue} vCPUs`);
    }

    if (topPerformer.metrics.storage.score > 80) {
      insights.push(`${topPerformer.serviceName} provides high-performance storage with ${topPerformer.metrics.storage.iops} IOPS`);
    }

    // Generate recommendations
    const lowPerformers = comparisons.filter(c => c.metrics.overall < 40);
    if (lowPerformers.length > 0) {
      recommendations.push('Consider upgrading services with performance scores below 40 for better application performance');
    }

    const missingDataServices = comparisons.filter(c => c.missingMetrics.length > 0);
    if (missingDataServices.length > 0) {
      recommendations.push('Gather additional performance metrics for more accurate comparisons');
    }

    return {
      topPerformer,
      insights,
      recommendations
    };
  }
}

// Singleton instance
let performanceEngine: PerformanceEvaluationEngine | null = null;

export function getPerformanceEvaluationEngine(): PerformanceEvaluationEngine {
  if (!performanceEngine) {
    performanceEngine = new PerformanceEvaluationEngine();
  }
  return performanceEngine;
}