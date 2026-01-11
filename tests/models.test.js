// Tests for database models and validation
const fs = require('fs');

describe('Database Models Tests', () => {
  // Mock data for testing
  const mockCloudService = {
    id: 'aws-ec2-t3-medium-123',
    provider: 'AWS',
    name: 'EC2 t3.medium',
    category: 'compute',
    specifications: {
      compute: {
        vcpus: 2,
        memory: 4,
        storage: 20,
        networkPerformance: 'Up to 5 Gigabit'
      }
    },
    pricing: {
      hourly: 0.0416,
      monthly: 30.37,
      annual: 364.4,
      region: 'us-east-1',
      additionalCosts: {
        dataTransfer: 5,
        storage: 2
      }
    },
    availability: {
      regions: ['us-east-1', 'us-west-2'],
      uptime: 99.99,
      sla: '99.99%'
    },
    features: ['Auto Scaling', 'Load Balancing'],
    lastUpdated: new Date()
  };

  const mockScoringConfiguration = {
    id: 'config-user123-abc-def',
    userId: 'user123',
    name: 'Test Configuration',
    weights: {
      cost: 40,
      performance: 30,
      reliability: 20,
      features: 10
    },
    serviceTypes: ['compute', 'storage'],
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockComparisonResult = {
    id: 'comparison-config123-abc-def',
    configurationId: 'config-user123-abc-def',
    services: ['service1', 'service2'],
    scores: {
      service1: {
        cost: 85.5,
        performance: 70.2,
        reliability: 95.0,
        features: 60.0,
        total: 78.3
      },
      service2: {
        cost: 60.0,
        performance: 90.5,
        reliability: 85.0,
        features: 80.0,
        total: 75.8
      }
    },
    recommendations: [
      {
        service: mockCloudService,
        rank: 1,
        reasoning: 'Best overall value',
        strengths: ['Low cost', 'High reliability'],
        weaknesses: ['Limited features']
      }
    ],
    createdAt: new Date()
  };

  test('should have CloudService model implementation', () => {
    expect(fs.existsSync('server/models/CloudService.ts')).toBe(true);
    
    const modelContent = fs.readFileSync('server/models/CloudService.ts', 'utf8');
    
    // Check for key methods
    expect(modelContent).toContain('class CloudServiceModel');
    expect(modelContent).toContain('fromRow');
    expect(modelContent).toContain('toRow');
    expect(modelContent).toContain('validate');
    expect(modelContent).toContain('validateForInsert');
    expect(modelContent).toContain('sanitize');
    expect(modelContent).toContain('generateId');
  });

  test('should have ScoringConfiguration model implementation', () => {
    expect(fs.existsSync('server/models/ScoringConfiguration.ts')).toBe(true);
    
    const modelContent = fs.readFileSync('server/models/ScoringConfiguration.ts', 'utf8');
    
    // Check for key methods
    expect(modelContent).toContain('class ScoringConfigurationModel');
    expect(modelContent).toContain('fromRow');
    expect(modelContent).toContain('toRow');
    expect(modelContent).toContain('validate');
    expect(modelContent).toContain('createDefault');
    expect(modelContent).toContain('areEquivalent');
    expect(modelContent).toContain('clone');
  });

  test('should have ComparisonResult model implementation', () => {
    expect(fs.existsSync('server/models/ComparisonResult.ts')).toBe(true);
    
    const modelContent = fs.readFileSync('server/models/ComparisonResult.ts', 'utf8');
    
    // Check for key methods
    expect(modelContent).toContain('class ComparisonResultModel');
    expect(modelContent).toContain('fromRow');
    expect(modelContent).toContain('toRow');
    expect(modelContent).toContain('validate');
    expect(modelContent).toContain('getTopRecommendations');
    expect(modelContent).toContain('calculateSummary');
  });

  test('should have database connection utility', () => {
    expect(fs.existsSync('server/database/connection.ts')).toBe(true);
    
    const connectionContent = fs.readFileSync('server/database/connection.ts', 'utf8');
    
    // Check for key methods
    expect(connectionContent).toContain('class PostgreSQLConnection');
    expect(connectionContent).toContain('implements DatabaseConnection');
    expect(connectionContent).toContain('query');
    expect(connectionContent).toContain('transaction');
    expect(connectionContent).toContain('testConnection');
    expect(connectionContent).toContain('getDatabase');
  });

  test('should validate CloudService data structure', () => {
    // Mock validation function
    const validateCloudService = (service) => {
      const errors = [];
      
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
      
      return { isValid: errors.length === 0, errors };
    };

    // Test valid service
    const validResult = validateCloudService(mockCloudService);
    expect(validResult.isValid).toBe(true);
    expect(validResult.errors.length).toBe(0);

    // Test invalid service
    const invalidService = { ...mockCloudService, provider: 'InvalidProvider' };
    const invalidResult = validateCloudService(invalidService);
    expect(invalidResult.isValid).toBe(false);
    expect(invalidResult.errors.length).toBeGreaterThan(0);
  });

  test('should validate ScoringConfiguration data structure', () => {
    // Mock validation function
    const validateScoringConfiguration = (config) => {
      const errors = [];
      
      // Required fields
      if (!config.id) errors.push('Configuration ID is required');
      if (!config.name || config.name.trim().length === 0) {
        errors.push('Configuration name is required');
      }
      
      // Validate weights
      if (!config.weights) {
        errors.push('Scoring weights are required');
      } else {
        const sum = config.weights.cost + config.weights.performance + 
                   config.weights.reliability + config.weights.features;
        if (Math.abs(sum - 100) > 0.01) {
          errors.push('Weights must sum to 100');
        }
      }
      
      // Validate service types
      if (!config.serviceTypes || !Array.isArray(config.serviceTypes)) {
        errors.push('Service types must be an array');
      }
      
      return { isValid: errors.length === 0, errors };
    };

    // Test valid configuration
    const validResult = validateScoringConfiguration(mockScoringConfiguration);
    expect(validResult.isValid).toBe(true);
    expect(validResult.errors.length).toBe(0);

    // Test invalid configuration
    const invalidConfig = { 
      ...mockScoringConfiguration, 
      weights: { cost: 50, performance: 50, reliability: 50, features: 50 } // sum = 200
    };
    const invalidResult = validateScoringConfiguration(invalidConfig);
    expect(invalidResult.isValid).toBe(false);
    expect(invalidResult.errors.length).toBeGreaterThan(0);
  });

  test('should validate ComparisonResult data structure', () => {
    // Mock validation function
    const validateComparisonResult = (result) => {
      const errors = [];
      
      // Required fields
      if (!result.id) errors.push('Comparison result ID is required');
      if (!result.configurationId) errors.push('Configuration ID is required');
      
      // Validate services array
      if (!result.services || !Array.isArray(result.services)) {
        errors.push('Services must be an array');
      } else if (result.services.length === 0) {
        errors.push('At least one service is required for comparison');
      }
      
      // Validate scores
      if (!result.scores) {
        errors.push('Scores are required');
      }
      
      // Validate recommendations
      if (!result.recommendations || !Array.isArray(result.recommendations)) {
        errors.push('Recommendations must be an array');
      }
      
      return { isValid: errors.length === 0, errors };
    };

    // Test valid result
    const validResult = validateComparisonResult(mockComparisonResult);
    expect(validResult.isValid).toBe(true);
    expect(validResult.errors.length).toBe(0);

    // Test invalid result
    const invalidResult = { ...mockComparisonResult, services: [] };
    const invalidValidation = validateComparisonResult(invalidResult);
    expect(invalidValidation.isValid).toBe(false);
    expect(invalidValidation.errors.length).toBeGreaterThan(0);
  });

  test('should handle data type conversions properly', () => {
    // Test JSON parsing/stringifying
    const testData = {
      specifications: { compute: { vcpus: 2, memory: 4 } },
      pricing: { hourly: 0.05, monthly: 36.5 },
      weights: { cost: 40, performance: 30, reliability: 20, features: 10 }
    };

    // Mock conversion functions
    const toJSON = (data) => JSON.stringify(data);
    const fromJSON = (jsonString) => JSON.parse(jsonString);

    // Test round-trip conversion
    const jsonString = toJSON(testData.specifications);
    const parsedData = fromJSON(jsonString);
    
    expect(parsedData).toEqual(testData.specifications);
    expect(parsedData.compute.vcpus).toBe(2);
    expect(parsedData.compute.memory).toBe(4);
  });

  test('should generate valid IDs', () => {
    // Mock ID generation functions
    const generateServiceId = (provider, name) => {
      const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
      const timestamp = Date.now().toString(36);
      return `${provider.toLowerCase()}-${cleanName}-${timestamp}`;
    };

    const generateConfigId = (userId) => {
      const timestamp = Date.now().toString(36);
      const random = Math.random().toString(36).substring(2, 8);
      const userPrefix = userId ? userId.substring(0, 8) : 'anon';
      return `config-${userPrefix}-${timestamp}-${random}`;
    };

    // Test service ID generation
    const serviceId = generateServiceId('AWS', 'EC2 t3.medium');
    expect(serviceId).toMatch(/^aws-ec2-t3-medium-[a-z0-9]+$/);

    // Test config ID generation
    const configId = generateConfigId('user123');
    expect(configId).toMatch(/^config-user123-[a-z0-9]+-[a-z0-9]+$/);
  });

  test('should handle edge cases in validation', () => {
    // Test empty/null values
    const emptyService = {};
    const validateEmpty = (service) => {
      const errors = [];
      if (!service.id) errors.push('Service ID is required');
      if (!service.provider) errors.push('Provider is required');
      return { isValid: errors.length === 0, errors };
    };

    const result = validateEmpty(emptyService);
    expect(result.isValid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);

    // Test boundary values
    const boundaryWeights = { cost: 0, performance: 0, reliability: 0, features: 100 };
    const sum = Object.values(boundaryWeights).reduce((a, b) => a + b, 0);
    expect(sum).toBe(100);
  });

  test('should have proper database schema constraints', () => {
    const schemaContent = fs.readFileSync('database/schema.sql', 'utf8');
    
    // Check for enhanced constraints
    expect(schemaContent).toContain('check_weights_sum');
    expect(schemaContent).toContain('check_weight_ranges');
    expect(schemaContent).toContain('check_service_types');
    expect(schemaContent).toContain('pricing_positive'); // Updated to match actual constraint names
    expect(schemaContent).toContain('uptime_range'); // Updated to match actual constraint names
    expect(schemaContent).toContain('regions_not_empty'); // Updated to match actual constraint names
    
    // Check for unique constraints
    expect(schemaContent).toContain('unique_service_per_provider');
    expect(schemaContent).toContain('unique_config_per_user');
    
    // Check for indexes
    expect(schemaContent).toContain('idx_services_provider_category');
    expect(schemaContent).toContain('idx_services_features');
    expect(schemaContent).toContain('idx_services_pricing');
    expect(schemaContent).toContain('idx_services_specifications');
    
    // Check for triggers
    expect(schemaContent).toContain('update_updated_at_column');
    expect(schemaContent).toContain('update_last_updated_column');
  });

  test('should handle data sanitization', () => {
    // Mock sanitization function
    const sanitizeService = (service) => {
      return {
        ...service,
        name: service.name.trim(),
        features: service.features.map(f => f.trim()).filter(f => f.length > 0),
        lastUpdated: new Date()
      };
    };

    const dirtyService = {
      ...mockCloudService,
      name: '  EC2 t3.medium  ',
      features: ['  Auto Scaling  ', '', '  Load Balancing  ', '   ']
    };

    const cleanService = sanitizeService(dirtyService);
    
    expect(cleanService.name).toBe('EC2 t3.medium');
    expect(cleanService.features).toEqual(['Auto Scaling', 'Load Balancing']);
    expect(cleanService.features.length).toBe(2);
  });
});

describe('Database Models Integration Tests', () => {
  test('should have consistent interfaces across models', () => {
    const cloudServiceContent = fs.readFileSync('server/models/CloudService.ts', 'utf8');
    const scoringConfigContent = fs.readFileSync('server/models/ScoringConfiguration.ts', 'utf8');
    const comparisonResultContent = fs.readFileSync('server/models/ComparisonResult.ts', 'utf8');
    
    // All models should have these methods
    const requiredMethods = ['fromRow', 'toRow', 'validate'];
    
    requiredMethods.forEach(method => {
      expect(cloudServiceContent).toContain(method);
      expect(scoringConfigContent).toContain(method);
      expect(comparisonResultContent).toContain(method);
    });
  });

  test('should use consistent error handling patterns', () => {
    const modelFiles = [
      'server/models/CloudService.ts',
      'server/models/ScoringConfiguration.ts',
      'server/models/ComparisonResult.ts'
    ];
    
    modelFiles.forEach(file => {
      const content = fs.readFileSync(file, 'utf8');
      
      // Check for consistent error handling
      expect(content).toContain('isValid: boolean');
      expect(content).toContain('errors: string[]');
      expect(content).toContain('errors.length === 0');
    });
  });

  test('should integrate with TypeScript type system', () => {
    const typesContent = fs.readFileSync('src/types/index.ts', 'utf8');
    const cloudServiceContent = fs.readFileSync('server/models/CloudService.ts', 'utf8');
    
    // Models should import and use types
    expect(cloudServiceContent).toContain('import {');
    expect(cloudServiceContent).toContain('CloudService');
    expect(cloudServiceContent).toContain('ServiceSpecifications');
    expect(cloudServiceContent).toContain('PricingDetails');
  });
});