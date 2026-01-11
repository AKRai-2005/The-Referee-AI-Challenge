// Data manager service for fetching and caching cloud service data

import { CloudService, ServiceData, CloudProvider, ServiceCategory } from '../../src/types';
import { DataManager, CacheManager } from '../types/interfaces';
import { AWSApiClient } from './aws/awsClient';
import { AzureApiClient } from './azure/azureClient';
import { GCPApiClient } from './gcp/gcpClient';
import { getDatabase } from '../database/connection';

/**
 * Simple in-memory cache manager implementation
 */
class MemoryCacheManager implements CacheManager {
  private cache: Map<string, { value: any; expiry: number }> = new Map();

  async get<T>(key: string): Promise<T | null> {
    const item = this.cache.get(key);
    if (!item) return null;
    
    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      return null;
    }
    
    return item.value as T;
  }

  async set<T>(key: string, value: T, ttl: number = 3600000): Promise<void> { // Default 1 hour TTL
    const expiry = Date.now() + ttl;
    this.cache.set(key, { value, expiry });
  }

  async invalidate(pattern: string): Promise<void> {
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  async clear(): Promise<void> {
    this.cache.clear();
  }

  // Get cache statistics
  getStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

export class CloudDataManager implements DataManager {
  private awsClient: AWSApiClient;
  private azureClient: AzureApiClient;
  private gcpClient: GCPApiClient;
  private cache: CacheManager;
  private db = getDatabase();

  // Cache TTL settings (in milliseconds)
  private readonly CACHE_TTL = {
    SERVICE_DATA: 1000 * 60 * 60, // 1 hour
    PRICING_DATA: 1000 * 60 * 30, // 30 minutes
    PROVIDER_DATA: 1000 * 60 * 60 * 2 // 2 hours
  };

  constructor() {
    this.awsClient = new AWSApiClient();
    this.azureClient = new AzureApiClient();
    this.gcpClient = new GCPApiClient();
    this.cache = new MemoryCacheManager();
  }

  /**
   * Fetch service data from a specific cloud provider
   */
  async fetchServiceData(provider: CloudProvider): Promise<ServiceData[]> {
    const cacheKey = `provider:${provider}:services`;
    
    // Try to get from cache first
    const cachedData = await this.cache.get<ServiceData[]>(cacheKey);
    if (cachedData) {
      console.log(`Retrieved ${provider} service data from cache`);
      return cachedData;
    }

    try {
      let serviceData: ServiceData[] = [];
      
      switch (provider) {
        case 'AWS':
          serviceData = await this.fetchAWSServiceData();
          break;
        case 'Azure':
          serviceData = await this.fetchAzureServiceData();
          break;
        case 'GCP':
          serviceData = await this.fetchGCPServiceData();
          break;
        default:
          throw new Error(`Unsupported provider: ${provider}`);
      }

      // Validate all service data
      const validServiceData = serviceData.filter(data => this.validateServiceData(data));
      
      if (validServiceData.length !== serviceData.length) {
        console.warn(`Filtered out ${serviceData.length - validServiceData.length} invalid service records for ${provider}`);
      }

      // Cache the validated data
      await this.cache.set(cacheKey, validServiceData, this.CACHE_TTL.PROVIDER_DATA);
      
      // Store in database for persistence
      await this.storeServiceDataInDatabase(validServiceData);
      
      console.log(`Fetched and cached ${validServiceData.length} services from ${provider}`);
      return validServiceData;
      
    } catch (error) {
      console.error(`Failed to fetch service data from ${provider}:`, error);
      
      // Try to get stale data from database as fallback
      const fallbackData = await this.getServiceDataFromDatabase(provider);
      if (fallbackData.length > 0) {
        console.warn(`Using stale database data for ${provider} (${fallbackData.length} services)`);
        return fallbackData;
      }
      
      throw error;
    }
  }

  /**
   * Refresh all cached data
   */
  async refreshCache(): Promise<void> {
    console.log('Starting cache refresh for all providers...');
    
    try {
      // Clear existing cache
      await this.cache.clear();
      
      // Fetch fresh data from all providers
      const providers: CloudProvider[] = ['AWS', 'Azure', 'GCP'];
      const refreshPromises = providers.map(provider => 
        this.fetchServiceData(provider).catch(error => {
          console.error(`Failed to refresh ${provider} data:`, error);
          return []; // Return empty array on failure
        })
      );
      
      const results = await Promise.all(refreshPromises);
      const totalServices = results.reduce((sum, services) => sum + services.length, 0);
      
      console.log(`Cache refresh completed. Total services: ${totalServices}`);
      
    } catch (error) {
      console.error('Cache refresh failed:', error);
      throw error;
    }
  }

  /**
   * Get services by category type
   */
  async getServicesByType(type: ServiceCategory): Promise<CloudService[]> {
    const cacheKey = `services:type:${type}`;
    
    // Try cache first
    const cachedServices = await this.cache.get<CloudService[]>(cacheKey);
    if (cachedServices) {
      return cachedServices;
    }

    try {
      // Fetch from all providers
      const providers: CloudProvider[] = ['AWS', 'Azure', 'GCP'];
      const servicePromises = providers.map(async provider => {
        const serviceData = await this.fetchServiceData(provider);
        return this.convertServiceDataToCloudServices(serviceData, provider, type);
      });

      const providerServices = await Promise.all(servicePromises);
      const allServices = providerServices.flat();
      
      // Filter by category
      const filteredServices = allServices.filter(service => service.category === type);
      
      // Cache the results
      await this.cache.set(cacheKey, filteredServices, this.CACHE_TTL.SERVICE_DATA);
      
      console.log(`Retrieved ${filteredServices.length} ${type} services`);
      return filteredServices;
      
    } catch (error) {
      console.error(`Failed to get services by type ${type}:`, error);
      
      // Try database fallback
      const fallbackServices = await this.getServicesByTypeFromDatabase(type);
      if (fallbackServices.length > 0) {
        console.warn(`Using database fallback for ${type} services (${fallbackServices.length} services)`);
        return fallbackServices;
      }
      
      throw error;
    }
  }

  /**
   * Validate service data structure and content
   */
  validateServiceData(data: ServiceData): boolean {
    try {
      // Check required fields
      if (!data.provider || !data.serviceId || !data.name) {
        return false;
      }

      // Validate provider
      if (!['AWS', 'Azure', 'GCP'].includes(data.provider)) {
        return false;
      }

      // Validate specifications
      if (!data.specifications || typeof data.specifications !== 'object') {
        return false;
      }

      const specs = data.specifications;
      if (typeof specs.cpu !== 'number' || specs.cpu < 0) {
        return false;
      }
      if (typeof specs.memory !== 'number' || specs.memory < 0) {
        return false;
      }
      if (typeof specs.storage !== 'number' || specs.storage < 0) {
        return false;
      }
      if (typeof specs.network !== 'number' || specs.network < 0) {
        return false;
      }

      // Validate pricing
      if (!data.pricing || typeof data.pricing !== 'object') {
        return false;
      }

      const pricing = data.pricing;
      if (typeof pricing.hourly !== 'number' || pricing.hourly < 0) {
        return false;
      }
      if (typeof pricing.monthly !== 'number' || pricing.monthly < 0) {
        return false;
      }
      if (typeof pricing.annual !== 'number' || pricing.annual < 0) {
        return false;
      }
      if (!pricing.region || typeof pricing.region !== 'string') {
        return false;
      }

      // Validate pricing consistency (monthly should be ~30x hourly)
      const expectedMonthly = pricing.hourly * 24 * 30;
      const monthlyDifference = Math.abs(pricing.monthly - expectedMonthly) / expectedMonthly;
      if (monthlyDifference > 0.1) { // Allow 10% variance
        console.warn(`Pricing inconsistency detected for ${data.serviceId}: monthly vs hourly`);
      }

      return true;
      
    } catch (error) {
      console.error('Service data validation error:', error);
      return false;
    }
  }

  /**
   * Get all services from all providers
   */
  async getAllServices(): Promise<CloudService[]> {
    const providers: CloudProvider[] = ['AWS', 'Azure', 'GCP'];
    const categories: ServiceCategory[] = ['compute', 'storage', 'database'];
    
    const servicePromises = categories.map(category => this.getServicesByType(category));
    const categoryServices = await Promise.all(servicePromises);
    
    return categoryServices.flat();
  }

  /**
   * Get services by provider and category
   */
  async getServicesByProviderAndType(provider: CloudProvider, type: ServiceCategory): Promise<CloudService[]> {
    const allServices = await this.getServicesByType(type);
    return allServices.filter(service => service.provider === provider);
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): any {
    if (this.cache instanceof MemoryCacheManager) {
      return this.cache.getStats();
    }
    return { message: 'Cache stats not available for this cache implementation' };
  }

  /**
   * Private helper methods
   */

  private async fetchAWSServiceData(): Promise<ServiceData[]> {
    const authenticated = await this.awsClient.authenticate();
    if (!authenticated) {
      throw new Error('AWS authentication failed');
    }

    const computeData = await this.awsClient.fetchPricingData('compute');
    const storageData = await this.awsClient.fetchPricingData('storage');
    const databaseData = await this.awsClient.fetchPricingData('database');

    return [...computeData, ...storageData, ...databaseData];
  }

  private async fetchAzureServiceData(): Promise<ServiceData[]> {
    const authenticated = await this.azureClient.authenticate();
    if (!authenticated) {
      throw new Error('Azure authentication failed');
    }

    const computeData = await this.azureClient.fetchPricingData('compute');
    const storageData = await this.azureClient.fetchPricingData('storage');
    const databaseData = await this.azureClient.fetchPricingData('database');

    return [...computeData, ...storageData, ...databaseData];
  }

  private async fetchGCPServiceData(): Promise<ServiceData[]> {
    const authenticated = await this.gcpClient.authenticate();
    if (!authenticated) {
      throw new Error('GCP authentication failed');
    }

    const computeData = await this.gcpClient.fetchPricingData('compute');
    const storageData = await this.gcpClient.fetchPricingData('storage');
    const databaseData = await this.gcpClient.fetchPricingData('database');

    return [...computeData, ...storageData, ...databaseData];
  }

  private convertServiceDataToCloudServices(
    serviceData: ServiceData[], 
    provider: CloudProvider, 
    filterCategory?: ServiceCategory
  ): CloudService[] {
    return serviceData
      .map(data => this.convertToCloudService(data))
      .filter(service => !filterCategory || service.category === filterCategory);
  }

  private convertToCloudService(serviceData: ServiceData): CloudService {
    // Determine category from service ID or name
    const category = this.determineServiceCategory(serviceData.serviceId, serviceData.name);
    
    const service: CloudService = {
      id: serviceData.serviceId,
      provider: serviceData.provider,
      name: serviceData.name,
      category: category,
      specifications: this.buildSpecifications(serviceData, category),
      pricing: {
        hourly: serviceData.pricing.hourly,
        monthly: serviceData.pricing.monthly,
        annual: serviceData.pricing.annual,
        region: serviceData.pricing.region
      },
      availability: {
        regions: this.getProviderRegions(serviceData.provider),
        uptime: this.getServiceUptime(serviceData.provider, category),
        sla: this.getServiceSLA(serviceData.provider, category)
      },
      features: this.getServiceFeatures(serviceData.provider, category),
      lastUpdated: new Date()
    };

    return service;
  }

  private determineServiceCategory(serviceId: string, serviceName: string): ServiceCategory {
    const id = serviceId.toLowerCase();
    const name = serviceName.toLowerCase();
    
    if (id.includes('ec2') || id.includes('vm') || id.includes('compute') || 
        name.includes('virtual machine') || name.includes('instance')) {
      return 'compute';
    }
    
    if (id.includes('s3') || id.includes('blob') || id.includes('storage') ||
        name.includes('storage') || name.includes('bucket')) {
      return 'storage';
    }
    
    if (id.includes('rds') || id.includes('sql') || id.includes('database') ||
        name.includes('database') || name.includes('mysql') || name.includes('postgres')) {
      return 'database';
    }
    
    // Default to compute if unclear
    return 'compute';
  }

  private buildSpecifications(serviceData: ServiceData, category: ServiceCategory): any {
    const specs: any = {};
    
    if (category === 'compute') {
      specs.compute = {
        vcpus: serviceData.specifications.cpu,
        memory: serviceData.specifications.memory,
        storage: serviceData.specifications.storage,
        networkPerformance: this.convertNetworkPerformance(serviceData.specifications.network)
      };
    } else if (category === 'storage') {
      specs.storage = {
        capacity: serviceData.specifications.storage,
        iops: this.estimateIOPS(serviceData),
        throughput: this.estimateThroughput(serviceData),
        durability: this.getStorageDurability(serviceData.provider)
      };
    } else if (category === 'database') {
      specs.database = {
        engine: this.extractDatabaseEngine(serviceData.name),
        version: this.getDatabaseVersion(serviceData.name),
        maxConnections: Math.max(100, serviceData.specifications.memory * 100),
        backupRetention: 7
      };
    }
    
    return specs;
  }

  private convertNetworkPerformance(gbps: number): string {
    if (gbps >= 10) return 'Up to 10 Gigabit';
    if (gbps >= 5) return 'Up to 5 Gigabit';
    if (gbps >= 1) return 'High';
    return 'Moderate';
  }

  private estimateIOPS(serviceData: ServiceData): number {
    // Simple estimation based on service type and specs
    if (serviceData.name.toLowerCase().includes('premium')) return 5000;
    if (serviceData.name.toLowerCase().includes('standard')) return 3000;
    return 1000;
  }

  private estimateThroughput(serviceData: ServiceData): number {
    // MB/s estimation
    return Math.min(250, serviceData.specifications.network * 25);
  }

  private getStorageDurability(provider: CloudProvider): number {
    // Standard durability by provider
    switch (provider) {
      case 'AWS': return 99.999999999; // 11 9's
      case 'Azure': return 99.999999999;
      case 'GCP': return 99.999999999;
      default: return 99.99;
    }
  }

  private extractDatabaseEngine(serviceName: string): string {
    const name = serviceName.toLowerCase();
    if (name.includes('mysql')) return 'MySQL';
    if (name.includes('postgres')) return 'PostgreSQL';
    if (name.includes('oracle')) return 'Oracle';
    if (name.includes('sqlserver') || name.includes('sql server')) return 'SQL Server';
    if (name.includes('mongodb')) return 'MongoDB';
    return 'MySQL'; // Default
  }

  private getDatabaseVersion(serviceName: string): string {
    if (serviceName.includes('MySQL')) return '8.0';
    if (serviceName.includes('PostgreSQL')) return '13.7';
    if (serviceName.includes('Oracle')) return '19c';
    if (serviceName.includes('SQL Server')) return '2019';
    return '8.0';
  }

  private getProviderRegions(provider: CloudProvider): string[] {
    switch (provider) {
      case 'AWS':
        return ['us-east-1', 'us-west-2', 'eu-west-1', 'eu-central-1', 'ap-southeast-1'];
      case 'Azure':
        return ['East US', 'West US 2', 'West Europe', 'North Europe', 'Southeast Asia'];
      case 'GCP':
        return ['us-central1', 'us-west1', 'europe-west1', 'europe-west4', 'asia-southeast1'];
      default:
        return ['us-east-1'];
    }
  }

  private getServiceUptime(provider: CloudProvider, category: ServiceCategory): number {
    // Standard SLA uptimes by provider and service type
    const uptimes = {
      AWS: { compute: 99.99, storage: 99.999999999, database: 99.95 },
      Azure: { compute: 99.95, storage: 99.999999999, database: 99.99 },
      GCP: { compute: 99.95, storage: 99.999999999, database: 99.95 }
    };
    
    return uptimes[provider]?.[category] || 99.9;
  }

  private getServiceSLA(provider: CloudProvider, category: ServiceCategory): string {
    const slas = {
      AWS: {
        compute: '99.99% Monthly Uptime',
        storage: '99.999999999% Durability',
        database: '99.95% Monthly Uptime'
      },
      Azure: {
        compute: '99.95% Monthly Uptime',
        storage: '99.999999999% Durability',
        database: '99.99% Monthly Uptime'
      },
      GCP: {
        compute: '99.95% Monthly Uptime',
        storage: '99.999999999% Durability',
        database: '99.95% Monthly Uptime'
      }
    };
    
    return slas[provider]?.[category] || '99.9% Monthly Uptime';
  }

  private getServiceFeatures(provider: CloudProvider, category: ServiceCategory): string[] {
    const baseFeatures = ['Monitoring', 'Auto Scaling', 'Security'];
    
    const providerFeatures = {
      AWS: ['CloudWatch', 'IAM', 'VPC'],
      Azure: ['Azure Monitor', 'Azure AD', 'Virtual Network'],
      GCP: ['Cloud Monitoring', 'Cloud IAM', 'VPC Network']
    };
    
    const categoryFeatures = {
      compute: ['Load Balancing', 'Reserved Instances'],
      storage: ['Versioning', 'Lifecycle Management'],
      database: ['Automated Backups', 'Read Replicas']
    };
    
    return [
      ...baseFeatures,
      ...providerFeatures[provider],
      ...categoryFeatures[category]
    ];
  }

  private async storeServiceDataInDatabase(serviceData: ServiceData[]): Promise<void> {
    try {
      await this.db.transaction(async (client) => {
        for (const data of serviceData) {
          await client.query(`
            INSERT INTO service_cache (
              service_id, provider, name, specifications, pricing, last_updated
            ) VALUES ($1, $2, $3, $4, $5, NOW())
            ON CONFLICT (service_id) 
            DO UPDATE SET 
              specifications = $4,
              pricing = $5,
              last_updated = NOW()
          `, [
            data.serviceId,
            data.provider,
            data.name,
            JSON.stringify(data.specifications),
            JSON.stringify(data.pricing)
          ]);
        }
      });
    } catch (error) {
      console.error('Failed to store service data in database:', error);
      // Don't throw - this is a fallback mechanism
    }
  }

  /**
   * Get service data from database (fallback method)
   */
  async getServiceDataFromDatabase(provider: CloudProvider): Promise<ServiceData[]> {
    try {
      const rows = await this.db.query<{
        service_id: string;
        provider: string;
        name: string;
        specifications: string;
        pricing: string;
      }>(`
        SELECT service_id, provider, name, specifications, pricing
        FROM service_cache 
        WHERE provider = $1 
        AND last_updated > NOW() - INTERVAL '24 hours'
      `, [provider]);

      return rows.map(row => ({
        provider: row.provider as CloudProvider,
        serviceId: row.service_id,
        name: row.name,
        specifications: JSON.parse(row.specifications),
        pricing: JSON.parse(row.pricing)
      }));
    } catch (error) {
      console.error('Failed to get service data from database:', error);
      return [];
    }
  }

  private async getServicesByTypeFromDatabase(type: ServiceCategory): Promise<CloudService[]> {
    try {
      const rows = await this.db.query<{
        id: string;
        provider: string;
        name: string;
        category: string;
        specifications: string;
        pricing: string;
        availability: string;
        features: string;
        last_updated: Date;
      }>(`
        SELECT * FROM cloud_services 
        WHERE category = $1 
        AND last_updated > NOW() - INTERVAL '24 hours'
      `, [type]);

      return rows.map(row => ({
        id: row.id,
        provider: row.provider as CloudProvider,
        name: row.name,
        category: row.category as ServiceCategory,
        specifications: JSON.parse(row.specifications),
        pricing: JSON.parse(row.pricing),
        availability: JSON.parse(row.availability),
        features: JSON.parse(row.features),
        lastUpdated: row.last_updated
      }));
    } catch (error) {
      console.error('Failed to get services by type from database:', error);
      return [];
    }
  }
}

// Singleton instance
let dataManager: CloudDataManager | null = null;

export function getDataManager(): CloudDataManager {
  if (!dataManager) {
    dataManager = new CloudDataManager();
  }
  return dataManager;
}