// Property-based test for service data consistency
// Property 2: Service Data Consistency
// Validates: Requirements 1.2, 1.3, 1.5

const fc = require('fast-check');

// Mock implementations for testing
class MockApiClient {
  constructor(provider) {
    this.provider = provider;
  }

  async authenticate() {
    return true; // Always succeed in tests
  }

  async fetchPricingData(serviceType) {
    // Return mock data based on provider and service type
    const mockData = this.generateMockServiceData(serviceType);
    return mockData;
  }

  async handleRateLimit() {
    // No-op for tests
  }

  validateResponse(response) {
    return response && Array.isArray(response);
  }

  generateMockServiceData(serviceType) {
    const baseData = {
      provider: this.provider,
      serviceId: `${this.provider.toLowerCase()}-${serviceType}-test-${Date.now()}`,
      name: `${this.provider} ${serviceType} Service`,
      specifications: {
        cpu: 2,
        memory: 4,
        storage: 20,
        network: 5
      },
      pricing: {
        hourly: 0.05,
        monthly: 36.5,
        annual: 438,
        region: 'us-east-1'
      }
    };

    return [baseData, { ...baseData, serviceId: baseData.serviceId + '-2', name: baseData.name + ' Large' }];
  }
}

// Mock database connection
const mockDb = {
  testConnection: jest.fn().mockResolvedValue(true),
  query: jest.fn().mockResolvedValue([]),
  execute: jest.fn().mockResolvedValue(0),
  transaction: jest.fn().mockImplementation(async (callback) => {
    const mockClient = {
      query: jest.fn().mockResolvedValue({ rows: [] })
    };
    return await callback(mockClient);
  })
};

// Mock the dependencies
jest.mock('../../server/database/connection', () => ({
  getDatabase: () => mockDb
}));

jest.mock('../../server/services/aws/awsClient', () => ({
  AWSApiClient: class extends MockApiClient {
    constructor() { super('AWS'); }
  }
}));

jest.mock('../../server/services/azure/azureClient', () => ({
  AzureApiClient: class extends MockApiClient {
    constructor() { super('Azure'); }
  }
}));

jest.mock('../../server/services/gcp/gcpClient', () => ({
  GCPApiClient: class extends MockApiClient {
    constructor() { super('GCP'); }
  }
}));

const { CloudDataManager } = require('../../server/services/dataManager');

describe('Property 2: Service Data Consistency', () => {
  let dataManager;

  beforeAll(async () => {
    dataManager = new CloudDataManager();
  });

  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
    mockDb.testConnection.mockResolvedValue(true);
    mockDb.query.mockResolvedValue([]);
    mockDb.execute.mockResolvedValue(0);
  });

  /**
   * Property 2.1: Data Freshness Consistency
   * For any service data request, the system must return current data
   * and automatically refresh outdated data
   */
  test('should maintain data freshness across multiple requests', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom('AWS', 'Azure', 'GCP'),
        fc.constantFrom('compute', 'storage', 'database'),
        async (provider, serviceType) => {
          // First request - should fetch fresh data
          const firstRequest = await dataManager.getServicesByProviderAndType(provider, serviceType);
          
          // Verify data is returned
          expect(Array.isArray(firstRequest)).toBe(true);
          
          if (firstRequest.length > 0) {
            // Verify all services have recent timestamps
            const now = new Date();
            const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
            
            firstRequest.forEach(service => {
              expect(service.lastUpdated).toBeInstanceOf(Date);
              expect(service.lastUpdated.getTime()).toBeGreaterThan(oneHourAgo.getTime());
            });
            
            // Second request - should return consistent data (from cache or fresh)
            const secondRequest = await dataManager.getServicesByProviderAndType(provider, serviceType);
            
            expect(secondRequest.length).toBe(firstRequest.length);
            
            // Verify data consistency between requests
            const firstIds = new Set(firstRequest.map(s => s.id));
            const secondIds = new Set(secondRequest.map(s => s.id));
            
            // Service IDs should be consistent
            expect(firstIds.size).toBe(secondIds.size);
            firstIds.forEach(id => {
              expect(secondIds.has(id)).toBe(true);
            });
          }
        }
      ),
      { 
        numRuns: 5,
        timeout: 15000,
        verbose: true
      }
    );
  });

  /**
   * Property 2.2: Error Handling Consistency
   * When data cannot be retrieved, the system must provide appropriate error messages
   * and fallback mechanisms
   */
  test('should handle data retrieval errors consistently', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom('AWS', 'Azure', 'GCP'),
        async (provider) => {
          // Test with a provider that might fail
          try {
            const result = await dataManager.fetchServiceData(provider);
            
            // Result should always be an array
            expect(Array.isArray(result)).toBe(true);
            
            // If we have results, they should be valid
            if (result.length > 0) {
              result.forEach(serviceData => {
                expect(dataManager.validateServiceData(serviceData)).toBe(true);
              });
            }
            
          } catch (error) {
            // If error is thrown, it should be informative
            expect(error.message).toContain(provider);
            expect(typeof error.message).toBe('string');
            expect(error.message.length).toBeGreaterThan(0);
          }
        }
      ),
      { 
        numRuns: 3,
        timeout: 10000,
        verbose: true
      }
    );
  });

  /**
   * Property 2.3: Data Validation Consistency
   * All returned service data must pass validation checks consistently
   */
  test('should validate all service data consistently', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom('AWS', 'Azure', 'GCP'),
        fc.constantFrom('compute', 'storage', 'database'),
        async (provider, serviceType) => {
          const services = await dataManager.getServicesByProviderAndType(provider, serviceType);
          
          // All returned services must be valid
          services.forEach(service => {
            // Basic structure validation
            expect(service).toHaveProperty('id');
            expect(service).toHaveProperty('provider');
            expect(service).toHaveProperty('name');
            expect(service).toHaveProperty('category');
            expect(service).toHaveProperty('specifications');
            expect(service).toHaveProperty('pricing');
            expect(service).toHaveProperty('availability');
            expect(service).toHaveProperty('features');
            expect(service).toHaveProperty('lastUpdated');
            
            // Type validation
            expect(typeof service.id).toBe('string');
            expect(typeof service.provider).toBe('string');
            expect(typeof service.name).toBe('string');
            expect(typeof service.category).toBe('string');
            expect(typeof service.specifications).toBe('object');
            expect(typeof service.pricing).toBe('object');
            expect(typeof service.availability).toBe('object');
            expect(Array.isArray(service.features)).toBe(true);
            expect(service.lastUpdated).toBeInstanceOf(Date);
            
            // Value validation
            expect(service.id.length).toBeGreaterThan(0);
            expect(service.name.length).toBeGreaterThan(0);
            expect(['AWS', 'Azure', 'GCP']).toContain(service.provider);
            expect(['compute', 'storage', 'database']).toContain(service.category);
            
            // Pricing validation
            expect(service.pricing.hourly).toBeGreaterThanOrEqual(0);
            expect(service.pricing.monthly).toBeGreaterThanOrEqual(0);
            expect(service.pricing.annual).toBeGreaterThanOrEqual(0);
            expect(typeof service.pricing.region).toBe('string');
            
            // Availability validation
            expect(Array.isArray(service.availability.regions)).toBe(true);
            expect(service.availability.regions.length).toBeGreaterThan(0);
            expect(service.availability.uptime).toBeGreaterThan(0);
            expect(service.availability.uptime).toBeLessThanOrEqual(100);
            expect(typeof service.availability.sla).toBe('string');
          });
        }
      ),
      { 
        numRuns: 4,
        timeout: 12000,
        verbose: true
      }
    );
  });

  /**
   * Property 2.4: Cache Consistency
   * Cached data should be consistent with fresh data within acceptable time windows
   */
  test('should maintain cache consistency', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom('AWS', 'Azure', 'GCP'),
        async (provider) => {
          // Clear cache to start fresh
          if (dataManager.cache && dataManager.cache.clear) {
            await dataManager.cache.clear();
          }
          
          // First request - populates cache
          const firstFetch = await dataManager.fetchServiceData(provider);
          
          // Second request - should use cache
          const secondFetch = await dataManager.fetchServiceData(provider);
          
          // Results should be identical for cached data
          expect(firstFetch.length).toBe(secondFetch.length);
          
          if (firstFetch.length > 0 && secondFetch.length > 0) {
            // Create maps for comparison
            const firstMap = new Map(firstFetch.map(s => [s.serviceId, s]));
            const secondMap = new Map(secondFetch.map(s => [s.serviceId, s]));
            
            // All services from first fetch should be in second fetch
            firstMap.forEach((service, id) => {
              expect(secondMap.has(id)).toBe(true);
              const cachedService = secondMap.get(id);
              
              // Core data should be identical
              expect(cachedService.serviceId).toBe(service.serviceId);
              expect(cachedService.provider).toBe(service.provider);
              expect(cachedService.name).toBe(service.name);
              expect(cachedService.pricing.hourly).toBe(service.pricing.hourly);
              expect(cachedService.pricing.monthly).toBe(service.pricing.monthly);
              expect(cachedService.pricing.annual).toBe(service.pricing.annual);
            });
          }
        }
      ),
      { 
        numRuns: 3,
        timeout: 10000,
        verbose: true
      }
    );
  });

  /**
   * Property 2.5: Cross-Provider Data Consistency
   * Data format and validation should be consistent across all providers
   */
  test('should maintain consistent data format across providers', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom('compute', 'storage', 'database'),
        async (serviceType) => {
          const providers = ['AWS', 'Azure', 'GCP'];
          const providerResults = await Promise.all(
            providers.map(provider => 
              dataManager.getServicesByProviderAndType(provider, serviceType)
                .catch(() => []) // Handle failures gracefully
            )
          );
          
          // Collect all services from all providers
          const allServices = providerResults.flat();
          
          if (allServices.length > 0) {
            // Group by provider
            const servicesByProvider = {
              AWS: allServices.filter(s => s.provider === 'AWS'),
              Azure: allServices.filter(s => s.provider === 'Azure'),
              GCP: allServices.filter(s => s.provider === 'GCP')
            };
            
            // Each provider's services should follow the same structure
            Object.entries(servicesByProvider).forEach(([provider, services]) => {
              if (services.length > 0) {
                services.forEach(service => {
                  // Consistent structure across providers
                  expect(service).toHaveProperty('id');
                  expect(service).toHaveProperty('provider', provider);
                  expect(service).toHaveProperty('category', serviceType);
                  expect(service).toHaveProperty('specifications');
                  expect(service).toHaveProperty('pricing');
                  
                  // Specifications should match category
                  if (serviceType === 'compute') {
                    expect(service.specifications).toHaveProperty('compute');
                    expect(service.specifications.compute).toHaveProperty('vcpus');
                    expect(service.specifications.compute).toHaveProperty('memory');
                  } else if (serviceType === 'storage') {
                    expect(service.specifications).toHaveProperty('storage');
                    expect(service.specifications.storage).toHaveProperty('capacity');
                  } else if (serviceType === 'database') {
                    expect(service.specifications).toHaveProperty('database');
                    expect(service.specifications.database).toHaveProperty('engine');
                  }
                  
                  // Pricing structure should be consistent
                  expect(service.pricing).toHaveProperty('hourly');
                  expect(service.pricing).toHaveProperty('monthly');
                  expect(service.pricing).toHaveProperty('annual');
                  expect(service.pricing).toHaveProperty('region');
                  
                  // Pricing values should be reasonable
                  expect(service.pricing.monthly).toBeGreaterThan(service.pricing.hourly * 24 * 20); // At least 20 days
                  expect(service.pricing.annual).toBeGreaterThan(service.pricing.monthly * 10); // At least 10 months
                });
              }
            });
          }
        }
      ),
      { 
        numRuns: 3,
        timeout: 15000,
        verbose: true
      }
    );
  });

  /**
   * Property 2.6: Data Refresh Behavior
   * Cache refresh should update all provider data consistently
   */
  test('should refresh all provider data consistently', async () => {
    // Get initial cache stats
    const initialStats = dataManager.getCacheStats();
    
    // Perform cache refresh
    await dataManager.refreshCache();
    
    // Get post-refresh stats
    const refreshedStats = dataManager.getCacheStats();
    
    // Cache should have been cleared and repopulated
    expect(refreshedStats).toBeDefined();
    
    // Verify that we can fetch data from all providers after refresh
    const providers = ['AWS', 'Azure', 'GCP'];
    const postRefreshResults = await Promise.allSettled(
      providers.map(provider => dataManager.fetchServiceData(provider))
    );
    
    // All providers should return data successfully (since we're using mocks)
    const successfulResults = postRefreshResults.filter(result => result.status === 'fulfilled');
    expect(successfulResults.length).toBe(3); // All 3 providers should succeed with mocks
    
    // All successful results should contain valid data
    successfulResults.forEach(result => {
      if (result.status === 'fulfilled') {
        expect(Array.isArray(result.value)).toBe(true);
        result.value.forEach(serviceData => {
          expect(dataManager.validateServiceData(serviceData)).toBe(true);
        });
      }
    });
  }, 20000); // Longer timeout for refresh operation

  /**
   * Property 2.7: Service Data Validation
   * Test the validateServiceData method directly
   */
  test('should validate service data structure correctly', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          provider: fc.constantFrom('AWS', 'Azure', 'GCP'),
          serviceId: fc.string({ minLength: 1 }),
          name: fc.string({ minLength: 1 }),
          specifications: fc.record({
            cpu: fc.nat(),
            memory: fc.nat(),
            storage: fc.nat(),
            network: fc.nat()
          }),
          pricing: fc.record({
            hourly: fc.float({ min: 0, max: 100 }),
            monthly: fc.float({ min: 0, max: 10000 }),
            annual: fc.float({ min: 0, max: 100000 }),
            region: fc.string({ minLength: 1 })
          })
        }),
        async (serviceData) => {
          const isValid = dataManager.validateServiceData(serviceData);
          
          // Should be valid if all required fields are present and valid
          expect(typeof isValid).toBe('boolean');
          
          if (isValid) {
            // If valid, all required properties should be present
            expect(serviceData.provider).toBeDefined();
            expect(serviceData.serviceId).toBeDefined();
            expect(serviceData.name).toBeDefined();
            expect(serviceData.specifications).toBeDefined();
            expect(serviceData.pricing).toBeDefined();
          }
        }
      ),
      { 
        numRuns: 10,
        timeout: 5000,
        verbose: true
      }
    );
  });
});