// GCP API client for pricing and service data

import { CloudService, ServiceData, CloudProvider } from '../../../src/types';
import { ApiClient } from '../../types/interfaces';

// Mock GCP SDK types (in real implementation, these would come from @google-cloud/compute, etc.)
interface GCPPricingResponse {
  skus: Array<{
    name: string;
    skuId: string;
    description: string;
    category: {
      serviceDisplayName: string;
      resourceFamily: string;
      resourceGroup: string;
      usageType: string;
    };
    serviceRegions: string[];
    pricingInfo: Array<{
      summary: string;
      pricingExpression: {
        usageUnit: string;
        displayQuantity: number;
        tieredRates: Array<{
          startUsageAmount: number;
          unitPrice: {
            currencyCode: string;
            units: string;
            nanos: number;
          };
        }>;
      };
    }>;
  }>;
}

interface GCPMachineType {
  name: string;
  guestCpus: number;
  memoryMb: number;
  maximumPersistentDisks: number;
  maximumPersistentDisksSizeGb: string;
}

export class GCPApiClient implements ApiClient {
  private projectId: string;
  private keyFilename: string;
  private rateLimitDelay: number = 150; // ms between requests
  private lastRequestTime: number = 0;

  constructor() {
    this.projectId = process.env.GOOGLE_CLOUD_PROJECT_ID || '';
    this.keyFilename = process.env.GOOGLE_APPLICATION_CREDENTIALS || '';
  }

  /**
   * Authenticate with GCP services
   */
  async authenticate(): Promise<boolean> {
    try {
      // In real implementation, this would authenticate with Google Cloud
      if (!this.projectId || !this.keyFilename) {
        console.warn('GCP credentials not configured');
        return false;
      }

      // Mock authentication check
      return true;
    } catch (error) {
      console.error('GCP authentication failed:', error);
      return false;
    }
  }

  /**
   * Fetch pricing data for specific service type
   */
  async fetchPricingData(serviceType: string, region?: string): Promise<ServiceData[]> {
    await this.handleRateLimit();

    try {
      const targetRegion = region || 'us-central1';
      
      switch (serviceType.toLowerCase()) {
        case 'compute':
        case 'gce':
          return await this.fetchComputeEnginePricingData(targetRegion);
        case 'storage':
        case 'gcs':
          return await this.fetchCloudStoragePricingData(targetRegion);
        case 'database':
        case 'cloudsql':
          return await this.fetchCloudSQLPricingData(targetRegion);
        default:
          throw new Error(`Unsupported service type: ${serviceType}`);
      }
    } catch (error) {
      console.error(`Failed to fetch GCP ${serviceType} pricing:`, error);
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
    if (error && (error.code === 429 || error.message?.includes('quota'))) {
      const backoffTime = Math.min(1500 * Math.pow(2, Math.random()), 45000); // Exponential backoff with jitter
      console.warn(`GCP rate limit hit, backing off for ${backoffTime}ms`);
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
      console.error('GCP API error:', response.error);
      return false;
    }
    
    return true;
  }

  /**
   * Fetch GCP Compute Engine pricing data
   */
  private async fetchComputeEnginePricingData(region: string): Promise<ServiceData[]> {
    // Mock GCP Compute Engine pricing data - in real implementation, this would call GCP Cloud Billing API
    const mockGCEData: ServiceData[] = [
      {
        provider: 'GCP',
        serviceId: 'gcp-gce-e2-micro',
        name: 'e2-micro',
        specifications: {
          cpu: 2,
          memory: 1,
          storage: 10,
          network: 1 // Gbps equivalent
        },
        pricing: {
          hourly: 0.008467,
          monthly: 6.18,
          annual: 74.16,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-gce-e2-small',
        name: 'e2-small',
        specifications: {
          cpu: 2,
          memory: 2,
          storage: 10,
          network: 2
        },
        pricing: {
          hourly: 0.016935,
          monthly: 12.36,
          annual: 148.32,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-gce-e2-medium',
        name: 'e2-medium',
        specifications: {
          cpu: 2,
          memory: 4,
          storage: 10,
          network: 4
        },
        pricing: {
          hourly: 0.03387,
          monthly: 24.73,
          annual: 296.76,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-gce-e2-standard-2',
        name: 'e2-standard-2',
        specifications: {
          cpu: 2,
          memory: 8,
          storage: 10,
          network: 4
        },
        pricing: {
          hourly: 0.0670,
          monthly: 48.91,
          annual: 586.92,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-gce-n1-standard-1',
        name: 'n1-standard-1',
        specifications: {
          cpu: 1,
          memory: 3.75,
          storage: 10,
          network: 2
        },
        pricing: {
          hourly: 0.0475,
          monthly: 34.68,
          annual: 416.1,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-gce-n1-standard-2',
        name: 'n1-standard-2',
        specifications: {
          cpu: 2,
          memory: 7.5,
          storage: 10,
          network: 4
        },
        pricing: {
          hourly: 0.095,
          monthly: 69.35,
          annual: 832.2,
          region: region
        }
      }
    ];

    return mockGCEData;
  }

  /**
   * Fetch GCP Cloud Storage pricing data
   */
  private async fetchCloudStoragePricingData(region: string): Promise<ServiceData[]> {
    // Mock GCP Cloud Storage pricing data
    const mockGCSData: ServiceData[] = [
      {
        provider: 'GCP',
        serviceId: 'gcp-gcs-standard',
        name: 'Cloud Storage Standard',
        specifications: {
          cpu: 0,
          memory: 0,
          storage: 1000, // GB
          network: 0
        },
        pricing: {
          hourly: 0.020 / 24, // $0.020 per GB per month
          monthly: 20.0, // per TB
          annual: 240.0,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-gcs-nearline',
        name: 'Cloud Storage Nearline',
        specifications: {
          cpu: 0,
          memory: 0,
          storage: 1000,
          network: 0
        },
        pricing: {
          hourly: 0.010 / 24,
          monthly: 10.0, // per TB
          annual: 120.0,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-gcs-coldline',
        name: 'Cloud Storage Coldline',
        specifications: {
          cpu: 0,
          memory: 0,
          storage: 1000,
          network: 0
        },
        pricing: {
          hourly: 0.004 / 24,
          monthly: 4.0, // per TB
          annual: 48.0,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-gcs-archive',
        name: 'Cloud Storage Archive',
        specifications: {
          cpu: 0,
          memory: 0,
          storage: 1000,
          network: 0
        },
        pricing: {
          hourly: 0.0012 / 24,
          monthly: 1.2, // per TB
          annual: 14.4,
          region: region
        }
      }
    ];

    return mockGCSData;
  }

  /**
   * Fetch GCP Cloud SQL pricing data
   */
  private async fetchCloudSQLPricingData(region: string): Promise<ServiceData[]> {
    // Mock GCP Cloud SQL pricing data
    const mockCloudSQLData: ServiceData[] = [
      {
        provider: 'GCP',
        serviceId: 'gcp-cloudsql-mysql-db-f1-micro',
        name: 'Cloud SQL MySQL db-f1-micro',
        specifications: {
          cpu: 1,
          memory: 0.6,
          storage: 10,
          network: 1
        },
        pricing: {
          hourly: 0.0150,
          monthly: 10.95,
          annual: 131.4,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-cloudsql-mysql-db-g1-small',
        name: 'Cloud SQL MySQL db-g1-small',
        specifications: {
          cpu: 1,
          memory: 1.7,
          storage: 10,
          network: 2
        },
        pricing: {
          hourly: 0.0500,
          monthly: 36.5,
          annual: 438.0,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-cloudsql-postgres-db-custom-1-3840',
        name: 'Cloud SQL PostgreSQL db-custom-1-3840',
        specifications: {
          cpu: 1,
          memory: 3.75,
          storage: 10,
          network: 2
        },
        pricing: {
          hourly: 0.0655,
          monthly: 47.82,
          annual: 573.84,
          region: region
        }
      },
      {
        provider: 'GCP',
        serviceId: 'gcp-cloudsql-postgres-db-custom-2-7680',
        name: 'Cloud SQL PostgreSQL db-custom-2-7680',
        specifications: {
          cpu: 2,
          memory: 7.5,
          storage: 10,
          network: 4
        },
        pricing: {
          hourly: 0.131,
          monthly: 95.63,
          annual: 1147.56,
          region: region
        }
      }
    ];

    return mockCloudSQLData;
  }

  /**
   * Convert ServiceData to CloudService format
   */
  convertToCloudService(serviceData: ServiceData, category: 'compute' | 'storage' | 'database'): CloudService {
    const baseService: CloudService = {
      id: serviceData.serviceId,
      provider: 'GCP',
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
        regions: this.getGCPRegions(),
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
        engine: this.extractDatabaseEngine(serviceData.name),
        version: this.getDatabaseVersion(serviceData.name),
        maxConnections: this.getDatabaseMaxConnections(serviceData.specifications.memory),
        backupRetention: 7 // Default 7 days for Cloud SQL
      };
    }

    return baseService;
  }

  /**
   * Helper methods for service conversion
   */
  private calculateDataTransferCost(category: string): number {
    // GCP data transfer costs (simplified)
    switch (category) {
      case 'compute': return 0.12; // per GB
      case 'storage': return 0.12;
      case 'database': return 0.12;
      default: return 0.12;
    }
  }

  private calculateStorageCost(): number {
    return 0.17; // SSD Persistent Disk cost per GB per month
  }

  private getGCPRegions(): string[] {
    return [
      'us-central1', 'us-west1', 'us-east1', 'europe-west1',
      'europe-west4', 'asia-southeast1', 'asia-northeast1', 'australia-southeast1'
    ];
  }

  private getServiceUptime(category: string): number {
    // GCP SLA uptimes
    switch (category) {
      case 'compute': return 99.99; // Compute Engine
      case 'storage': return 99.95; // Cloud Storage
      case 'database': return 99.95; // Cloud SQL
      default: return 99.9;
    }
  }

  private getServiceSLA(category: string): string {
    switch (category) {
      case 'compute': return '99.99% Monthly Uptime Percentage';
      case 'storage': return '99.95% Monthly Uptime Percentage';
      case 'database': return '99.95% Monthly Uptime Percentage';
      default: return '99.9% Monthly Uptime Percentage';
    }
  }

  private getServiceFeatures(category: string, serviceName: string): string[] {
    const baseFeatures = ['Auto Scaling', 'Cloud Monitoring', 'IAM Integration'];
    
    if (category === 'compute') {
      return [...baseFeatures, 'Sustained Use Discounts', 'Committed Use Contracts', 'Load Balancing'];
    } else if (category === 'storage') {
      if (serviceName.includes('Archive')) {
        return [...baseFeatures, 'Long-term Archival', 'Object Lifecycle Management'];
      }
      return [...baseFeatures, 'Multi-Regional Storage', 'Object Versioning', 'Bucket Lock'];
    } else if (category === 'database') {
      return [...baseFeatures, 'Automated Backups', 'High Availability', 'Read Replicas'];
    }
    
    return baseFeatures;
  }

  private convertNetworkPerformance(gbps: number): string {
    if (gbps >= 4) return 'Up to 4 Gbps';
    if (gbps >= 2) return 'Up to 2 Gbps';
    if (gbps >= 1) return 'Up to 1 Gbps';
    return 'Moderate';
  }

  private getStorageIOPS(serviceName: string): number {
    if (serviceName.includes('Archive')) return 0;
    if (serviceName.includes('Coldline')) return 100;
    if (serviceName.includes('Nearline')) return 1000;
    return 5000; // Standard
  }

  private getStorageThroughput(serviceName: string): number {
    if (serviceName.includes('Archive')) return 0;
    return 240; // MB/s
  }

  private getStorageDurability(serviceName: string): number {
    return 99.999999999; // 11 9's for GCP Cloud Storage
  }

  private extractDatabaseEngine(serviceName: string): string {
    if (serviceName.toLowerCase().includes('mysql')) return 'MySQL';
    if (serviceName.toLowerCase().includes('postgres')) return 'PostgreSQL';
    if (serviceName.toLowerCase().includes('sqlserver')) return 'SQL Server';
    return 'MySQL'; // Default
  }

  private getDatabaseVersion(serviceName: string): string {
    if (serviceName.includes('MySQL')) return '8.0';
    if (serviceName.includes('PostgreSQL')) return '13';
    return '8.0';
  }

  private getDatabaseMaxConnections(memoryGB: number): number {
    // Rough calculation based on memory
    return Math.max(25, Math.floor(memoryGB * 50));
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
      if (serviceId.includes('gce')) category = 'compute';
      else if (serviceId.includes('gcs')) category = 'storage';
      else if (serviceId.includes('cloudsql')) category = 'database';
      else return null;

      const services = await this.getAllServices(category, region);
      return services.find(service => service.id === serviceId) || null;
    } catch (error) {
      console.error(`Failed to get GCP service ${serviceId}:`, error);
      return null;
    }
  }

  /**
   * Get Sustained Use Discount pricing
   */
  async getSustainedUseDiscountPricing(serviceId: string, usagePercentage: number, region?: string): Promise<number | null> {
    try {
      const service = await this.getServiceById(serviceId, region);
      if (!service || service.category !== 'compute') return null;
      
      // GCP Sustained Use Discounts (simplified calculation)
      let discount = 0;
      if (usagePercentage >= 25) discount = 0.2;  // 20% discount for 25%+ usage
      if (usagePercentage >= 50) discount = 0.3;  // 30% discount for 50%+ usage
      if (usagePercentage >= 75) discount = 0.4;  // 40% discount for 75%+ usage
      
      return service.pricing.hourly * (1 - discount);
    } catch (error) {
      console.error('Failed to calculate GCP Sustained Use Discount pricing:', error);
      return null;
    }
  }

  /**
   * Get Committed Use Contract pricing
   */
  async getCommittedUseContractPricing(serviceId: string, termYears: 1 | 3 = 1, region?: string): Promise<number | null> {
    try {
      const service = await this.getServiceById(serviceId, region);
      if (!service || service.category !== 'compute') return null;
      
      // Committed Use Contract discounts (simplified)
      const discounts = {
        1: 0.37,  // 37% discount for 1 year
        3: 0.57   // 57% discount for 3 years
      };
      
      const discount = discounts[termYears];
      return service.pricing.hourly * (1 - discount);
    } catch (error) {
      console.error('Failed to calculate GCP Committed Use Contract pricing:', error);
      return null;
    }
  }

  /**
   * Get Preemptible Instance pricing
   */
  async getPreemptiblePricing(serviceId: string, region?: string): Promise<number | null> {
    try {
      const service = await this.getServiceById(serviceId, region);
      if (!service || service.category !== 'compute') return null;
      
      // Preemptible instances are up to 80% cheaper
      const discount = 0.8;
      return service.pricing.hourly * (1 - discount);
    } catch (error) {
      console.error('Failed to calculate GCP Preemptible pricing:', error);
      return null;
    }
  }
}