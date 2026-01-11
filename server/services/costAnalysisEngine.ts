// Cost analysis engine for calculating total cost of ownership and cost comparisons

import { CloudService, CloudProvider } from '../../src/types';

export interface CostBreakdown {
  baseCost: {
    hourly: number;
    monthly: number;
    annual: number;
  };
  additionalCosts: {
    dataTransfer: number;
    storage: number;
    backup: number;
    support: number;
    total: number;
  };
  totalCost: {
    hourly: number;
    monthly: number;
    annual: number;
  };
  region: string;
  currency: string;
}

export interface CostComparison {
  serviceId: string;
  serviceName: string;
  provider: CloudProvider;
  costBreakdown: CostBreakdown;
  costScore: number; // 0-100, higher is better (lower cost)
  costRank: number;
}

export interface RegionalPricingAdjustment {
  region: string;
  multiplier: number;
  currency: string;
  exchangeRate?: number;
}

export interface UsageProfile {
  // Compute usage
  hoursPerMonth: number;
  
  // Storage usage
  storageGB: number;
  
  // Network usage
  dataTransferGB: number;
  
  // Backup requirements
  backupGB: number;
  
  // Support level
  supportLevel: 'basic' | 'business' | 'enterprise';
}

export class CostAnalysisEngine {
  private regionalAdjustments: Map<string, RegionalPricingAdjustment>;
  private defaultUsageProfile: UsageProfile;

  constructor() {
    this.regionalAdjustments = new Map();
    this.initializeRegionalAdjustments();
    
    this.defaultUsageProfile = {
      hoursPerMonth: 730, // 24/7 usage
      storageGB: 100,
      dataTransferGB: 50,
      backupGB: 20,
      supportLevel: 'basic'
    };
  }

  /**
   * Calculate total cost of ownership for a service
   */
  calculateTotalCostOfOwnership(
    service: CloudService, 
    usageProfile: UsageProfile = this.defaultUsageProfile,
    region?: string
  ): CostBreakdown {
    const targetRegion = region || service.pricing.region;
    const regionalAdjustment = this.getRegionalAdjustment(targetRegion);
    
    // Base service costs
    const baseCost = {
      hourly: service.pricing.hourly * regionalAdjustment.multiplier,
      monthly: service.pricing.monthly * regionalAdjustment.multiplier,
      annual: service.pricing.annual * regionalAdjustment.multiplier
    };

    // Calculate additional costs
    const additionalCosts = this.calculateAdditionalCosts(
      service, 
      usageProfile, 
      regionalAdjustment
    );

    // Total costs
    const totalCost = {
      hourly: baseCost.hourly + (additionalCosts.total / usageProfile.hoursPerMonth),
      monthly: baseCost.monthly + additionalCosts.total,
      annual: baseCost.annual + (additionalCosts.total * 12)
    };

    return {
      baseCost,
      additionalCosts,
      totalCost,
      region: targetRegion,
      currency: regionalAdjustment.currency
    };
  }

  /**
   * Calculate additional costs (data transfer, storage, backup, support)
   */
  private calculateAdditionalCosts(
    service: CloudService,
    usageProfile: UsageProfile,
    regionalAdjustment: RegionalPricingAdjustment
  ): CostBreakdown['additionalCosts'] {
    const dataTransferCost = this.calculateDataTransferCost(
      service.provider,
      usageProfile.dataTransferGB,
      regionalAdjustment
    );

    const storageCost = this.calculateStorageCost(
      service,
      usageProfile.storageGB,
      regionalAdjustment
    );

    const backupCost = this.calculateBackupCost(
      service.provider,
      usageProfile.backupGB,
      regionalAdjustment
    );

    const supportCost = this.calculateSupportCost(
      service.provider,
      usageProfile.supportLevel,
      service.pricing.monthly,
      regionalAdjustment
    );

    const total = dataTransferCost + storageCost + backupCost + supportCost;

    return {
      dataTransfer: dataTransferCost,
      storage: storageCost,
      backup: backupCost,
      support: supportCost,
      total
    };
  }

  /**
   * Calculate data transfer costs
   */
  private calculateDataTransferCost(
    provider: CloudProvider,
    dataTransferGB: number,
    regionalAdjustment: RegionalPricingAdjustment
  ): number {
    const rates = {
      AWS: 0.09, // per GB
      Azure: 0.087,
      GCP: 0.085
    };

    const baseRate = rates[provider] || 0.09;
    return dataTransferGB * baseRate * regionalAdjustment.multiplier;
  }

  /**
   * Calculate storage costs
   */
  private calculateStorageCost(
    service: CloudService,
    storageGB: number,
    regionalAdjustment: RegionalPricingAdjustment
  ): number {
    // If service already includes storage, don't add extra cost
    if (service.category === 'storage') {
      return 0;
    }

    const rates = {
      AWS: 0.10, // EBS gp3 per GB per month
      Azure: 0.048, // Standard SSD per GB per month
      GCP: 0.04 // Persistent disk per GB per month
    };

    const baseRate = rates[service.provider] || 0.08;
    return storageGB * baseRate * regionalAdjustment.multiplier;
  }

  /**
   * Calculate backup costs
   */
  private calculateBackupCost(
    provider: CloudProvider,
    backupGB: number,
    regionalAdjustment: RegionalPricingAdjustment
  ): number {
    const rates = {
      AWS: 0.05, // S3 Standard-IA per GB per month
      Azure: 0.01, // Azure Backup per GB per month
      GCP: 0.012 // Cloud Storage Nearline per GB per month
    };

    const baseRate = rates[provider] || 0.02;
    return backupGB * baseRate * regionalAdjustment.multiplier;
  }

  /**
   * Calculate support costs
   */
  private calculateSupportCost(
    provider: CloudProvider,
    supportLevel: UsageProfile['supportLevel'],
    monthlyBaseCost: number,
    regionalAdjustment: RegionalPricingAdjustment
  ): number {
    if (supportLevel === 'basic') {
      return 0; // Basic support is usually free
    }

    const supportRates = {
      AWS: {
        business: Math.max(100, monthlyBaseCost * 0.10), // 10% or $100 minimum
        enterprise: Math.max(15000, monthlyBaseCost * 0.10) // 10% or $15,000 minimum
      },
      Azure: {
        business: Math.max(100, monthlyBaseCost * 0.10),
        enterprise: Math.max(1000, monthlyBaseCost * 0.25)
      },
      GCP: {
        business: Math.max(150, monthlyBaseCost * 0.09),
        enterprise: Math.max(500, monthlyBaseCost * 0.15)
      }
    };

    const providerRates = supportRates[provider];
    if (!providerRates) {
      return 0;
    }

    const baseCost = providerRates[supportLevel] || 0;
    return baseCost * regionalAdjustment.multiplier;
  }

  /**
   * Compare costs across multiple services
   */
  compareCosts(
    services: CloudService[],
    usageProfile: UsageProfile = this.defaultUsageProfile,
    region?: string
  ): CostComparison[] {
    const costBreakdowns = services.map(service => ({
      serviceId: service.id,
      serviceName: service.name,
      provider: service.provider,
      costBreakdown: this.calculateTotalCostOfOwnership(service, usageProfile, region)
    }));

    // Calculate cost scores (lower cost = higher score)
    const monthlyCosts = costBreakdowns.map(cb => cb.costBreakdown.totalCost.monthly);
    const minCost = Math.min(...monthlyCosts);
    const maxCost = Math.max(...monthlyCosts);
    const costRange = maxCost - minCost;

    const comparisons: CostComparison[] = costBreakdowns.map((breakdown, index) => {
      // Invert cost to score (lower cost = higher score)
      const costScore = costRange === 0 ? 100 : 
        Math.round(((maxCost - breakdown.costBreakdown.totalCost.monthly) / costRange) * 100);

      return {
        ...breakdown,
        costScore,
        costRank: 0 // Will be set after sorting
      };
    });

    // Sort by cost score (highest first) and assign ranks
    comparisons.sort((a, b) => b.costScore - a.costScore);
    comparisons.forEach((comparison, index) => {
      comparison.costRank = index + 1;
    });

    return comparisons;
  }

  /**
   * Calculate cost savings between services
   */
  calculateCostSavings(
    currentService: CloudService,
    alternativeService: CloudService,
    usageProfile: UsageProfile = this.defaultUsageProfile,
    region?: string
  ): {
    currentCost: CostBreakdown;
    alternativeCost: CostBreakdown;
    savings: {
      monthly: number;
      annual: number;
      percentage: number;
    };
  } {
    const currentCost = this.calculateTotalCostOfOwnership(currentService, usageProfile, region);
    const alternativeCost = this.calculateTotalCostOfOwnership(alternativeService, usageProfile, region);

    const monthlySavings = currentCost.totalCost.monthly - alternativeCost.totalCost.monthly;
    const annualSavings = currentCost.totalCost.annual - alternativeCost.totalCost.annual;
    const savingsPercentage = currentCost.totalCost.monthly === 0 ? 0 :
      (monthlySavings / currentCost.totalCost.monthly) * 100;

    return {
      currentCost,
      alternativeCost,
      savings: {
        monthly: monthlySavings,
        annual: annualSavings,
        percentage: savingsPercentage
      }
    };
  }

  /**
   * Get regional pricing adjustment
   */
  private getRegionalAdjustment(region: string): RegionalPricingAdjustment {
    return this.regionalAdjustments.get(region) || {
      region,
      multiplier: 1.0,
      currency: 'USD'
    };
  }

  /**
   * Initialize regional pricing adjustments
   */
  private initializeRegionalAdjustments(): void {
    // AWS regions
    this.regionalAdjustments.set('us-east-1', { region: 'us-east-1', multiplier: 1.0, currency: 'USD' });
    this.regionalAdjustments.set('us-west-2', { region: 'us-west-2', multiplier: 1.02, currency: 'USD' });
    this.regionalAdjustments.set('eu-west-1', { region: 'eu-west-1', multiplier: 1.08, currency: 'USD' });
    this.regionalAdjustments.set('eu-central-1', { region: 'eu-central-1', multiplier: 1.06, currency: 'USD' });
    this.regionalAdjustments.set('ap-southeast-1', { region: 'ap-southeast-1', multiplier: 1.12, currency: 'USD' });
    this.regionalAdjustments.set('ap-northeast-1', { region: 'ap-northeast-1', multiplier: 1.15, currency: 'USD' });

    // Azure regions
    this.regionalAdjustments.set('East US', { region: 'East US', multiplier: 1.0, currency: 'USD' });
    this.regionalAdjustments.set('West US 2', { region: 'West US 2', multiplier: 1.01, currency: 'USD' });
    this.regionalAdjustments.set('West Europe', { region: 'West Europe', multiplier: 1.09, currency: 'USD' });
    this.regionalAdjustments.set('North Europe', { region: 'North Europe', multiplier: 1.07, currency: 'USD' });
    this.regionalAdjustments.set('Southeast Asia', { region: 'Southeast Asia', multiplier: 1.11, currency: 'USD' });

    // GCP regions
    this.regionalAdjustments.set('us-central1', { region: 'us-central1', multiplier: 1.0, currency: 'USD' });
    this.regionalAdjustments.set('us-west1', { region: 'us-west1', multiplier: 1.03, currency: 'USD' });
    this.regionalAdjustments.set('europe-west1', { region: 'europe-west1', multiplier: 1.10, currency: 'USD' });
    this.regionalAdjustments.set('europe-west4', { region: 'europe-west4', multiplier: 1.08, currency: 'USD' });
    this.regionalAdjustments.set('asia-southeast1', { region: 'asia-southeast1', multiplier: 1.13, currency: 'USD' });
  }

  /**
   * Add or update regional pricing adjustment
   */
  setRegionalAdjustment(region: string, adjustment: RegionalPricingAdjustment): void {
    this.regionalAdjustments.set(region, adjustment);
  }

  /**
   * Get all supported regions
   */
  getSupportedRegions(): string[] {
    return Array.from(this.regionalAdjustments.keys());
  }

  /**
   * Calculate cost per performance unit (cost efficiency)
   */
  calculateCostEfficiency(
    service: CloudService,
    usageProfile: UsageProfile = this.defaultUsageProfile,
    region?: string
  ): {
    costPerCPU: number;
    costPerGB: number;
    costPerIOPS: number;
    overallEfficiency: number;
  } {
    const costBreakdown = this.calculateTotalCostOfOwnership(service, usageProfile, region);
    const monthlyCost = costBreakdown.totalCost.monthly;

    let costPerCPU = 0;
    let costPerGB = 0;
    let costPerIOPS = 0;

    if (service.specifications.compute) {
      costPerCPU = monthlyCost / service.specifications.compute.vcpus;
      costPerGB = monthlyCost / service.specifications.compute.memory;
    }

    if (service.specifications.storage) {
      costPerGB = monthlyCost / service.specifications.storage.capacity;
      costPerIOPS = monthlyCost / service.specifications.storage.iops;
    }

    if (service.specifications.database) {
      // For databases, use memory as the primary metric
      costPerGB = monthlyCost / (service.specifications.compute?.memory || 1);
    }

    // Calculate overall efficiency score (lower is better, so invert)
    const avgCostPerUnit = (costPerCPU + costPerGB + costPerIOPS) / 3;
    const overallEfficiency = avgCostPerUnit === 0 ? 0 : 1 / avgCostPerUnit;

    return {
      costPerCPU,
      costPerGB,
      costPerIOPS,
      overallEfficiency
    };
  }

  /**
   * Generate cost optimization recommendations
   */
  generateCostOptimizationRecommendations(
    services: CloudService[],
    usageProfile: UsageProfile = this.defaultUsageProfile,
    region?: string
  ): {
    mostCostEffective: CostComparison;
    recommendations: string[];
    potentialSavings: number;
  } {
    const comparisons = this.compareCosts(services, usageProfile, region);
    const mostCostEffective = comparisons[0]; // Already sorted by cost score
    const mostExpensive = comparisons[comparisons.length - 1];

    const potentialSavings = mostExpensive.costBreakdown.totalCost.monthly - 
                           mostCostEffective.costBreakdown.totalCost.monthly;

    const recommendations: string[] = [];

    // Generate recommendations based on cost analysis
    if (potentialSavings > 100) {
      recommendations.push(`Switch to ${mostCostEffective.serviceName} to save $${potentialSavings.toFixed(2)} per month`);
    }

    if (usageProfile.hoursPerMonth < 500) {
      recommendations.push('Consider using spot instances or reserved capacity for additional savings');
    }

    if (usageProfile.dataTransferGB > 100) {
      recommendations.push('Optimize data transfer patterns to reduce network costs');
    }

    if (usageProfile.supportLevel === 'enterprise') {
      recommendations.push('Evaluate if enterprise support is necessary for your use case');
    }

    return {
      mostCostEffective,
      recommendations,
      potentialSavings
    };
  }
}

// Singleton instance
let costAnalysisEngine: CostAnalysisEngine | null = null;

export function getCostAnalysisEngine(): CostAnalysisEngine {
  if (!costAnalysisEngine) {
    costAnalysisEngine = new CostAnalysisEngine();
  }
  return costAnalysisEngine;
}