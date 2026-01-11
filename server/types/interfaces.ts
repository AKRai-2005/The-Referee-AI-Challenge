// Backend-specific interfaces for The Refree

import { CloudService, ScoringWeights, ServiceScores, ServiceData, CloudProvider, ServiceCategory, RankedService } from '../../src/types';

export interface ScoringEngine {
  calculateServiceScore(service: CloudService, weights: ScoringWeights): ServiceScores;
  normalizeMetrics(services: CloudService[]): CloudService[];
  rankServices(services: CloudService[], weights: ScoringWeights): RankedService[];
}

export interface DataManager {
  fetchServiceData(provider: CloudProvider): Promise<ServiceData[]>;
  refreshCache(): Promise<void>;
  getServicesByType(type: ServiceCategory): Promise<CloudService[]>;
  validateServiceData(data: ServiceData): boolean;
}

export interface ApiClient {
  authenticate(): Promise<boolean>;
  fetchPricingData(serviceType: string, region?: string): Promise<ServiceData[]>;
  handleRateLimit(error: any): Promise<void>;
  validateResponse(response: any): boolean;
}

export interface CacheManager {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  invalidate(pattern: string): Promise<void>;
  clear(): Promise<void>;
}

export interface DatabaseConnection {
  query<T>(sql: string, params?: any[]): Promise<T[]>;
  transaction<T>(callback: (client: any) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}