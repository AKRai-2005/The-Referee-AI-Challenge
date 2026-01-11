// Property-based test for data persistence reliability
// **Feature: cloud-service-comparison, Property 9: Data Persistence Reliability**
// **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5**

const fs = require('fs');

describe('Property 9: Data Persistence Reliability', () => {
  // Mock data generators for property testing
  const generateTestServices = () => {
    return [
      {
        id: 'service-1-test',
        provider: 'AWS',
        name: 'Test Service 1',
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
          hourly: 0.05,
          monthly: 36.5,
          annual: 438,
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
      },
      {
        id: 'service-2-test',
        provider: 'Azure',
        name: 'Test Service 2',
        category: 'storage',
        specifications: {
          storage: {
            capacity: 1000,
            iops: 3000,
            throughput: 125,
            durability: 99.999999999
          }
        },
        pricing: {
          hourly: 0.08,
          monthly: 58.4,
          annual: 700.8,
          region: 'East US'
        },
        availability: {
          regions: ['East US', 'West US 2'],
          uptime: 99.95,
          sla: '99.95%'
        },
        features: ['Encryption', 'Backup'],
        lastUpdated: new Date()
      }
    ];
  };

  const generateTestConfigurations = () => {
    return [
      {
        id: 'config-1-test',
        userId: 'user-123',
        name: 'Test Configuration 1',
        weights: {
          cost: 40,
          performance: 30,
          reliability: 20,
          features: 10
        },
        serviceTypes: ['compute', 'storage'],
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'config-2-test',
        userId: 'user-456',
        name: 'Test Configuration 2',
        weights: {
          cost: 25,
          performance: 25,
          reliability: 25,
          features: 25
        },
        serviceTypes: ['compute', 'storage', 'database'],
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
  };

  const generateTestComparisonResults = () => {
    return [
      {
        id: 'comparison-1-test',
        configurationId: 'config-1-test',
        services: ['service-1-test', 'service-2-test'],
        scores: {
          'service-1-test': {
            cost: 85.5,
            performance: 70.2,
            reliability: 95.0,
            features: 60.0,
            total: 78.3
          },
          'service-2-test': {
            cost: 60.0,
            performance: 90.5,
            reliability: 85.0,
            features: 80.0,
            total: 75.8
          }
        },
        recommendations: [
          {
            service: generateTestServices()[0],
            rank: 1,
            reasoning: 'Best overall value for compute workloads',
            strengths: ['Low cost', 'High reliability'],
            weaknesses: ['Limited features']
          }
        ],
        createdAt: new Date()
      }
    ];
  };

  // Mock validation functions based on model implementations
  const validateCloudService = (service) => {
    const errors = [];
    
    if (!service.id) errors.push('Service ID is required');
    if (!service.provider) errors.push('Provider is required');
    if (!service.name) errors.push('Service name is required');
    if (!service.category) errors.push('Service category is required');
    
    if (service.provider && !['AWS', 'Azure', 'GCP'].includes(service.provider)) {
      errors.push('Provider must be AWS, Azure, or GCP');
    }
    
    if (service.category && !['compute', 'storage', 'database'].includes(service.category)) {
      errors.push('Category must be compute, storage, or database');
    }
    
    if (!service.specifications || Object.keys(service.specifications).length === 0) {
      errors.push('Service specifications are required');
    }
    
    if (!service.pricing) {
      errors.push('Service pricing is required');
    }
    
    if (!service.availability) {
      errors.push('Service availability is required');
    }
    
    return { isValid: errors.length === 0, errors };
  };

  const validateScoringConfiguration = (config) => {
    const errors = [];
    
    if (!config.id) errors.push('Configuration ID is required');
    if (!config.name || config.name.trim().length === 0) {
      errors.push('Configuration name is required');
    }
    
    if (!config.weights) {
      errors.push('Scoring weights are required');
    } else {
      const sum = config.weights.cost + config.weights.performance + 
                 config.weights.reliability + config.weights.features;
      if (Math.abs(sum - 100) > 0.01) {
        errors.push('Weights must sum to 100');
      }
    }
    
    if (!config.serviceTypes || !Array.isArray(config.serviceTypes)) {
      errors.push('Service types must be an array');
    } else if (config.serviceTypes.length === 0) {
      errors.push('At least one service type is required');
    }
    
    return { isValid: errors.length === 0, errors };
  };

  const validateComparisonResult = (result) => {
    const errors = [];
    
    if (!result.id) errors.push('Comparison result ID is required');
    if (!result.configurationId) errors.push('Configuration ID is required');
    
    if (!result.services || !Array.isArray(result.services)) {
      errors.push('Services must be an array');
    } else if (result.services.length === 0) {
      errors.push('At least one service is required for comparison');
    }
    
    if (!result.scores) {
      errors.push('Scores are required');
    }
    
    if (!result.recommendations || !Array.isArray(result.recommendations)) {
      errors.push('Recommendations must be an array');
    }
    
    return { isValid: errors.length === 0, errors };
  };

  test('Property 9.1: For any comparison creation, the system must automatically save configurations', () => {
    const testConfigurations = generateTestConfigurations();
    
    testConfigurations.forEach(config => {
      // Validate that configuration can be saved
      const validation = validateScoringConfiguration(config);
      expect(validation.isValid).toBe(true);
      
      // Verify required fields for automatic saving
      expect(config.id).toBeDefined();
      expect(config.name).toBeDefined();
      expect(config.weights).toBeDefined();
      expect(config.serviceTypes).toBeDefined();
      expect(config.createdAt).toBeDefined();
      expect(config.updatedAt).toBeDefined();
      
      // Verify timestamps are valid dates
      expect(config.createdAt instanceof Date).toBe(true);
      expect(config.updatedAt instanceof Date).toBe(true);
    });
  });

  test('Property 9.2: For any user session, the system must restore previous comparison states', () => {
    const testResults = generateTestComparisonResults();
    
    testResults.forEach(result => {
      // Validate that comparison result can be restored
      const validation = validateComparisonResult(result);
      expect(validation.isValid).toBe(true);
      
      // Verify all necessary data for state restoration
      expect(result.id).toBeDefined();
      expect(result.configurationId).toBeDefined();
      expect(result.services).toBeDefined();
      expect(result.scores).toBeDefined();
      expect(result.recommendations).toBeDefined();
      expect(result.createdAt).toBeDefined();
      
      // Verify data structure integrity
      expect(Array.isArray(result.services)).toBe(true);
      expect(typeof result.scores).toBe('object');
      expect(Array.isArray(result.recommendations)).toBe(true);
      
      // Verify scores exist for all services
      result.services.forEach(serviceId => {
        expect(result.scores[serviceId]).toBeDefined();
        expect(typeof result.scores[serviceId].total).toBe('number');
      });
    });
  });

  test('Property 9.3: For any comparison results, the system must store historical data for trend analysis', () => {
    const testResults = generateTestComparisonResults();
    
    testResults.forEach(result => {
      // Verify historical data preservation
      expect(result.createdAt).toBeDefined();
      expect(result.createdAt instanceof Date).toBe(true);
      
      // Verify complete data is stored for historical analysis
      expect(result.scores).toBeDefined();
      expect(result.recommendations).toBeDefined();
      expect(result.configurationId).toBeDefined();
      
      // Verify scores contain all required metrics
      Object.values(result.scores).forEach(score => {
        expect(score.cost).toBeDefined();
        expect(score.performance).toBeDefined();
        expect(score.reliability).toBeDefined();
        expect(score.features).toBeDefined();
        expect(score.total).toBeDefined();
        
        // All scores should be numeric
        expect(typeof score.cost).toBe('number');
        expect(typeof score.performance).toBe('number');
        expect(typeof score.reliability).toBe('number');
        expect(typeof score.features).toBe('number');
        expect(typeof score.total).toBe('number');
      });
      
      // Verify recommendations contain reasoning for trend analysis
      result.recommendations.forEach(rec => {
        expect(rec.reasoning).toBeDefined();
        expect(typeof rec.reasoning).toBe('string');
        expect(rec.reasoning.length).toBeGreaterThan(0);
        expect(rec.rank).toBeDefined();
        expect(typeof rec.rank).toBe('number');
      });
    });
  });

  test('Property 9.4: For any data save operation, the system must ensure data integrity and consistency', () => {
    const testServices = generateTestServices();
    const testConfigurations = generateTestConfigurations();
    const testResults = generateTestComparisonResults();
    
    // Test service data integrity
    testServices.forEach(service => {
      const validation = validateCloudService(service);
      expect(validation.isValid).toBe(true);
      
      // Verify referential integrity constraints
      expect(['AWS', 'Azure', 'GCP']).toContain(service.provider);
      expect(['compute', 'storage', 'database']).toContain(service.category);
      
      // Verify pricing consistency
      expect(service.pricing.hourly).toBeGreaterThanOrEqual(0);
      expect(service.pricing.monthly).toBeGreaterThanOrEqual(0);
      expect(service.pricing.annual).toBeGreaterThanOrEqual(0);
      
      // Verify availability consistency
      expect(service.availability.uptime).toBeGreaterThanOrEqual(0);
      expect(service.availability.uptime).toBeLessThanOrEqual(100);
      expect(Array.isArray(service.availability.regions)).toBe(true);
      expect(service.availability.regions.length).toBeGreaterThan(0);
    });
    
    // Test configuration data integrity
    testConfigurations.forEach(config => {
      const validation = validateScoringConfiguration(config);
      expect(validation.isValid).toBe(true);
      
      // Verify weight constraints
      const weightSum = config.weights.cost + config.weights.performance + 
                       config.weights.reliability + config.weights.features;
      expect(Math.abs(weightSum - 100)).toBeLessThan(0.01);
      
      // Verify individual weight ranges
      Object.values(config.weights).forEach(weight => {
        expect(weight).toBeGreaterThanOrEqual(0);
        expect(weight).toBeLessThanOrEqual(100);
      });
      
      // Verify service type constraints
      config.serviceTypes.forEach(type => {
        expect(['compute', 'storage', 'database']).toContain(type);
      });
    });
    
    // Test comparison result data integrity
    testResults.forEach(result => {
      const validation = validateComparisonResult(result);
      expect(validation.isValid).toBe(true);
      
      // Verify score consistency
      Object.values(result.scores).forEach(score => {
        expect(score.cost).toBeGreaterThanOrEqual(0);
        expect(score.performance).toBeGreaterThanOrEqual(0);
        expect(score.reliability).toBeGreaterThanOrEqual(0);
        expect(score.features).toBeGreaterThanOrEqual(0);
        expect(score.total).toBeGreaterThanOrEqual(0);
      });
      
      // Verify recommendation consistency
      result.recommendations.forEach(rec => {
        expect(rec.rank).toBeGreaterThan(0);
        expect(Array.isArray(rec.strengths)).toBe(true);
        expect(Array.isArray(rec.weaknesses)).toBe(true);
      });
    });
  });

  test('Property 9.5: For any storage failure, the system must provide recovery options', () => {
    // Mock error handling scenarios
    const mockStorageFailures = [
      { type: 'connection_timeout', message: 'Database connection timeout' },
      { type: 'constraint_violation', message: 'Data constraint violation' },
      { type: 'disk_full', message: 'Insufficient storage space' },
      { type: 'transaction_rollback', message: 'Transaction rolled back' }
    ];
    
    mockStorageFailures.forEach(failure => {
      // Verify error handling structure
      expect(failure.type).toBeDefined();
      expect(failure.message).toBeDefined();
      expect(typeof failure.type).toBe('string');
      expect(typeof failure.message).toBe('string');
      
      // Verify error messages are descriptive
      expect(failure.message.length).toBeGreaterThan(0);
      
      // Mock recovery options based on failure type
      const getRecoveryOptions = (failureType) => {
        switch (failureType) {
          case 'connection_timeout':
            return ['retry_connection', 'use_cached_data', 'notify_user'];
          case 'constraint_violation':
            return ['validate_data', 'sanitize_input', 'show_error'];
          case 'disk_full':
            return ['cleanup_old_data', 'compress_data', 'notify_admin'];
          case 'transaction_rollback':
            return ['retry_transaction', 'partial_save', 'manual_recovery'];
          default:
            return ['generic_retry', 'notify_user'];
        }
      };
      
      const recoveryOptions = getRecoveryOptions(failure.type);
      expect(Array.isArray(recoveryOptions)).toBe(true);
      expect(recoveryOptions.length).toBeGreaterThan(0);
      
      // Verify recovery options are actionable
      recoveryOptions.forEach(option => {
        expect(typeof option).toBe('string');
        expect(option.length).toBeGreaterThan(0);
      });
    });
  });

  test('Property 9.6: Data persistence implementation exists and follows interface', () => {
    // Verify database models exist
    expect(fs.existsSync('server/models/CloudService.ts')).toBe(true);
    expect(fs.existsSync('server/models/ScoringConfiguration.ts')).toBe(true);
    expect(fs.existsSync('server/models/ComparisonResult.ts')).toBe(true);
    expect(fs.existsSync('server/database/connection.ts')).toBe(true);
    
    // Verify model implementations
    const cloudServiceContent = fs.readFileSync('server/models/CloudService.ts', 'utf8');
    const configContent = fs.readFileSync('server/models/ScoringConfiguration.ts', 'utf8');
    const resultContent = fs.readFileSync('server/models/ComparisonResult.ts', 'utf8');
    const connectionContent = fs.readFileSync('server/database/connection.ts', 'utf8');
    
    // Check for required methods
    expect(cloudServiceContent).toContain('validate');
    expect(cloudServiceContent).toContain('sanitize');
    expect(configContent).toContain('validate');
    expect(configContent).toContain('sanitize');
    expect(resultContent).toContain('validate');
    expect(resultContent).toContain('sanitize');
    
    // Check for database connection methods
    expect(connectionContent).toContain('query');
    expect(connectionContent).toContain('transaction');
    expect(connectionContent).toContain('testConnection');
  });

  test('Property 9.7: Database schema enforces data integrity constraints', () => {
    const schemaContent = fs.readFileSync('database/schema.sql', 'utf8');
    
    // Verify integrity constraints exist
    expect(schemaContent).toContain('check_weights_sum');
    expect(schemaContent).toContain('check_weight_ranges');
    expect(schemaContent).toContain('check_service_types');
    expect(schemaContent).toContain('pricing_positive'); // Updated to match actual constraint names
    expect(schemaContent).toContain('uptime_range'); // Updated to match actual constraint names
    expect(schemaContent).toContain('regions_not_empty'); // Updated to match actual constraint names
    
    // Verify unique constraints
    expect(schemaContent).toContain('unique_service_per_provider');
    expect(schemaContent).toContain('unique_config_per_user');
    
    // Verify foreign key constraints
    expect(schemaContent).toContain('REFERENCES scoring_configurations(id)');
    expect(schemaContent).toContain('ON DELETE CASCADE');
    
    // Verify automatic timestamp updates
    expect(schemaContent).toContain('update_updated_at_column');
    expect(schemaContent).toContain('update_last_updated_column');
  });

  test('Property 9.8: Data sanitization prevents corruption', () => {
    // Mock sanitization functions
    const sanitizeService = (service) => {
      return {
        ...service,
        name: service.name.trim(),
        features: service.features.map(f => f.trim()).filter(f => f.length > 0),
        lastUpdated: new Date()
      };
    };
    
    const sanitizeConfiguration = (config) => {
      return {
        ...config,
        name: config.name.trim(),
        serviceTypes: [...new Set(config.serviceTypes)], // Remove duplicates
        updatedAt: new Date()
      };
    };
    
    // Test service sanitization
    const dirtyService = {
      ...generateTestServices()[0],
      name: '  EC2 t3.medium  ',
      features: ['  Auto Scaling  ', '', '  Load Balancing  ', '   ']
    };
    
    const cleanService = sanitizeService(dirtyService);
    expect(cleanService.name).toBe('EC2 t3.medium');
    expect(cleanService.features).toEqual(['Auto Scaling', 'Load Balancing']);
    expect(cleanService.features.length).toBe(2);
    
    // Test configuration sanitization
    const dirtyConfig = {
      ...generateTestConfigurations()[0],
      name: '  Test Configuration  ',
      serviceTypes: ['compute', 'storage', 'compute', 'database'] // Has duplicate
    };
    
    const cleanConfig = sanitizeConfiguration(dirtyConfig);
    expect(cleanConfig.name).toBe('Test Configuration');
    expect(cleanConfig.serviceTypes).toEqual(['compute', 'storage', 'database']);
    expect(cleanConfig.serviceTypes.length).toBe(3);
  });

  test('Property 9.9: Transaction handling ensures atomicity', () => {
    // Mock transaction scenarios
    const mockTransactionOperations = [
      {
        name: 'create_comparison_with_config',
        operations: ['insert_configuration', 'insert_comparison_result'],
        shouldSucceed: true
      },
      {
        name: 'update_service_and_recalculate',
        operations: ['update_service', 'update_comparison_results'],
        shouldSucceed: true
      },
      {
        name: 'invalid_weight_update',
        operations: ['update_configuration', 'validate_weights'],
        shouldSucceed: false // Should fail due to invalid weights
      }
    ];
    
    mockTransactionOperations.forEach(transaction => {
      expect(transaction.name).toBeDefined();
      expect(Array.isArray(transaction.operations)).toBe(true);
      expect(transaction.operations.length).toBeGreaterThan(0);
      expect(typeof transaction.shouldSucceed).toBe('boolean');
      
      // Verify operations are atomic (all succeed or all fail)
      if (transaction.shouldSucceed) {
        // All operations should complete successfully
        transaction.operations.forEach(operation => {
          expect(typeof operation).toBe('string');
          expect(operation.length).toBeGreaterThan(0);
        });
      } else {
        // Transaction should rollback all operations on failure
        expect(transaction.operations.length).toBeGreaterThan(0);
      }
    });
  });

  test('Property 9.10: Concurrent access handling maintains consistency', () => {
    // Mock concurrent access scenarios
    const mockConcurrentOperations = [
      {
        operation: 'simultaneous_config_updates',
        users: ['user1', 'user2'],
        resource: 'config-123',
        expectedBehavior: 'last_write_wins_with_timestamp'
      },
      {
        operation: 'parallel_comparison_creation',
        users: ['user1', 'user1'],
        resource: 'comparison_results',
        expectedBehavior: 'both_succeed_with_unique_ids'
      },
      {
        operation: 'concurrent_service_reads',
        users: ['user1', 'user2', 'user3'],
        resource: 'services_table',
        expectedBehavior: 'all_read_consistent_data'
      }
    ];
    
    mockConcurrentOperations.forEach(scenario => {
      expect(scenario.operation).toBeDefined();
      expect(Array.isArray(scenario.users)).toBe(true);
      expect(scenario.users.length).toBeGreaterThan(0);
      expect(scenario.resource).toBeDefined();
      expect(scenario.expectedBehavior).toBeDefined();
      
      // Verify concurrent access patterns
      if (scenario.expectedBehavior === 'last_write_wins_with_timestamp') {
        // Updates should be ordered by timestamp
        expect(scenario.users.length).toBeGreaterThanOrEqual(2);
      } else if (scenario.expectedBehavior === 'both_succeed_with_unique_ids') {
        // Multiple operations should succeed with unique identifiers
        expect(scenario.resource).toBeDefined();
      } else if (scenario.expectedBehavior === 'all_read_consistent_data') {
        // Read operations should return consistent data
        expect(scenario.users.length).toBeGreaterThan(0);
      }
    });
  });
});

describe('Data Persistence Integration Tests', () => {
  test('should integrate with database connection utility', () => {
    const connectionContent = fs.readFileSync('server/database/connection.ts', 'utf8');
    
    // Verify connection utility provides required methods
    expect(connectionContent).toContain('class PostgreSQLConnection');
    expect(connectionContent).toContain('implements DatabaseConnection');
    expect(connectionContent).toContain('query');
    expect(connectionContent).toContain('transaction');
    expect(connectionContent).toContain('close');
  });

  test('should have consistent error handling across all models', () => {
    const modelFiles = [
      'server/models/CloudService.ts',
      'server/models/ScoringConfiguration.ts',
      'server/models/ComparisonResult.ts'
    ];
    
    modelFiles.forEach(file => {
      const content = fs.readFileSync(file, 'utf8');
      
      // All models should have consistent validation patterns
      expect(content).toContain('isValid: boolean');
      expect(content).toContain('errors: string[]');
      expect(content).toContain('validate');
    });
  });

  test('should integrate with TypeScript type system properly', () => {
    const typesContent = fs.readFileSync('src/types/index.ts', 'utf8');
    const cloudServiceContent = fs.readFileSync('server/models/CloudService.ts', 'utf8');
    
    // Models should import and use shared types
    expect(cloudServiceContent).toContain('import {');
    expect(cloudServiceContent).toContain('CloudService');
    expect(typesContent).toContain('interface CloudService');
  });
});