// CloudService database model

import { CloudService, ServiceSpecifications, PricingDetails, AvailabilityInfo, CloudProvider, ServiceCategory } from '../../src/types';

export interface CloudServiceRow {
  id: string;
  provider: string;
  name: string;
  category: string;
  specifications: any; // JSONB
  pricing: any; // JSONB
  availability: any; // JSONB
  features: string[];
  last_updated: Date;
  created_at: Date;
}

export class CloudServiceModel {
  /**
   * Converts database row to CloudService object
   */
  static fromRow(row: CloudServiceRow): CloudService {
    return {
      id: row.id,
      provider: row.provider as CloudProvider,
      name: row.name,
      category: row.category as ServiceCategory,
      specifications: this.parseSpecifications(row.specifications),
      pricing: this.parsePricing(row.pricing),
      availability: this.parseAvailability(row.availability),
      features: row.features || [],
      lastUpdated: row.last_updated
    };
  }

  /**
   * Converts CloudService object to database row format
   */
  static toRow(service: CloudService): Omit<CloudServiceRow, 'created_at'> {
    return {
      id: service.id,
      provider: service.provider,
      name: service.name,
      category: service.category,
      specifications: JSON.stringify(service.specifications),
      pricing: JSON.stringify(service.pricing),
      availability: JSON.stringify(service.availability),
      features: service.features,
      last_updated: service.lastUpdated
    };
  }

  /**
   * Validates CloudService data structure
   */
  static validate(service: Partial<CloudService>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Required fields
    if (!service.id) errors.push('Service ID is required');
    if (!service.provider) errors.push('Provider is required');
    if (!service.name) errors.push('Service name is required');
    if (!service.category) errors.push('Service category is required');

    // Validate provider
    if (service.provider && !['AWS', 'Azure', 'GCP'].includes(service.provider)) {
      errors.push('Provider must be AWS, Azure, or GCP');
    }

    // Validate category
    if (service.category && !['compute', 'storage', 'database'].includes(service.category)) {
      errors.push('Category must be compute, storage, or database');
    }

    // Validate specifications
    if (service.specifications) {
      const specErrors = this.validateSpecifications(service.specifications);
      errors.push(...specErrors);
    }

    // Validate pricing
    if (service.pricing) {
      const pricingErrors = this.validatePricing(service.pricing);
      errors.push(...pricingErrors);
    }

    // Validate availability
    if (service.availability) {
      const availabilityErrors = this.validateAvailability(service.availability);
      errors.push(...availabilityErrors);
    }

    // Validate features
    if (service.features && !Array.isArray(service.features)) {
      errors.push('Features must be an array');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validates service specifications
   */
  private static validateSpecifications(specs: ServiceSpecifications): string[] {
    const errors: string[] = [];

    if (specs.compute) {
      const compute = specs.compute;
      if (typeof compute.vcpus !== 'number' || compute.vcpus <= 0) {
        errors.push('Compute vCPUs must be a positive number');
      }
      if (typeof compute.memory !== 'number' || compute.memory <= 0) {
        errors.push('Compute memory must be a positive number');
      }
      if (typeof compute.storage !== 'number' || compute.storage < 0) {
        errors.push('Compute storage must be a non-negative number');
      }
      if (!compute.networkPerformance || typeof compute.networkPerformance !== 'string') {
        errors.push('Network performance description is required');
      }
    }

    if (specs.storage) {
      const storage = specs.storage;
      if (typeof storage.capacity !== 'number' || storage.capacity <= 0) {
        errors.push('Storage capacity must be a positive number');
      }
      if (typeof storage.iops !== 'number' || storage.iops < 0) {
        errors.push('Storage IOPS must be a non-negative number');
      }
      if (typeof storage.throughput !== 'number' || storage.throughput < 0) {
        errors.push('Storage throughput must be a non-negative number');
      }
      if (typeof storage.durability !== 'number' || storage.durability < 0 || storage.durability > 100) {
        errors.push('Storage durability must be between 0 and 100');
      }
    }

    if (specs.database) {
      const database = specs.database;
      if (!database.engine || typeof database.engine !== 'string') {
        errors.push('Database engine is required');
      }
      if (!database.version || typeof database.version !== 'string') {
        errors.push('Database version is required');
      }
      if (typeof database.maxConnections !== 'number' || database.maxConnections <= 0) {
        errors.push('Database max connections must be a positive number');
      }
      if (typeof database.backupRetention !== 'number' || database.backupRetention < 0) {
        errors.push('Database backup retention must be a non-negative number');
      }
    }

    return errors;
  }

  /**
   * Validates pricing details
   */
  private static validatePricing(pricing: PricingDetails): string[] {
    const errors: string[] = [];

    if (typeof pricing.hourly !== 'number' || pricing.hourly < 0) {
      errors.push('Hourly pricing must be a non-negative number');
    }
    if (typeof pricing.monthly !== 'number' || pricing.monthly < 0) {
      errors.push('Monthly pricing must be a non-negative number');
    }
    if (typeof pricing.annual !== 'number' || pricing.annual < 0) {
      errors.push('Annual pricing must be a non-negative number');
    }
    if (!pricing.region || typeof pricing.region !== 'string') {
      errors.push('Pricing region is required');
    }

    // Validate additional costs if present
    if (pricing.additionalCosts) {
      Object.entries(pricing.additionalCosts).forEach(([key, value]) => {
        if (value !== undefined && (typeof value !== 'number' || value < 0)) {
          errors.push(`Additional cost ${key} must be a non-negative number`);
        }
      });
    }

    return errors;
  }

  /**
   * Validates availability information
   */
  private static validateAvailability(availability: AvailabilityInfo): string[] {
    const errors: string[] = [];

    if (!Array.isArray(availability.regions) || availability.regions.length === 0) {
      errors.push('At least one region is required');
    }

    if (typeof availability.uptime !== 'number' || availability.uptime < 0 || availability.uptime > 100) {
      errors.push('Uptime must be between 0 and 100');
    }

    if (!availability.sla || typeof availability.sla !== 'string') {
      errors.push('SLA description is required');
    }

    return errors;
  }

  /**
   * Parses specifications from database JSON
   */
  private static parseSpecifications(specs: any): ServiceSpecifications {
    if (typeof specs === 'string') {
      specs = JSON.parse(specs);
    }
    return specs as ServiceSpecifications;
  }

  /**
   * Parses pricing from database JSON
   */
  private static parsePricing(pricing: any): PricingDetails {
    if (typeof pricing === 'string') {
      pricing = JSON.parse(pricing);
    }
    return pricing as PricingDetails;
  }

  /**
   * Parses availability from database JSON
   */
  private static parseAvailability(availability: any): AvailabilityInfo {
    if (typeof availability === 'string') {
      availability = JSON.parse(availability);
    }
    return availability as AvailabilityInfo;
  }

  /**
   * Creates a new service ID
   */
  static generateId(provider: CloudProvider, name: string): string {
    const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const timestamp = Date.now().toString(36);
    return `${provider.toLowerCase()}-${cleanName}-${timestamp}`;
  }

  /**
   * Validates service data for database insertion
   */
  static validateForInsert(service: CloudService): { isValid: boolean; errors: string[] } {
    const validation = this.validate(service);
    
    // Additional checks for database insertion
    if (validation.isValid) {
      // Check for required nested objects
      if (!service.specifications || Object.keys(service.specifications).length === 0) {
        validation.errors.push('Service specifications are required');
        validation.isValid = false;
      }
      
      if (!service.pricing) {
        validation.errors.push('Service pricing is required');
        validation.isValid = false;
      }
      
      if (!service.availability) {
        validation.errors.push('Service availability is required');
        validation.isValid = false;
      }
    }

    return validation;
  }

  /**
   * Sanitizes service data for safe database storage
   */
  static sanitize(service: CloudService): CloudService {
    return {
      ...service,
      name: service.name.trim(),
      features: service.features.map(f => f.trim()).filter(f => f.length > 0),
      lastUpdated: new Date()
    };
  }
}