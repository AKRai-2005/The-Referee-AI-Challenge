// AWS API client for pricing and service data

import { CloudService, ServiceData, CloudProvider } from '../../../src/types';
import { ApiClient } from '../../types/interfaces';

// Mock AWS SDK types (in real implementation, these would come from aws-sdk)
interface AWSPricingResponse {
  PriceList: Array<{
    product: {
      productFamily: string;
      attributes: {
        instanceType?: string;
        vcpu?: string;
        memory?: string;
        storage?: string;
        networkPerformance?: string;
        location?: string;
        operatingSystem?: string;
      };
    };
    terms: {
      OnDemand?: Record<string, {
        priceDimensions: Record<string, {
          pricePerUnit: {
            USD: string;
          };
          unit: string;
        }>;
      }>;
    };
  }>;
}

interface AWSEC2Instance {
  InstanceType: string;
  VCpuInfo: {
    DefaultVCpus: number;
  };
  MemoryInfo: {
    SizeInMiB: number;
  };
  NetworkInfo: {
    NetworkPerformance: string;
  };
  InstanceStorageInfo?: {
    TotalSizeInGB: number;
  };
}

export class AWSApiClient implements ApiClient {
  private region: string;
  private accessKeyId: string;
  private secretAccessKey: string;
  private rateLimitDelay: number = 100; // ms between requests
  private lastRequestTime: number = 0;

  constructor() {
    this.region = process.env.AWS_REGION || 'us-east-1';
    this.accessKeyId = process.env.AWS_ACCESS_KEY_ID || '';
    this.secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || '';
  }

  /**
   * Authenticate with AWS services
   */
  async authenticate(): Promise<boolean> {
    try {
      // In real implementation, this would validate AWS credentials
      if (!this.accessKeyId || !this.secretAccessKey) {
        console.warn('AWS credentials not configured');
        return false;
      }

      // Mock authentication check
      return true;
    } catch (error) {
      console.error('AWS authentication failed:', error);
      return false;
    }
  }

  /**
   * Fetch pricing data for specific service type
   */
  async fetchPricingData(serviceType: string, region?: string): Promise<ServiceData[]> {
    await this.handleRateLimit();

    try {
      const targetRegion = region || this.region;
      
      switch (serviceType.toLowerCase()) {
        case 'compute':
        case 'ec2':
          return await this.fetchEC2PricingData(targetRegion);
        case 'storage':
        case 's3':
          return await this.fetchS3PricingData(targetRegion);
        case 'database':
        case 'rds':
          return await this.fetchRDSPricingData(targetRegion);
        default:
          throw new Error(`Unsupported service type: ${serviceType}`);
      }
    } catch (error) {
      console.error(`Failed to fetch AWS ${serviceType} pricing:`, error);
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
    if (error && error.code === 'Throttling') {
      const backoffTime = Math.min(1000 * Math.pow(2, Math.random()), 30000); // Exponential backoff with jitter
      console.warn(`AWS rate limit hit, backing off for ${backoffTime}ms`);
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
      console.error('AWS API error:', response.error);
      return false;
    }
    
    return true;
  }

  /**
   * Fetch EC2 pricing data
   */
  private async fetchEC2PricingData(region: string): Promise<ServiceData[]> {
    // Mock EC2 pricing data - in real implementation, this would call AWS Pricing API
    const mockEC2Data: ServiceData[] = [
      {
        provider: 'AWS',
        serviceId: 'aws-ec2-t3-micro',
        name: 'EC2 t3.micro',
        specifications: {
          cpu: 2,
          memory: 1,
          storage: 8,
          network: 2.5 // Gbps equivalent
        },
        pricing: {
          hourly: 0.0104,
          monthly: 7.59,
          annual: 91.1,
          region: region
        }
      },
      {
        provider: 'AWS',
        serviceId: 'aws-ec2-t3-small',
        name: 'EC2 t3.small',
        specifications: {
          cpu: 2,
          memory: 2,
          storage: 20,
          network: 5
        },
        pricing: {
          hourly: 0.0208,
          monthly: 15.18,
          annual: 182.2,
          region: region
        }
      },
      {
        provider: 'AWS',
        serviceId: 'aws-ec2-t3-medium',
        name: 'EC2 t3.medium',
        specifications: {
          cpu: 2,
          memory: 4,
          storage: 20,
          network: 5
        },
        pricing: {
          hourly: 0.0416,
          monthly: 30.37,
          annual: 364.4,
          region: region
        }
      },
      {
        provider: 'AWS',
        serviceId: 'aws-ec2-t3-large',
        name: 'EC2 t3.large',
        specifications: {
          cpu: 2,
          memory: 8,
          storage: 20,
          network: 5
        },
        pricing: {
          hourly: 0.0832,
          monthly: 60.74,
          annual: 728.8,
          region: region
        }
      },
      {
        provider: 'AWS',
        serviceId: 'aws-ec2-m5-large',
        name: 'EC2 m5.large',
        specifications: {
          cpu: 2,
          memory: 8,
          storage: 20,
          network: 10
        },
        pricing: {
          hourly: 0.096,
          monthly: 70.08,
          annual: 840.96,
          region: region
        }
      }
    ];

    return mockEC2Data;
  }

  /**
   * Fetch S3 pricing data
   */
  private async fetchS3PricingData(region: string): Promise<ServiceData[]> {
    // Mock S3 pricing data
    const mockS3Data: ServiceData[] = [
      {
        provider: 'AWS',
        serviceId: 'aws-s3-standard',
        name: 'S3 Standard',
        specifications: {
          cpu: 0,
          memory: 0,
          storage: 1000, // GB
          network: 0
        },
        pricing: {
          hourly: 0.023 / 24, // $0.023 per GB per month
          monthly: 23.0, // per TB
          annual: 276.0,
          region: region
        }
      },
      {
        provider: 'AWS',
        serviceId: 'aws-s3-ia',
        name: 'S3 Standard-IA',
        specifications: {
          cpu: 0,
          memory: 0,
          storage: 1000,
          network: 0
        },
        pricing: {
          hourly: 0.0125 / 24,
          monthly: 12.5, // per TB
          annual: 150.0,
          region: region
        }
      },
      {
        provider: 'AWS',
        serviceId: 'aws-s3-glacier',
        name: 'S3 Glacier',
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
      }
    ];

    return mockS3Data;
  }

  /**
   * Fetch RDS pricing data
   */
  private async fetchRDSPricingData(region: string): Promise<ServiceData[]> {
    // Mock RDS pricing data
    const mockRDSData: ServiceData[] = [
      {
        provider: 'AWS',
        serviceId: 'aws-rds-mysql-t3-micro',
        name: 'RDS MySQL t3.micro',
        specifications: {
          cpu: 2,
          memory: 1,
          storage: 20,
          network: 2.5
        },
        pricing: {
          hourly: 0.017,
          monthly: 12.41,
          annual: 148.92,
          region: region
        }
      },
      {
        provider: 'AWS',
        serviceId: 'aws-rds-mysql-t3-small',
        name: 'RDS MySQL t3.small',
        specifications: {
          cpu: 2,
          memory: 2,
          storage: 20,
          network: 5
        },
        pricing: {
          hourly: 0.034,
          monthly: 24.82,
          annual: 297.84,
          region: region
        }
      },
      {
        provider: 'AWS',
        serviceId: 'aws-rds-postgres-t3-medium',
        name: 'RDS PostgreSQL t3.medium',
        specifications: {
          cpu: 2,
          memory: 4,
          storage: 20,
          network: 5
        },
        pricing: {
          hourly: 0.068,
          monthly: 49.64,
          annual: 595.68,
          region: region
        }
      }
    ];

    return mockRDSData;
  }

  /**
   * Convert ServiceData to CloudService format
   */
  convertToCloudService(serviceData: ServiceData, category: 'compute' | 'storage' | 'database'): CloudService {
    const baseService: CloudService = {
      id: serviceData.serviceId,
      provider: 'AWS',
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
        regions: this.getAWSRegions(),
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
        backupRetention: 7 // Default 7 days for AWS RDS
      };
    }

    return baseService;
  }

  /**
   * Helper methods for service conversion
   */
  private calculateDataTransferCost(category: string): number {
    // AWS data transfer costs (simplified)
    switch (category) {
      case 'compute': return 0.09; // per GB
      case 'storage': return 0.09;
      case 'database': return 0.09;
      default: return 0.09;
    }
  }

  private calculateStorageCost(): number {
    return 0.10; // EBS gp2 cost per GB per month
  }

  private getAWSRegions(): string[] {
    return [
      'us-east-1', 'us-west-2', 'eu-west-1', 'eu-central-1',
      'ap-southeast-1', 'ap-northeast-1', 'ca-central-1'
    ];
  }

  private getServiceUptime(category: string): number {
    // AWS SLA uptimes
    switch (category) {
      case 'compute': return 99.99; // EC2
      case 'storage': return 99.999999999; // S3 durability
      case 'database': return 99.95; // RDS
      default: return 99.9;
    }
  }

  private getServiceSLA(category: string): string {
    switch (category) {
      case 'compute': return '99.99% Monthly Uptime Percentage';
      case 'storage': return '99.999999999% Durability';
      case 'database': return '99.95% Monthly Uptime Percentage';
      default: return '99.9% Monthly Uptime Percentage';
    }
  }

  private getServiceFeatures(category: string, serviceName: string): string[] {
    const baseFeatures = ['Auto Scaling', 'CloudWatch Monitoring', 'IAM Integration'];
    
    if (category === 'compute') {
      return [...baseFeatures, 'Spot Instances', 'Reserved Instances', 'Elastic Load Balancing'];
    } else if (category === 'storage') {
      if (serviceName.includes('Glacier')) {
        return [...baseFeatures, 'Long-term Archival', 'Vault Lock'];
      }
      return [...baseFeatures, 'Versioning', 'Cross-Region Replication', 'Lifecycle Management'];
    } else if (category === 'database') {
      return [...baseFeatures, 'Automated Backups', 'Multi-AZ Deployment', 'Read Replicas'];
    }
    
    return baseFeatures;
  }

  private convertNetworkPerformance(gbps: number): string {
    if (gbps >= 10) return 'Up to 10 Gigabit';
    if (gbps >= 5) return 'Up to 5 Gigabit';
    if (gbps >= 1) return 'High';
    return 'Moderate';
  }

  private getStorageIOPS(serviceName: string): number {
    if (serviceName.includes('Glacier')) return 0;
    if (serviceName.includes('IA')) return 1000;
    return 3000; // Standard S3
  }

  private getStorageThroughput(serviceName: string): number {
    if (serviceName.includes('Glacier')) return 0;
    return 250; // MB/s
  }

  private getStorageDurability(serviceName: string): number {
    return 99.999999999; // 11 9's for all S3 storage classes
  }

  private extractDatabaseEngine(serviceName: string): string {
    if (serviceName.toLowerCase().includes('mysql')) return 'MySQL';
    if (serviceName.toLowerCase().includes('postgres')) return 'PostgreSQL';
    if (serviceName.toLowerCase().includes('oracle')) return 'Oracle';
    if (serviceName.toLowerCase().includes('sqlserver')) return 'SQL Server';
    return 'MySQL'; // Default
  }

  private getDatabaseVersion(serviceName: string): string {
    if (serviceName.includes('MySQL')) return '8.0';
    if (serviceName.includes('PostgreSQL')) return '13.7';
    return '8.0';
  }

  private getDatabaseMaxConnections(memoryGB: number): number {
    // Rough calculation based on memory
    return Math.max(100, memoryGB * 100);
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
      if (serviceId.includes('ec2')) category = 'compute';
      else if (serviceId.includes('s3')) category = 'storage';
      else if (serviceId.includes('rds')) category = 'database';
      else return null;

      const services = await this.getAllServices(category, region);
      return services.find(service => service.id === serviceId) || null;
    } catch (error) {
      console.error(`Failed to get AWS service ${serviceId}:`, error);
      return null;
    }
  }
}