// Azure API client for pricing and service data

import { CloudService, ServiceData, CloudProvider } from '../../../src/types';
import { ApiClient } from '../../types/interfaces';

// Mock Azure SDK types (in real implementation, these would come from @azure/arm-compute, etc.)
interface AzurePricingResponse {
  Items: Array<{
    productName: string;
    skuName: string;
    serviceName: string;
    serviceFamily: string;
    unitPrice: number;
    currencyCode: string;
    location: string;
    meterId: string;
    meterName: string;
    unitOfMeasure: string;
  }>;
}

interface AzureVMSize {
  name: string;
  numberOfCores: number;
  memoryInMB: number;
  maxDataDiskCount: number;
  osDiskSizeInMB: number;
  resourceDiskSizeInMB: number;
}

export class AzureApiClient implements ApiClient {
  private subscriptionId: string;
  private clientId: string;
  private clientSecret: string;
  private tenantId: string;
  private rateLimitDelay: number = 200; // ms between requests
  private lastRequestTime: number = 0;

  constructor() {
    this.subscriptionId = process.env.AZURE_SUBSCRIPTION_ID || '';
    this.clientId = process.env.AZURE_CLIENT_ID || '';
    this.clientSecret = process.env.AZURE_CLIENT_SECRET || '';
    this.tenantId = process.env.AZURE_TENANT_ID || '';
  }

  /**
   * Authenticate with Azure services
   */
  async authenticate(): Promise<boolean> {
    try {
      // In real implementation, this would authenticate with Azure AD
      if (!this.clientId || !this.clientSecret || !this.tenantId) {
        console.warn('Azure credentials not configured');
        return false;
      }

      // Mock authentication check
      return true;
    } catch (error) {
      console.error('Azure authentication failed:', error);
      return false;
    }
  }

  /**
   * Fetch pricing data for specific service type
   */
  async fetchPricingData(serviceType: string, region?: string): Promise<ServiceData[]> {
    await this.handleRateLimit();

    try {
      const targetRegion = region || 'East US';
      
      switch (serviceType.toLowerCase()) {
        case 'compute':
        case 'vm':
          return await this.fetchVMPricingData(targetRegion);
        case 'storage':
        case 'blob':
          return await this.fetchBlobStoragePricingData(targetRegion);
        case 'database':
        case 'sql':
          return await this.fetchSQLDatabasePricingData(targetRegion);
        default:
          throw new Error(`Unsupported service type: ${serviceType}`);
      }
    } catch (error) {
      console.error(`Failed to fetch Azure ${serviceType} pricing:`, error);
      throw error;
    }
  }

  /**
   * Handle rate limiting
   */
  async handleRateLimit(error?: any): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.rateLimitDelay) {
      const waitTime = this.rateLimitDelay - timeSinceLastRequest;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    // Handle specific rate limit errors
    if (error && (error.code === 'TooManyRequests' || error.status === 429)) {
      const backoffTime = Math.min(2000 * Math.pow(2, Math.random()), 60000); // Exponential backoff with jitter
      console.warn(`Azure rate limit hit, backing off for ${backoffTime}ms`);
      await new Promise(resolve => setTimeout(resolve, backoffTime));
    }
    
    this.lastRequestTime = Date.now();
  }

  /**
   * Validate API response structure
   */
  validateResponse(response: any): boolean {
    if (!response) return false;
    
    // Basic validation - in real implementation, this would be more comprehensive
    if (response.error) {
      console.error('Azure API error:', response.error);
      return false;
    }
    
    return true;
  }

  /**
   * Fetch Azure VM pricing data
   */
  private async fetchVMPricingData(region: string): Promise<ServiceData[]> {
    // Mock Azure VM pricing data - in real implementation, this would call Azure Pricing API
    const mockVMData: ServiceData[] = [
      {
        provider: 'Azure',
        serviceId: 'azure-vm-b1s',
        name: 'Standard B1s',
        specifications: {
          cpu: 1,
          memory: 1,
          storage: 4,
          network: 2 // Gbps equivalent
        },
        pricing: {
          hourly: 0.0104,
          monthly: 7.59,
          annual: 91.1,
          region: region
        }
      },
      {
        provider: 'Azure',
        serviceId: 'azure-vm-b2s',
        name: 'Standard B2s',
        specifications: {
          cpu: 2,
          memory: 4,
          storage: 8,
          network: 3
        },
        pricing: {
          hourly: 0.0496,
          monthly: 36.21,
          annual: 434.5,
          region: region
        }
      },
      {
        provider: 'Azure',
        serviceId: 'azure-vm-d2s-v3',
        name: 'Standard D2s v3',
        specifications: {
          cpu: 2,
          memory: 8,
          storage: 16,
          network: 5
        },
        pricing: {
          hourly: 0.096,
          monthly: 70.08,
          annual: 840.96,
          region: region
        }
      },
      {
        provider: 'Azure',
        serviceId: 'azure-vm-d4s-v3',
        name: 'Standard D4s v3',
        specifications: {
          cpu: 4,
          memory: 16,
          storage: 32,
          network: 8
        },
        pricing: {
          hourly: 0.192,
          monthly: 140.16,
          annual: 1681.92,
          region: region
        }
      },
      {
        provider: 'Azure',
        serviceId: 'azure-vm-f2s-v2',
        name: 'Standard F2s v2',
        specifications: {
          cpu: 2,
          memory: 4,
          storage: 16,
          network: 5
        },
        pricing: {
          hourly: 0.085,
          monthly: 62.05,
          annual: 744.6,
          region: region
        }
      }
    ];

    return mockVMData;
  }

  /**
   * Fetch Azure Blob Storage pricing data
   */
  private async fetchBlobStoragePricingData(region: string): Promise<ServiceData[]> {
    // Mock Azure Blob Storage pricing data
    const mockBlobData: ServiceData[] = [
      {
        provider: 'Azure',
        serviceId: 'azure-blob-hot',
        name: 'Blob Storage Hot Tier',
        specifications: {
          cpu: 0,
          memory: 0,
          storage: 1000, // GB
          network: 0
        },
        pricing: {
          hourly: 0.0184 / 24, // $0.0184 per GB per month
          monthly: 18.4, // per TB
          annual: 220.8,
          region: region
        }
      },
      {
        provider: 'Azure',
        serviceId: 'azure-blob-cool',
        name: 'Blob Storage Cool Tier',
        specifications: {
          cpu: 0,
          memory: 0,
          storage: 1000,
          network: 0
        },
        pricing: {
          hourly: 0.01 / 24,
          monthly: 10.0, // per TB
          annual: 120.0,
          region: region
        }
      },
      {
        provider: 'Azure',
        serviceId: 'azure-blob-archive',
        name: 'Blob Storage Archive Tier',
        specifications: {
          cpu: 0,
          memory: 0,
          storage: 1000,
          network: 0
        },
        pricing: {
          hourly: 0.00099 / 24,
          monthly: 0.99, // per TB
          annual: 11.88,
          region: region
        }
      }
    ];

    return mockBlobData;
  }

  /**
   * Fetch Azure SQL Database pricing data
   */
  private async fetchSQLDatabasePricingData(region: string): Promise<ServiceData[]> {
    // Mock Azure SQL Database pricing data
    const mockSQLData: ServiceData[] = [
      {
        provider: 'Azure',
        serviceId: 'azure-sql-basic',
        name: 'SQL Database Basic',
        specifications: {
          cpu: 1,
          memory: 2,
          storage: 2,
          network: 2
        },
        pricing: {
          hourly: 0.0068,
          monthly: 4.97,
          annual: 59.64,
          region: region
        }
      },
      {
        provider: 'Azure',
        serviceId: 'azure-sql-s0',
        name: 'SQL Database S0',
        specifications: {
          cpu: 1,
          memory: 4,
          storage: 250,
          network: 3
        },
        pricing: {
          hourly: 0.0203,
          monthly: 14.82,
          annual: 177.84,
          region: region
        }
      },
      {
        provider: 'Azure',
        serviceId: 'azure-sql-s1',
        name: 'SQL Database S1',
        specifications: {
          cpu: 1,
          memory: 4,
          storage: 250,
          network: 3
        },
        pricing: {
          hourly: 0.041,
          monthly: 29.93,
          annual: 359.16,
          region: region
        }
      },
      {
        provider: 'Azure',
        serviceId: 'azure-sql-p1',
        name: 'SQL Database P1',
        specifications: {
          cpu: 2,
          memory: 8,
          storage: 500,
          network: 5
        },
        pricing: {
          hourly: 0.205,
          monthly: 149.65,
          annual: 1795.8,
          region: region
        }
      }
    ];

    return mockSQLData;
  }

  /**
   * Convert ServiceData to CloudService format
   */
  convertToCloudService(serviceData: ServiceData, category: 'compute' | 'storage' | 'database'): CloudService {
    const baseService: CloudService = {
      id: serviceData.serviceId,
      provider: 'Azure',
      name: serviceData.name,
      category: category,
      specifications: {},
      pricing: {
        hourly: serviceData.pricing.hourly,
        monthly: serviceData.pricing.monthly,
        annual: serviceData.pricing.annual,
        region: serviceData.pricing.region,
        additionalCosts: {
          dataTransfer: this.calculateDataTransferCost(category),
          storage: category === 'compute' ? this.calculateStorageCost() : undefined
        }
      },
      availability: {
        regions: this.getAzureRegions(),
        uptime: this.getServiceUptime(category),
        sla: this.getServiceSLA(category)
      },
      features: this.getServiceFeatures(category, serviceData.name),
      lastUpdated: new Date()
    };

    // Set specifications based on category
    if (category === 'compute') {
      baseService.specifications.compute = {
        vcpus: serviceData.specifications.cpu,
        memory: serviceData.specifications.memory,
        storage: serviceData.specifications.storage,
        networkPerformance: this.convertNetworkPerformance(serviceData.specifications.network)
      };
    } else if (category === 'storage') {
      baseService.specifications.storage = {
        capacity: serviceData.specifications.storage,
        iops: this.getStorageIOPS(serviceData.name),
        throughput: this.getStorageThroughput(serviceData.name),
        durability: this.getStorageDurability(serviceData.name)
      };
    } else if (category === 'database') {
      baseService.specifications.database = {
        engine: 'SQL Server', // Azure SQL Database
        version: this.getDatabaseVersion(serviceData.name),
        maxConnections: this.getDatabaseMaxConnections(serviceData.specifications.memory),
        backupRetention: 7 // Default 7 days for Azure SQL
      };
    }

    return baseService;
  }

  /**
   * Helper methods for service conversion
   */
  private calculateDataTransferCost(category: string): number {
    // Azure data transfer costs (simplified)
    switch (category) {
      case 'compute': return 0.087; // per GB
      case 'storage': return 0.087;
      case 'database': return 0.087;
      default: return 0.087;
    }
  }

  private calculateStorageCost(): number {
    return 0.048; // Premium SSD cost per GB per month
  }

  private getAzureRegions(): string[] {
    return [
      'East US', 'West US 2', 'West Europe', 'North Europe',
      'Southeast Asia', 'East Asia', 'Central US', 'UK South'
    ];
  }

  private getServiceUptime(category: string): number {
    // Azure SLA uptimes
    switch (category) {
      case 'compute': return 99.95; // VM with single instance
      case 'storage': return 99.9; // Blob Storage
      case 'database': return 99.99; // SQL Database
      default: return 99.9;
    }
  }

  private getServiceSLA(category: string): string {
    switch (category) {
      case 'compute': return '99.95% Monthly Uptime Percentage';
      case 'storage': return '99.9% Monthly Uptime Percentage';
      case 'database': return '99.99% Monthly Uptime Percentage';
      default: return '99.9% Monthly Uptime Percentage';
    }
  }

  private getServiceFeatures(category: string, serviceName: string): string[] {
    const baseFeatures = ['Auto Scaling', 'Azure Monitor', 'Azure Active Directory Integration'];
    
    if (category === 'compute') {
      return [...baseFeatures, 'Azure Hybrid Benefit', 'Reserved Instances', 'Load Balancer'];
    } else if (category === 'storage') {
      if (serviceName.includes('Archive')) {
        return [...baseFeatures, 'Long-term Retention', 'Immutable Storage'];
      }
      return [...baseFeatures, 'Geo-Redundant Storage', 'Lifecycle Management', 'Soft Delete'];
    } else if (category === 'database') {
      return [...baseFeatures, 'Automated Backups', 'Geo-Replication', 'Elastic Pools'];
    }
    
    return baseFeatures;
  }

  private convertNetworkPerformance(gbps: number): string {
    if (gbps >= 8) return 'High';
    if (gbps >= 5) return 'Moderate';
    if (gbps >= 2) return 'Low';
    return 'Very Low';
  }

  private getStorageIOPS(serviceName: string): number {
    if (serviceName.includes('Archive')) return 0;
    if (serviceName.includes('Cool')) return 500;
    return 2000; // Hot tier
  }

  private getStorageThroughput(serviceName: string): number {
    if (serviceName.includes('Archive')) return 0;
    return 200; // MB/s
  }

  private getStorageDurability(serviceName: string): number {
    return 99.999999999; // 11 9's for Azure Blob Storage
  }

  private getDatabaseVersion(serviceName: string): string {
    if (serviceName.includes('Basic')) return '12.0';
    return '12.0'; // SQL Server 2019
  }

  private getDatabaseMaxConnections(memoryGB: number): number {
    // Rough calculation based on memory and service tier
    return Math.max(30, memoryGB * 75);
  }

  /**
   * Get all available services for a category
   */
  async getAllServices(category: 'compute' | 'storage' | 'database', region?: string): Promise<CloudService[]> {
    const serviceData = await this.fetchPricingData(category, region);
    return serviceData.map(data => this.convertToCloudService(data, category));
  }

  /**
   * Get service by ID
   */
  async getServiceById(serviceId: string, region?: string): Promise<CloudService | null> {
    try {
      // Determine category from service ID
      let category: 'compute' | 'storage' | 'database';
      if (serviceId.includes('vm')) category = 'compute';
      else if (serviceId.includes('blob')) category = 'storage';
      else if (serviceId.includes('sql')) category = 'database';
      else return null;

      const services = await this.getAllServices(category, region);
      return services.find(service => service.id === serviceId) || null;
    } catch (error) {
      console.error(`Failed to get Azure service ${serviceId}:`, error);
      return null;
    }
  }

  /**
   * Get Azure-specific pricing information
   */
  async getHybridBenefitPricing(serviceId: string, region?: string): Promise<number | null> {
    try {
      const service = await this.getServiceById(serviceId, region);
      if (!service || service.category !== 'compute') return null;
      
      // Azure Hybrid Benefit can provide up to 40% savings on Windows VMs
      const hybridDiscount = 0.4;
      return service.pricing.hourly * (1 - hybridDiscount);
    } catch (error) {
      console.error('Failed to calculate Azure Hybrid Benefit pricing:', error);
      return null;
    }
  }

  /**
   * Get Reserved Instance pricing
   */
  async getReservedInstancePricing(serviceId: string, termYears: 1 | 3 = 1, region?: string): Promise<number | null> {
    try {
      const service = await this.getServiceById(serviceId, region);
      if (!service || service.category !== 'compute') return null;
      
      // Reserved Instance discounts (simplified)
      const discounts = {
        1: 0.2,  // 20% discount for 1 year
        3: 0.4   // 40% discount for 3 years
      };
      
      const discount = discounts[termYears];
      return service.pricing.hourly * (1 - discount);
    } catch (error) {
      console.error('Failed to calculate Azure Reserved Instance pricing:', error);
      return null;
    }
  }
}