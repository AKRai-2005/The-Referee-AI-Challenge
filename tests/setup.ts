// Test setup for The Refree
import dotenv from 'dotenv';
import '@testing-library/jest-dom';

// Polyfills for Node.js environment
if (typeof global.TextEncoder === 'undefined') {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
}

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Global test configuration
beforeAll(() => {
  // Set test environment
  process.env.NODE_ENV = 'test';
  
  // Mock console methods in tests to reduce noise
  if (process.env.SILENT_TESTS === 'true') {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  }
});

afterAll(() => {
  // Restore console methods
  if (process.env.SILENT_TESTS === 'true') {
    (console.log as jest.Mock).mockRestore();
    (console.warn as jest.Mock).mockRestore();
    (console.error as jest.Mock).mockRestore();
  }
});

// Global test utilities
export const testUtils = {
  // Helper to create test data
  createMockService: (overrides = {}) => ({
    id: 'test-service-1',
    provider: 'AWS' as const,
    name: 'Test Service',
    category: 'compute' as const,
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
      region: 'us-east-1'
    },
    availability: {
      regions: ['us-east-1'],
      uptime: 99.99,
      sla: '99.99%'
    },
    features: ['Auto Scaling'],
    lastUpdated: new Date(),
    ...overrides
  }),

  createMockWeights: (overrides = {}) => ({
    cost: 25,
    performance: 25,
    reliability: 25,
    features: 25,
    ...overrides
  }),

  // Helper to wait for async operations
  wait: (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
};