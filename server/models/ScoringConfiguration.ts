// ScoringConfiguration database model

import { ScoringConfiguration, ScoringWeights, ServiceCategory } from '../../src/types';
import { validateWeights } from '../../src/utils/scoring';

export interface ScoringConfigurationRow {
  id: string;
  user_id: string | null;
  name: string;
  weights: any; // JSONB
  service_types: string[];
  created_at: Date;
  updated_at: Date;
}

export class ScoringConfigurationModel {
  /**
   * Converts database row to ScoringConfiguration object
   */
  static fromRow(row: ScoringConfigurationRow): ScoringConfiguration {
    return {
      id: row.id,
      userId: row.user_id || '',
      name: row.name,
      weights: this.parseWeights(row.weights),
      serviceTypes: row.service_types as ServiceCategory[],
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  /**
   * Converts ScoringConfiguration object to database row format
   */
  static toRow(config: ScoringConfiguration): Omit<ScoringConfigurationRow, 'created_at' | 'updated_at'> {
    return {
      id: config.id,
      user_id: config.userId || null,
      name: config.name,
      weights: JSON.stringify(config.weights),
      service_types: config.serviceTypes
    };
  }

  /**
   * Validates ScoringConfiguration data structure
   */
  static validate(config: Partial<ScoringConfiguration>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Required fields
    if (!config.id) errors.push('Configuration ID is required');
    if (!config.name || config.name.trim().length === 0) {
      errors.push('Configuration name is required');
    }

    // Validate name length
    if (config.name && config.name.length > 255) {
      errors.push('Configuration name must be 255 characters or less');
    }

    // Validate weights
    if (!config.weights) {
      errors.push('Scoring weights are required');
    } else {
      const weightValidation = validateWeights(config.weights);
      if (!weightValidation.isValid) {
        errors.push(...weightValidation.errors);
      }
    }

    // Validate service types
    if (!config.serviceTypes || !Array.isArray(config.serviceTypes)) {
      errors.push('Service types must be an array');
    } else {
      const validTypes = ['compute', 'storage', 'database'];
      const invalidTypes = config.serviceTypes.filter(type => !validTypes.includes(type));
      if (invalidTypes.length > 0) {
        errors.push(`Invalid service types: ${invalidTypes.join(', ')}`);
      }
      if (config.serviceTypes.length === 0) {
        errors.push('At least one service type is required');
      }
    }

    // Validate user ID format if provided
    if (config.userId && typeof config.userId !== 'string') {
      errors.push('User ID must be a string');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Parses weights from database JSON
   */
  private static parseWeights(weights: any): ScoringWeights {
    if (typeof weights === 'string') {
      weights = JSON.parse(weights);
    }
    return weights as ScoringWeights;
  }

  /**
   * Creates a new configuration ID
   */
  static generateId(userId?: string): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    const userPrefix = userId ? userId.substring(0, 8) : 'anon';
    return `config-${userPrefix}-${timestamp}-${random}`;
  }

  /**
   * Creates default scoring configuration
   */
  static createDefault(userId?: string, name?: string): ScoringConfiguration {
    return {
      id: this.generateId(userId),
      userId: userId || '',
      name: name || 'Default Configuration',
      weights: {
        cost: 40,
        performance: 30,
        reliability: 20,
        features: 10
      },
      serviceTypes: ['compute', 'storage', 'database'],
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  /**
   * Validates configuration for database insertion
   */
  static validateForInsert(config: ScoringConfiguration): { isValid: boolean; errors: string[] } {
    const validation = this.validate(config);
    
    // Additional checks for database insertion
    if (validation.isValid) {
      // Ensure timestamps are present
      if (!config.createdAt) {
        config.createdAt = new Date();
      }
      if (!config.updatedAt) {
        config.updatedAt = new Date();
      }
    }

    return validation;
  }

  /**
   * Validates configuration for database update
   */
  static validateForUpdate(config: Partial<ScoringConfiguration>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // ID is required for updates
    if (!config.id) {
      errors.push('Configuration ID is required for updates');
    }

    // Validate provided fields
    if (config.name !== undefined) {
      if (!config.name || config.name.trim().length === 0) {
        errors.push('Configuration name cannot be empty');
      }
      if (config.name.length > 255) {
        errors.push('Configuration name must be 255 characters or less');
      }
    }

    if (config.weights !== undefined) {
      const weightValidation = validateWeights(config.weights);
      if (!weightValidation.isValid) {
        errors.push(...weightValidation.errors);
      }
    }

    if (config.serviceTypes !== undefined) {
      if (!Array.isArray(config.serviceTypes)) {
        errors.push('Service types must be an array');
      } else {
        const validTypes = ['compute', 'storage', 'database'];
        const invalidTypes = config.serviceTypes.filter(type => !validTypes.includes(type));
        if (invalidTypes.length > 0) {
          errors.push(`Invalid service types: ${invalidTypes.join(', ')}`);
        }
        if (config.serviceTypes.length === 0) {
          errors.push('At least one service type is required');
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Sanitizes configuration data for safe database storage
   */
  static sanitize(config: ScoringConfiguration): ScoringConfiguration {
    return {
      ...config,
      name: config.name.trim(),
      serviceTypes: [...new Set(config.serviceTypes)], // Remove duplicates
      updatedAt: new Date()
    };
  }

  /**
   * Checks if two configurations are equivalent
   */
  static areEquivalent(config1: ScoringConfiguration, config2: ScoringConfiguration): boolean {
    // Compare weights
    const weights1 = config1.weights;
    const weights2 = config2.weights;
    if (weights1.cost !== weights2.cost || 
        weights1.performance !== weights2.performance ||
        weights1.reliability !== weights2.reliability ||
        weights1.features !== weights2.features) {
      return false;
    }

    // Compare service types (order doesn't matter)
    const types1 = [...config1.serviceTypes].sort();
    const types2 = [...config2.serviceTypes].sort();
    if (types1.length !== types2.length) {
      return false;
    }
    for (let i = 0; i < types1.length; i++) {
      if (types1[i] !== types2[i]) {
        return false;
      }
    }

    return true;
  }

  /**
   * Creates a copy of configuration with new ID
   */
  static clone(config: ScoringConfiguration, newName?: string, userId?: string): ScoringConfiguration {
    return {
      ...config,
      id: this.generateId(userId || config.userId),
      name: newName || `${config.name} (Copy)`,
      userId: userId || config.userId,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }
}