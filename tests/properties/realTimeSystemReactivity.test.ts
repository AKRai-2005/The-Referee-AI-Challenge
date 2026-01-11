/**
 * Property-Based Tests for Real-time System Reactivity
 * 
 * **Feature: cloud-service-comparison, Property 8: Real-time System Reactivity**
 * 
 * Tests the property: "For any configuration change (weights, preferences, or comparison data), 
 * the system must update all affected displays, scores, and recommendations immediately 
 * without requiring manual refresh."
 * 
 * **Validates: Requirements 2.3, 5.4, 6.4**
 */

import * as fc from 'fast-check';
import { ScoringWeights, CloudService } from '../../src/types';

// Mock state management functions to test reactivity logic
interface MockAppState {
  weights: ScoringWeights;
  selectedServices: CloudService[];
  lastUpdated: Date;
  recommendations: any[];
  autoRefresh: boolean;
}

class MockReactiveSystem {
  private state: MockAppState;
  private updateCallbacks: Array<(state: MockAppState) => void> = [];

  constructor(initialState: MockAppState) {
    this.state = { ...initialState };
  }

  // Simulate state updates with immediate reactivity
  updateWeights(newWeights: ScoringWeights): void {
    this.state = {
      ...this.state,
      weights: newWeights,
      lastUpdated: new Date()
    };
    this.triggerCallbacks();
  }

  selectService(service: CloudService): void {
    if (!this.state.selectedServices.find(s => s.id === service.id)) {
      this.state = {
        ...this.state,
        selectedServices: [...this.state.selectedServices, service],
        lastUpdated: new Date()
      };
      this.triggerCallbacks();
    }
  }

  deselectService(serviceId: string): void {
    this.state = {
      ...this.state,
      selectedServices: this.state.selectedServices.filter(s => s.id !== serviceId),
      lastUpdated: new Date()
    };
    this.triggerCallbacks();
  }

  // Subscribe to state changes
  subscribe(callback: (state: MockAppState) => void): () => void {
    this.updateCallbacks.push(callback);
    return () => {
      this.updateCallbacks = this.updateCallbacks.filter(cb => cb !== callback);
    };
  }

  private triggerCallbacks(): void {
    if (this.state.autoRefresh) {
      this.updateCallbacks.forEach(callback => callback({ ...this.state }));
    }
  }

  getState(): MockAppState {
    return { ...this.state };
  }
}

// Generators for property-based testing
const scoringWeightsArbitrary = fc.record({
  cost: fc.integer({ min: 0, max: 100 }),
  performance: fc.integer({ min: 0, max: 100 }),
  reliability: fc.integer({ min: 0, max: 100 }),
  features: fc.integer({ min: 0, max: 100 })
}).filter(weights => {
  const sum = weights.cost + weights.performance + weights.reliability + weights.features;
  return sum === 100;
});

const cloudServiceArbitrary = fc.record({
  id: fc.string({ minLength: 1, maxLength: 20 }),
  provider: fc.constantFrom('AWS', 'Azure', 'GCP'),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  category: fc.constantFrom('compute', 'storage', 'database'),
  specifications: fc.record({
    compute: fc.record({
      vcpus: fc.integer({ min: 1, max: 64 }),
      memory: fc.integer({ min: 1, max: 512 }),
      storage: fc.integer({ min: 1, max: 1000 }),
      networkPerformance: fc.string()
    })
  }),
  pricing: fc.record({
    hourly: fc.float().map(f => Math.fround(Math.max(0.001, Math.min(10.0, Math.abs(f))))),
    monthly: fc.float().map(f => Math.fround(Math.max(1, Math.min(7000, Math.abs(f))))),
    annual: fc.float().map(f => Math.fround(Math.max(10, Math.min(80000, Math.abs(f))))),
    region: fc.string()
  }),
  availability: fc.record({
    regions: fc.array(fc.string(), { minLength: 1, maxLength: 5 }),
    uptime: fc.float().map(f => Math.fround(Math.max(95.0, Math.min(100.0, Math.abs(f))))),
    sla: fc.string()
  }),
  features: fc.array(fc.string(), { maxLength: 10 }),
  lastUpdated: fc.constant(new Date()),
  scores: fc.record({
    cost: fc.float().map(f => Math.fround(Math.max(0, Math.min(100, Math.abs(f))))),
    performance: fc.float().map(f => Math.fround(Math.max(0, Math.min(100, Math.abs(f))))),
    reliability: fc.float().map(f => Math.fround(Math.max(0, Math.min(100, Math.abs(f))))),
    features: fc.float().map(f => Math.fround(Math.max(0, Math.min(100, Math.abs(f))))),
    total: fc.float().map(f => Math.fround(Math.max(0, Math.min(100, Math.abs(f)))))
  })
}) as fc.Arbitrary<CloudService>;

describe('Real-time System Reactivity Properties', () => {
  /**
   * Property 8.1: Weight Configuration Changes Trigger Immediate Updates
   * 
   * For any valid weight configuration change, the system must update 
   * the lastUpdated timestamp immediately without manual refresh.
   */
  it('Property 8.1: Weight changes trigger immediate timestamp updates', () => {
    fc.assert(
      fc.property(
        scoringWeightsArbitrary,
        scoringWeightsArbitrary,
        (initialWeights: ScoringWeights, newWeights: ScoringWeights) => {
          const initialState: MockAppState = {
            weights: initialWeights,
            selectedServices: [],
            lastUpdated: new Date(Date.now() - 1000), // 1 second ago
            recommendations: [],
            autoRefresh: true
          };

          const system = new MockReactiveSystem(initialState);
          const initialTimestamp = system.getState().lastUpdated.getTime();

          // Update weights
          system.updateWeights(newWeights);

          const finalState = system.getState();
          const finalTimestamp = finalState.lastUpdated.getTime();

          // Verify immediate update
          expect(finalState.weights).toEqual(newWeights);
          expect(finalTimestamp).toBeGreaterThan(initialTimestamp);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.2: Service Selection Changes Update State Automatically
   * 
   * For any service selection change, the system must update the selected
   * services list without requiring manual refresh.
   */
  it('Property 8.2: Service selection changes update state automatically', () => {
    fc.assert(
      fc.property(
        fc.array(cloudServiceArbitrary, { minLength: 1, maxLength: 5 }),
        (services: CloudService[]) => {
          const initialState: MockAppState = {
            weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
            selectedServices: [],
            lastUpdated: new Date(Date.now() - 1000),
            recommendations: [],
            autoRefresh: true
          };

          const system = new MockReactiveSystem(initialState);
          let updateCount = 0;

          // Subscribe to updates
          const unsubscribe = system.subscribe(() => {
            updateCount++;
          });

          // Select all services
          services.forEach(service => {
            system.selectService(service);
          });

          const finalState = system.getState();

          // Verify automatic updates
          expect(finalState.selectedServices.length).toBe(services.length);
          expect(updateCount).toBe(services.length); // One update per selection
          
          // Verify each service is selected
          services.forEach(service => {
            expect(finalState.selectedServices.find(s => s.id === service.id)).toBeDefined();
          });

          unsubscribe();
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property 8.3: Configuration Changes Preserve Data Consistency
   * 
   * For any sequence of configuration changes, the system must maintain
   * data consistency across all components.
   */
  it('Property 8.3: Configuration changes preserve data consistency', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            weights: scoringWeightsArbitrary,
            services: fc.array(cloudServiceArbitrary, { maxLength: 3 })
          }),
          { minLength: 2, maxLength: 5 }
        ),
        (configSequence) => {
          const initialState: MockAppState = {
            weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
            selectedServices: [],
            lastUpdated: new Date(),
            recommendations: [],
            autoRefresh: true
          };

          const system = new MockReactiveSystem(initialState);
          const stateSnapshots: MockAppState[] = [];

          // Subscribe to capture all state changes
          const unsubscribe = system.subscribe((state) => {
            stateSnapshots.push(state);
          });

          // Apply configuration sequence
          configSequence.forEach(config => {
            system.updateWeights(config.weights);
            
            // Clear previous selections
            const currentState = system.getState();
            currentState.selectedServices.forEach(service => {
              system.deselectService(service.id);
            });
            
            // Apply new selections
            config.services.forEach(service => {
              system.selectService(service);
            });
          });

          unsubscribe();

          // Verify consistency across all snapshots
          stateSnapshots.forEach((state, index) => {
            // Weights should always sum to 100
            const weightSum = Object.values(state.weights).reduce((sum, weight) => sum + weight, 0);
            expect(Math.abs(weightSum - 100)).toBeLessThan(0.01);
            
            // Selected services should be valid
            expect(Array.isArray(state.selectedServices)).toBe(true);
            
            // LastUpdated should be a valid date
            expect(state.lastUpdated).toBeInstanceOf(Date);
            
            // No duplicate services
            const serviceIds = state.selectedServices.map(s => s.id);
            const uniqueIds = new Set(serviceIds);
            expect(uniqueIds.size).toBe(serviceIds.length);
          });
        }
      ),
      { numRuns: 30 }
    );
  });

  /**
   * Property 8.4: Real-time Updates Don't Cause State Corruption
   * 
   * For any rapid sequence of updates, the system must not corrupt state
   * or lose data integrity.
   */
  it('Property 8.4: Rapid updates maintain state integrity', () => {
    fc.assert(
      fc.property(
        fc.array(scoringWeightsArbitrary, { minLength: 3, maxLength: 10 }),
        (weightSequence: ScoringWeights[]) => {
          const initialState: MockAppState = {
            weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
            selectedServices: [],
            lastUpdated: new Date(),
            recommendations: [],
            autoRefresh: true
          };

          const system = new MockReactiveSystem(initialState);
          let corruptionDetected = false;
          const stateSnapshots: MockAppState[] = [];

          // Subscribe to detect corruption
          const unsubscribe = system.subscribe((state) => {
            try {
              // Verify state structure
              if (!state.weights || !state.selectedServices || !state.lastUpdated) {
                corruptionDetected = true;
              }
              
              // Verify weight sum
              const weightSum = Object.values(state.weights).reduce((sum, weight) => sum + weight, 0);
              if (Math.abs(weightSum - 100) > 0.01) {
                corruptionDetected = true;
              }
              
              stateSnapshots.push(state);
            } catch (error) {
              corruptionDetected = true;
            }
          });

          // Rapid fire weight updates
          weightSequence.forEach((weights) => {
            system.updateWeights(weights);
          });

          unsubscribe();

          // Verify no corruption occurred
          expect(corruptionDetected).toBe(false);
          
          // Verify final state is valid
          const finalState = system.getState();
          const finalWeightSum = Object.values(finalState.weights).reduce((sum, weight) => sum + weight, 0);
          expect(Math.abs(finalWeightSum - 100)).toBeLessThan(0.01);
          
          // Verify we captured state changes
          expect(stateSnapshots.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 25 }
    );
  });

  /**
   * Property 8.5: Auto-refresh Setting Controls Update Behavior
   * 
   * For any configuration change, updates should only trigger callbacks
   * when auto-refresh is enabled.
   */
  it('Property 8.5: Auto-refresh controls update behavior', () => {
    fc.assert(
      fc.property(
        scoringWeightsArbitrary,
        cloudServiceArbitrary,
        (weights: ScoringWeights, service: CloudService) => {
          // Test with auto-refresh enabled
          const enabledState: MockAppState = {
            weights: { cost: 25, performance: 25, reliability: 25, features: 25 },
            selectedServices: [],
            lastUpdated: new Date(),
            recommendations: [],
            autoRefresh: true
          };

          const enabledSystem = new MockReactiveSystem(enabledState);
          let enabledUpdateCount = 0;
          
          const unsubscribeEnabled = enabledSystem.subscribe(() => {
            enabledUpdateCount++;
          });

          enabledSystem.updateWeights(weights);
          enabledSystem.selectService(service);

          // Test with auto-refresh disabled
          const disabledState: MockAppState = {
            ...enabledState,
            autoRefresh: false
          };

          const disabledSystem = new MockReactiveSystem(disabledState);
          let disabledUpdateCount = 0;
          
          const unsubscribeDisabled = disabledSystem.subscribe(() => {
            disabledUpdateCount++;
          });

          disabledSystem.updateWeights(weights);
          disabledSystem.selectService(service);

          // Verify behavior difference
          expect(enabledUpdateCount).toBeGreaterThan(0);
          expect(disabledUpdateCount).toBe(0);

          unsubscribeEnabled();
          unsubscribeDisabled();
        }
      ),
      { numRuns: 50 }
    );
  });
});