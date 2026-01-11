// Core type definitions for The Refree cloud service comparison tool

export type CloudProvider = 'AWS' | 'Azure' | 'GCP';
export type ServiceCategory = 'compute' | 'storage' | 'database';

export interface ScoringWeights {
  cost: number;           // 0-100
  performance: number;    // 0-100
  reliability: number;    // 0-100
  features: number;       // 0-100
}

export interface ServiceScores {
  cost: number;           // 0-100 normalized score
  performance: number;    // 0-100 normalized score
  reliability: number;    // 0-100 normalized score
  features: number;       // 0-100 normalized score
  total: number;          // Weighted total score
}

export interface ServiceSpecifications {
  compute?: {
    vcpus: number;
    memory: number;        // GB
    storage: number;       // GB
    networkPerformance: string;
  };
  storage?: {
    capacity: number;      // GB
    iops: number;
    throughput: number;    // MB/s
    durability: number;    // 9s (e.g., 99.999999999%)
  };
  database?: {
    engine: string;
    version: string;
    maxConnections: number;
    backupRetention: number; // days
  };
}

export interface PricingDetails {
  hourly: number;
  monthly: number;
  annual: number;
  region: string;
  additionalCosts?: {
    dataTransfer?: number;
    storage?: number;
    backup?: number;
  };
}

export interface AvailabilityInfo {
  regions: string[];
  uptime: number;        // percentage
  sla: string;
}

export interface CloudService {
  id: string;
  provider: CloudProvider;
  name: string;
  category: ServiceCategory;
  specifications: ServiceSpecifications;
  pricing: PricingDetails;
  availability: AvailabilityInfo;
  features: string[];
  lastUpdated: Date;
  scores?: ServiceScores;
}

export interface ScoringConfiguration {
  id: string;
  userId: string;
  name: string;
  weights: ScoringWeights;
  serviceTypes: ServiceCategory[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Recommendation {
  service: CloudService;
  rank: number;
  reasoning: string;
  strengths: string[];
  weaknesses: string[];
}

export interface ComparisonResult {
  id: string;
  configurationId: string;
  services: string[];     // service IDs
  scores: Record<string, ServiceScores>;
  recommendations: Recommendation[];
  createdAt: Date;
}

export interface ServiceData {
  provider: CloudProvider;
  serviceId: string;
  name: string;
  specifications: {
    cpu: number;
    memory: number;
    storage: number;
    network: number;
  };
  pricing: {
    hourly: number;
    monthly: number;
    annual: number;
    region: string;
  };
}

export interface RankedService {
  service: CloudService;
  totalScore: number;
  rank: number;
}

export interface ErrorRecoveryStrategy {
  retryPolicy: {
    maxAttempts: number;
    backoffMultiplier: number;
    maxDelay: number;
  };
  fallbackOptions: {
    useCachedData: boolean;
    showPartialResults: boolean;
    provideAlternatives: boolean;
  };
  userNotification: {
    showErrorMessage: boolean;
    suggestActions: string[];
    allowManualRetry: boolean;
  };
}

export interface TestDataGenerator {
  generateServiceData(provider: CloudProvider, count: number): ServiceData[];
  generateWeightConfigurations(): ScoringWeights[];
  generatePricingScenarios(): PricingDetails[];
  generatePerformanceMetrics(): ServiceSpecifications[];
}