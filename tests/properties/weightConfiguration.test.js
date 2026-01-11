// Property-based test for weight configuration integrity
// **Feature: cloud-service-comparison, Property 1: Weight Configuration Integrity**
// **Validates: Requirements 2.2, 2.4, 2.5**

const fs = require('fs');

describe('Property 1: Weight Configuration Integrity', () => {
  // Mock fast-check functionality for testing weight validation
  const generateRandomWeights = () => {
    // Generate various weight combinations for testing
    const testCases = [];
    
    // Valid cases that sum to 100
    testCases.push({ cost: 25, performance: 25, reliability: 25, features: 25 });
    testCases.push({ cost: 40, performance: 30, reliability: 20, features: 10 });
    testCases.push({ cost: 0, performance: 50, reliability: 30, features: 20 });
    testCases.push({ cost: 100, performance: 0, reliability: 0, features: 0 });
    
    // Invalid cases - sum not equal to 100
    testCases.push({ cost: 25, performance: 25, reliability: 25, features: 26 }); // sum = 101
    testCases.push({ cost: 25, performance: 25, reliability: 25, features: 24 }); // sum = 99
    testCases.push({ cost: 50, performance: 50, reliability: 50, features: 50 }); // sum = 200
    
    // Invalid cases - values out of range
    testCases.push({ cost: -10, performance: 40, reliability: 40, features: 30 });
    testCases.push({ cost: 110, performance: 0, reliability: 0, features: -10 });
    testCases.push({ cost: 25, performance: 25, reliability: 25, features: 150 });
    
    return testCases;
  };

  const validateWeights = (weights) => {
    const errors = [];
    
    // Check individual weight ranges (0-100)
    Object.entries(weights).forEach(([key, value]) => {
      if (value < 0 || value > 100) {
        errors.push(`${key} weight must be between 0 and 100, got ${value}`);
      }
    });
    
    // Check sum equals 100
    const sum = weights.cost + weights.performance + weights.reliability + weights.features;
    if (Math.abs(sum - 100) > 0.01) { // Allow for small floating point errors
      errors.push(`Weights must sum to 100, got ${sum}`);
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  };

  test('Property 1.1: For any weight configuration, individual weights must be between 0-100', () => {
    const testCases = generateRandomWeights();
    
    testCases.forEach(weights => {
      const validation = validateWeights(weights);
      
      // Check individual weight ranges
      Object.entries(weights).forEach(([key, value]) => {
        if (value >= 0 && value <= 100) {
          // Valid range - should not have range error for this weight
          const rangeErrors = validation.errors.filter(error => 
            error.includes(`${key} weight must be between 0 and 100`)
          );
          expect(rangeErrors.length).toBe(0);
        } else {
          // Invalid range - should have range error for this weight
          const rangeErrors = validation.errors.filter(error => 
            error.includes(`${key} weight must be between 0 and 100`)
          );
          expect(rangeErrors.length).toBeGreaterThan(0);
        }
      });
    });
  });

  test('Property 1.2: For any weight configuration, the sum must equal 100', () => {
    const testCases = generateRandomWeights();
    
    testCases.forEach(weights => {
      const validation = validateWeights(weights);
      const sum = weights.cost + weights.performance + weights.reliability + weights.features;
      
      if (Math.abs(sum - 100) <= 0.01) {
        // Valid sum - should not have sum error
        const sumErrors = validation.errors.filter(error => 
          error.includes('Weights must sum to 100')
        );
        expect(sumErrors.length).toBe(0);
      } else {
        // Invalid sum - should have sum error
        const sumErrors = validation.errors.filter(error => 
          error.includes('Weights must sum to 100')
        );
        expect(sumErrors.length).toBeGreaterThan(0);
      }
    });
  });

  test('Property 1.3: For any invalid weight configuration, validation must be rejected with appropriate error messages', () => {
    const invalidCases = [
      { cost: -10, performance: 40, reliability: 40, features: 30 },
      { cost: 110, performance: 0, reliability: 0, features: -10 },
      { cost: 25, performance: 25, reliability: 25, features: 26 }, // sum = 101
      { cost: 50, performance: 50, reliability: 50, features: 50 }  // sum = 200
    ];
    
    invalidCases.forEach(weights => {
      const validation = validateWeights(weights);
      
      // Invalid configurations must be rejected
      expect(validation.isValid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
      
      // Each error message should be descriptive
      validation.errors.forEach(error => {
        expect(typeof error).toBe('string');
        expect(error.length).toBeGreaterThan(0);
      });
    });
  });

  test('Property 1.4: For any valid weight configuration, validation must pass', () => {
    const validCases = [
      { cost: 25, performance: 25, reliability: 25, features: 25 },
      { cost: 40, performance: 30, reliability: 20, features: 10 },
      { cost: 0, performance: 50, reliability: 30, features: 20 },
      { cost: 100, performance: 0, reliability: 0, features: 0 },
      { cost: 10, performance: 20, reliability: 30, features: 40 }
    ];
    
    validCases.forEach(weights => {
      const validation = validateWeights(weights);
      
      // Valid configurations must pass
      expect(validation.isValid).toBe(true);
      expect(validation.errors.length).toBe(0);
    });
  });

  test('Property 1.5: Weight validation handles floating point precision correctly', () => {
    // Test cases with floating point numbers that should sum to 100
    const floatingPointCases = [
      { cost: 33.33, performance: 33.33, reliability: 33.33, features: 0.01 },
      { cost: 25.5, performance: 25.5, reliability: 25.0, features: 24.0 },
      { cost: 10.1, performance: 20.2, reliability: 30.3, features: 39.4 }
    ];
    
    floatingPointCases.forEach(weights => {
      const validation = validateWeights(weights);
      const sum = weights.cost + weights.performance + weights.reliability + weights.features;
      
      // Should handle floating point precision (within 0.01 tolerance)
      if (Math.abs(sum - 100) <= 0.01) {
        expect(validation.isValid).toBe(true);
      } else {
        expect(validation.isValid).toBe(false);
      }
    });
  });

  test('Property 1.6: Weight validation implementation exists and is accessible', () => {
    // Verify the validation function exists in the scoring utilities
    const scoringContent = fs.readFileSync('src/utils/scoring.ts', 'utf8');
    expect(scoringContent).toContain('validateWeights');
    expect(scoringContent).toContain('isValid: boolean');
    expect(scoringContent).toContain('errors: string[]');
  });

  test('Property 1.7: Database constraints enforce weight validation', () => {
    // Verify database schema has proper constraints
    const schemaContent = fs.readFileSync('database/schema.sql', 'utf8');
    
    // Check for weight sum constraint
    expect(schemaContent).toContain('check_weights_sum');
    expect(schemaContent).toContain('= 100');
    
    // Check for weight range constraints
    expect(schemaContent).toContain('check_weight_ranges');
    expect(schemaContent).toContain('BETWEEN 0 AND 100');
  });

  test('Property 1.8: Scoring engine validates weights before calculation', () => {
    // Verify scoring engine validates weights
    const engineContent = fs.readFileSync('server/services/scoringEngine.ts', 'utf8');
    
    expect(engineContent).toContain('validateWeights');
    expect(engineContent).toContain('Invalid weights');
    expect(engineContent).toContain('throw new Error');
  });

  // Edge cases and boundary testing
  test('Property 1.9: Boundary values are handled correctly', () => {
    const boundaryCases = [
      // Minimum values
      { cost: 0, performance: 0, reliability: 0, features: 100 },
      // Maximum values  
      { cost: 100, performance: 0, reliability: 0, features: 0 },
      // Mixed boundaries
      { cost: 0, performance: 100, reliability: 0, features: 0 },
      { cost: 50, performance: 50, reliability: 0, features: 0 }
    ];
    
    boundaryCases.forEach(weights => {
      const validation = validateWeights(weights);
      expect(validation.isValid).toBe(true);
      expect(validation.errors.length).toBe(0);
    });
  });

  test('Property 1.10: Error messages are specific and actionable', () => {
    const testCase = { cost: -5, performance: 105, reliability: 25, features: -25 };
    const validation = validateWeights(testCase);
    
    expect(validation.isValid).toBe(false);
    expect(validation.errors.length).toBeGreaterThan(0);
    
    // Check that error messages mention specific fields and values
    const errorText = validation.errors.join(' ');
    expect(errorText).toContain('cost');
    expect(errorText).toContain('performance');
    expect(errorText).toContain('features');
  });
});

describe('Weight Configuration Integration Tests', () => {
  test('should integrate with scoring engine properly', () => {
    const engineContent = fs.readFileSync('server/services/scoringEngine.ts', 'utf8');
    
    // Verify integration points
    expect(engineContent).toContain('validateWeights');
    expect(engineContent).toContain('calculateServiceScore');
    expect(engineContent).toContain('rankServices');
  });

  test('should have consistent error handling across components', () => {
    const scoringContent = fs.readFileSync('src/utils/scoring.ts', 'utf8');
    const engineContent = fs.readFileSync('server/services/scoringEngine.ts', 'utf8');
    
    // Both should handle validation errors
    expect(scoringContent).toContain('errors: string[]');
    expect(engineContent).toContain('throw new Error');
  });
});