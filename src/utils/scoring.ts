// Core scoring algorithms for The Refree cloud service comparison tool

import { CloudService, ScoringWeights, ServiceScores, RankedService } from '../types';

/**
 * Normalizes a value to a 0-100 scale using min-max normalization
 * For cost metrics, lower values get higher scores (inverted)
 * For performance metrics, higher values get higher scores
 */
export function normalizeValue(
  value: number, 
  min: number, 
  max: number, 
  invertScale: boolean = false
): number {
  if (max === min) return 50; // Default middle score if no variation
  
  const normalized = (value - min) / (max - min);
  const score = invertScale ? (1 - normalized) * 100 : normalized * 100;
  
  // Ensure score is within bounds
  return Math.max(0, Math.min(100, score));
}

/**
 * Calculates cost score for a service
 * Lower costs receive higher scores
 */
export function calculateCostScore(
  service: CloudService,
  allServices: CloudService[]
): number {
  const costs = allServices.map(s => s.pricing.monthly);
  const minCost = Math.min(...costs);
  const maxCost = Math.max(...costs);
  
  // Include additional costs if available
  let totalCost = service.pricing.monthly;
  if (service.pricing.additionalCosts) {
    const additionalCost = Object.values(service.pricing.additionalCosts)
      .reduce((sum, cost) => sum + (cost || 0), 0);
    totalCost += additionalCost;
  }
  
  return normalizeValue(totalCost, minCost, maxCost, true); // Invert scale for cost
}

/**
 * Calculates performance score for a service
 * Higher performance metrics receive higher scores
 */
export function calculatePerformanceScore(
  service: CloudService,
  allServices: CloudService[]
): number {
  if (!service.specifications.compute) {
    return 0; // No performance data available
  }
  
  const compute = service.specifications.compute;
  
  // Extract performance metrics from all services
  const performanceMetrics = allServices
    .filter(s => s.specifications.compute)
    .map(s => {
      const c = s.specifications.compute!;
      return {
        vcpus: c.vcpus,
        memory: c.memory,
        storage: c.storage,
        // Convert network performance to numeric value
        networkScore: getNetworkPerformanceScore(c.networkPerformance)
      };
    });
  
  if (performanceMetrics.length === 0) return 0;
  
  // Calculate min/max for each metric
  const vcpuRange = { 
    min: Math.min(...performanceMetrics.map(m => m.vcpus)),
    max: Math.max(...performanceMetrics.map(m => m.vcpus))
  };
  const memoryRange = {
    min: Math.min(...performanceMetrics.map(m => m.memory)),
    max: Math.max(...performanceMetrics.map(m => m.memory))
  };
  const storageRange = {
    min: Math.min(...performanceMetrics.map(m => m.storage)),
    max: Math.max(...performanceMetrics.map(m => m.storage))
  };
  const networkRange = {
    min: Math.min(...performanceMetrics.map(m => m.networkScore)),
    max: Math.max(...performanceMetrics.map(m => m.networkScore))
  };
  
  // Normalize each metric
  const vcpuScore = normalizeValue(compute.vcpus, vcpuRange.min, vcpuRange.max);
  const memoryScore = normalizeValue(compute.memory, memoryRange.min, memoryRange.max);
  const storageScore = normalizeValue(compute.storage, storageRange.min, storageRange.max);
  const networkScore = normalizeValue(
    getNetworkPerformanceScore(compute.networkPerformance),
    networkRange.min,
    networkRange.max
  );
  
  // Weighted average of performance metrics
  return (vcpuScore * 0.3 + memoryScore * 0.3 + storageScore * 0.2 + networkScore * 0.2);
}

/**
 * Converts network performance string to numeric score
 */
function getNetworkPerformanceScore(networkPerformance: string): number {
  const performance = networkPerformance.toLowerCase();
  
  if (performance.includes('10 gigabit') || performance.includes('10 gbps')) return 100;
  if (performance.includes('5 gigabit') || performance.includes('5 gbps')) return 80;
  if (performance.includes('4 gbps') || performance.includes('4 gigabit')) return 70;
  if (performance.includes('high')) return 75;
  if (performance.includes('moderate')) return 50;
  if (performance.includes('low')) return 25;
  
  // Try to extract numeric values
  const gbpsMatch = performance.match(/(\d+(?:\.\d+)?)\s*gbps/);
  if (gbpsMatch) {
    const gbps = parseFloat(gbpsMatch[1]);
    return Math.min(100, gbps * 10); // Scale to 0-100
  }
  
  return 50; // Default moderate score
}

/**
 * Calculates reliability score for a service
 * Higher uptime and better SLA receive higher scores
 */
export function calculateReliabilityScore(
  service: CloudService,
  allServices: CloudService[]
): number {
  const uptimes = allServices.map(s => s.availability.uptime);
  const minUptime = Math.min(...uptimes);
  const maxUptime = Math.max(...uptimes);
  
  const uptimeScore = normalizeValue(service.availability.uptime, minUptime, maxUptime);
  
  // Factor in number of regions (more regions = higher reliability)
  const regionCounts = allServices.map(s => s.availability.regions.length);
  const minRegions = Math.min(...regionCounts);
  const maxRegions = Math.max(...regionCounts);
  
  const regionScore = normalizeValue(
    service.availability.regions.length,
    minRegions,
    maxRegions
  );
  
  // Weighted combination of uptime and region availability
  return (uptimeScore * 0.7 + regionScore * 0.3);
}

/**
 * Calculates features score for a service
 * More features receive higher scores
 */
export function calculateFeaturesScore(
  service: CloudService,
  allServices: CloudService[]
): number {
  const featureCounts = allServices.map(s => s.features.length);
  const minFeatures = Math.min(...featureCounts);
  const maxFeatures = Math.max(...featureCounts);
  
  return normalizeValue(service.features.length, minFeatures, maxFeatures);
}

/**
 * Calculates all scores for a service
 */
export function calculateServiceScore(
  service: CloudService,
  allServices: CloudService[],
  weights: ScoringWeights
): ServiceScores {
  const costScore = calculateCostScore(service, allServices);
  const performanceScore = calculatePerformanceScore(service, allServices);
  const reliabilityScore = calculateReliabilityScore(service, allServices);
  const featuresScore = calculateFeaturesScore(service, allServices);
  
  // Calculate weighted total score
  const totalScore = (
    (costScore * weights.cost) +
    (performanceScore * weights.performance) +
    (reliabilityScore * weights.reliability) +
    (featuresScore * weights.features)
  ) / 100; // Divide by 100 since weights sum to 100
  
  return {
    cost: Math.round(costScore * 100) / 100,
    performance: Math.round(performanceScore * 100) / 100,
    reliability: Math.round(reliabilityScore * 100) / 100,
    features: Math.round(featuresScore * 100) / 100,
    total: Math.round(totalScore * 100) / 100
  };
}

/**
 * Normalizes metrics across all services for fair comparison
 */
export function normalizeMetrics(services: CloudService[]): CloudService[] {
  if (services.length === 0) return services;
  
  // Services are normalized during score calculation
  // This function ensures all services have consistent data structure
  return services.map(service => ({
    ...service,
    // Ensure all required fields are present
    specifications: {
      ...service.specifications,
      compute: service.specifications.compute || undefined,
      storage: service.specifications.storage || undefined,
      database: service.specifications.database || undefined
    },
    pricing: {
      ...service.pricing,
      additionalCosts: service.pricing.additionalCosts || {}
    },
    features: service.features || []
  }));
}

/**
 * Ranks services by their total weighted score
 */
export function rankServices(
  services: CloudService[],
  weights: ScoringWeights
): RankedService[] {
  const normalizedServices = normalizeMetrics(services);
  
  // Calculate scores for all services
  const servicesWithScores = normalizedServices.map(service => ({
    service: {
      ...service,
      scores: calculateServiceScore(service, normalizedServices, weights)
    },
    totalScore: calculateServiceScore(service, normalizedServices, weights).total
  }));
  
  // Sort by total score (descending)
  const sortedServices = servicesWithScores.sort((a, b) => b.totalScore - a.totalScore);
  
  // Add rank information
  return sortedServices.map((item, index) => ({
    service: item.service,
    totalScore: item.totalScore,
    rank: index + 1
  }));
}

/**
 * Validates that scoring weights sum to 100 and are within valid ranges
 */
export function validateWeights(weights: ScoringWeights): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Check individual weight ranges
  Object.entries(weights).forEach(([key, value]) => {
    if (value < 0 || value > 100) {
      errors.push(`${key} weight must be between 0 and 100, got ${value}`);
    }
  });
  
  // Check sum equals 100
  const sum = weights.cost + weights.performance + weights.reliability + weights.features;
  if (Math.abs(sum - 100) > 0.01) { // Allow for small floating point errors
    errors.push(`Weights must sum to 100, got ${sum}`);
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}