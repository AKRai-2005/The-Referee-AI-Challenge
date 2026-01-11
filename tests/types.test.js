// Basic validation test for TypeScript interfaces (using JavaScript for now)
const fs = require('fs');

describe('TypeScript Interfaces Validation', () => {
  test('should have all required type definitions', () => {
    const typesContent = fs.readFileSync('src/types/index.ts', 'utf8');
    
    const requiredTypes = [
      'CloudProvider',
      'ServiceCategory', 
      'ScoringWeights',
      'ServiceScores',
      'CloudService',
      'ScoringConfiguration',
      'ComparisonResult',
      'ServiceData',
      'RankedService',
      'ErrorRecoveryStrategy',
      'TestDataGenerator'
    ];

    requiredTypes.forEach(type => {
      expect(typesContent).toMatch(new RegExp(`(interface|type)\\s+${type}`));
    });
  });

  test('should have proper ScoringWeights structure', () => {
    const typesContent = fs.readFileSync('src/types/index.ts', 'utf8');
    
    // Check that ScoringWeights has all required fields
    expect(typesContent).toContain('cost: number');
    expect(typesContent).toContain('performance: number');
    expect(typesContent).toContain('reliability: number');
    expect(typesContent).toContain('features: number');
  });

  test('should have proper CloudProvider type', () => {
    const typesContent = fs.readFileSync('src/types/index.ts', 'utf8');
    
    // Check that CloudProvider includes all three providers
    expect(typesContent).toContain("'AWS'");
    expect(typesContent).toContain("'Azure'");
    expect(typesContent).toContain("'GCP'");
  });

  test('should have proper ServiceCategory type', () => {
    const typesContent = fs.readFileSync('src/types/index.ts', 'utf8');
    
    // Check that ServiceCategory includes all service types
    expect(typesContent).toContain("'compute'");
    expect(typesContent).toContain("'storage'");
    expect(typesContent).toContain("'database'");
  });
});

describe('Database Schema Validation', () => {
  test('should have all required tables', () => {
    const schemaContent = fs.readFileSync('database/schema.sql', 'utf8');
    
    const requiredTables = ['services', 'scoring_configurations', 'comparison_results'];
    requiredTables.forEach(table => {
      expect(schemaContent).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    });
  });

  test('should have proper constraints', () => {
    const schemaContent = fs.readFileSync('database/schema.sql', 'utf8');
    
    // Check for weight validation constraints
    expect(schemaContent).toContain('check_weights_sum');
    expect(schemaContent).toContain('check_weight_ranges');
  });

  test('should have proper indexes', () => {
    const schemaContent = fs.readFileSync('database/schema.sql', 'utf8');
    
    // Check for performance indexes
    expect(schemaContent).toContain('idx_services_provider');
    expect(schemaContent).toContain('idx_services_category');
  });
});

describe('Project Structure Validation', () => {
  test('should have all required configuration files', () => {
    const requiredFiles = [
      'package.json',
      'tsconfig.json',
      'jest.config.js',
      '.eslintrc.js',
      '.gitignore'
    ];

    requiredFiles.forEach(file => {
      expect(fs.existsSync(file)).toBe(true);
    });
  });

  test('should have proper package.json configuration', () => {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    
    // Check required scripts
    expect(packageJson.scripts).toHaveProperty('dev');
    expect(packageJson.scripts).toHaveProperty('build');
    expect(packageJson.scripts).toHaveProperty('test');
    expect(packageJson.scripts).toHaveProperty('db:migrate');
    expect(packageJson.scripts).toHaveProperty('db:seed');
    
    // Check required dependencies
    expect(packageJson.dependencies).toHaveProperty('express');
    expect(packageJson.dependencies).toHaveProperty('pg');
    expect(packageJson.dependencies).toHaveProperty('fast-check');
    
    // Check required dev dependencies
    expect(packageJson.devDependencies).toHaveProperty('typescript');
    expect(packageJson.devDependencies).toHaveProperty('jest');
    expect(packageJson.devDependencies).toHaveProperty('ts-jest');
  });
});