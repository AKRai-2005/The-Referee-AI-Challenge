# Design Document

## Overview

The Refree is a web-based cloud service comparison platform that implements a weighted scoring methodology to help users make data-driven decisions when selecting cloud services. The system evaluates AWS, Azure, and GCP services across multiple criteria, with configurable weights allowing users to prioritize factors like cost and performance based on their specific needs.

The application follows a service-oriented architecture with a React TypeScript frontend and Node.js backend, integrating with cloud provider APIs to fetch real-time service data and pricing information.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        UI[React UI Components]
        SM[State Management]
        SC[Scoring Calculator]
    end
    
    subgraph "Backend Layer"
        API[Express API Server]
        SE[Scoring Engine]
        DM[Data Manager]
    end
    
    subgraph "Data Layer"
        DB[(PostgreSQL Database)]
        CACHE[(Redis Cache)]
    end
    
    subgraph "External APIs"
        AWS[AWS Pricing API]
        AZURE[Azure Pricing API]
        GCP[GCP Pricing API]
    end
    
    UI --> API
    SM --> SC
    API --> SE
    API --> DM
    SE --> DB
    DM --> CACHE
    DM --> AWS
    DM --> AZURE
    DM --> GCP
```

### Component Interaction Flow

1. **Data Collection**: Backend services fetch service data from cloud provider APIs
2. **Data Processing**: Raw data is normalized and stored in database with caching
3. **User Configuration**: Frontend allows users to configure scoring weights
4. **Score Calculation**: Scoring engine applies weighted formulas to generate service scores
5. **Comparison Display**: Frontend presents side-by-side comparisons with recommendations

## Components and Interfaces

### Frontend Components

#### ScoringConfiguration Component
```typescript
interface ScoringWeights {
  cost: number;           // 0-100
  performance: number;    // 0-100
  reliability: number;    // 0-100
  features: number;       // 0-100
}

interface ScoringConfigurationProps {
  weights: ScoringWeights;
  onWeightsChange: (weights: ScoringWeights) => void;
  onValidationError: (errors: string[]) => void;
}
```

#### ServiceComparison Component
```typescript
interface CloudService {
  id: string;
  provider: 'AWS' | 'Azure' | 'GCP';
  name: string;
  type: 'compute' | 'storage' | 'database';
  specifications: ServiceSpecs;
  pricing: PricingInfo;
  scores: ServiceScores;
}

interface ServiceComparisonProps {
  services: CloudService[];
  weights: ScoringWeights;
  onServiceSelect: (serviceId: string) => void;
}
```

### Backend Services

#### Scoring Engine
```typescript
interface ScoringEngine {
  calculateServiceScore(service: CloudService, weights: ScoringWeights): ServiceScores;
  normalizeMetrics(services: CloudService[]): CloudService[];
  rankServices(services: CloudService[], weights: ScoringWeights): RankedService[];
}

interface ServiceScores {
  cost: number;           // 0-100 normalized score
  performance: number;    // 0-100 normalized score
  reliability: number;    // 0-100 normalized score
  features: number;       // 0-100 normalized score
  total: number;          // Weighted total score
}
```

#### Data Manager
```typescript
interface DataManager {
  fetchServiceData(provider: CloudProvider): Promise<ServiceData[]>;
  refreshCache(): Promise<void>;
  getServicesByType(type: ServiceType): Promise<CloudService[]>;
  validateServiceData(data: ServiceData): boolean;
}

interface ServiceData {
  provider: CloudProvider;
  serviceId: string;
  name: string;
  specifications: {
    cpu: number;
    memory: number;
    storage: number;
    network: number;
  };
  pricing: {
    hourly: number;
    monthly: number;
    annual: number;
    region: string;
  };
}
```

## Data Models

### Core Data Structures

#### Service Model
```typescript
interface CloudService {
  id: string;
  provider: CloudProvider;
  name: string;
  category: ServiceCategory;
  specifications: ServiceSpecifications;
  pricing: PricingDetails;
  availability: AvailabilityInfo;
  features: string[];
  lastUpdated: Date;
}

interface ServiceSpecifications {
  compute?: {
    vcpus: number;
    memory: number;        // GB
    storage: number;       // GB
    networkPerformance: string;
  };
  storage?: {
    capacity: number;      // GB
    iops: number;
    throughput: number;    // MB/s
    durability: number;    // 9s (e.g., 99.999999999%)
  };
  database?: {
    engine: string;
    version: string;
    maxConnections: number;
    backupRetention: number; // days
  };
}
```

#### Scoring Configuration Model
```typescript
interface ScoringConfiguration {
  id: string;
  userId: string;
  name: string;
  weights: ScoringWeights;
  serviceTypes: ServiceCategory[];
  createdAt: Date;
  updatedAt: Date;
}

interface ComparisonResult {
  id: string;
  configurationId: string;
  services: string[];     // service IDs
  scores: Record<string, ServiceScores>;
  recommendations: Recommendation[];
  createdAt: Date;
}
```

### Database Schema

```sql
-- Services table
CREATE TABLE services (
  id UUID PRIMARY KEY,
  provider VARCHAR(20) NOT NULL,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL,
  specifications JSONB NOT NULL,
  pricing JSONB NOT NULL,
  availability JSONB NOT NULL,
  features TEXT[],
  last_updated TIMESTAMP DEFAULT NOW()
);

-- Scoring configurations table
CREATE TABLE scoring_configurations (
  id UUID PRIMARY KEY,
  user_id UUID,
  name VARCHAR(255) NOT NULL,
  weights JSONB NOT NULL,
  service_types TEXT[],
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Comparison results table
CREATE TABLE comparison_results (
  id UUID PRIMARY KEY,
  configuration_id UUID REFERENCES scoring_configurations(id),
  services UUID[],
  scores JSONB NOT NULL,
  recommendations JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```
## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, several properties can be consolidated to eliminate redundancy:

- Properties for weight validation (2.2, 2.4, 2.5) can be combined into comprehensive weight validation
- Properties for score calculation and display (3.5, 4.5, 5.2) can be unified under scoring consistency
- Properties for data handling (1.2, 1.3, 1.5) can be consolidated into data management reliability
- Properties for real-time updates (2.3, 5.4, 6.4) can be combined into reactive system behavior

### Core Properties

**Property 1: Weight Configuration Integrity**
*For any* weight configuration, the sum of all weights must equal 100, individual weights must be between 0-100, and invalid configurations must be rejected with appropriate error messages.
**Validates: Requirements 2.2, 2.4, 2.5**

**Property 2: Service Data Consistency**
*For any* service data request, the system must return current pricing and specifications, automatically refresh outdated data, and provide appropriate error messages when data cannot be retrieved.
**Validates: Requirements 1.2, 1.3, 1.5**

**Property 3: Scoring Calculation Accuracy**
*For any* service comparison with configured weights, the system must calculate weighted scores correctly, normalize performance metrics for fair comparison, and apply weights consistently across all scoring categories.
**Validates: Requirements 3.5, 4.2, 4.5**

**Property 4: Cost Analysis Completeness**
*For any* selected services, the system must calculate total cost of ownership including all additional costs (data transfer, storage), display pricing in multiple time periods (hourly, monthly, annual), and factor in regional pricing differences.
**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

**Property 5: Performance Evaluation Consistency**
*For any* available performance data, the system must display CPU, memory, and network specifications, calculate scores based on standardized benchmarks, and indicate when performance data is incomplete.
**Validates: Requirements 4.1, 4.3, 4.4**

**Property 6: Comparison Display Accuracy**
*For any* service comparison, the system must display services in a comparison table, show weighted scores prominently, highlight the highest-scoring service in each category, and generate downloadable reports on export.
**Validates: Requirements 5.1, 5.2, 5.3, 5.5**

**Property 7: Recommendation Engine Reliability**
*For any* calculated scores, the system must rank services by total score, display top 3 services with explanations, provide reasoning based on scoring criteria, and handle tied services appropriately.
**Validates: Requirements 6.1, 6.2, 6.3, 6.5**

**Property 8: Real-time System Reactivity**
*For any* configuration change (weights, preferences, or comparison data), the system must update all affected displays, scores, and recommendations immediately without requiring manual refresh.
**Validates: Requirements 2.3, 5.4, 6.4**

**Property 9: Data Persistence Reliability**
*For any* comparison creation or user session, the system must automatically save configurations, restore previous states on return, store historical results, maintain data integrity, and provide recovery options on storage failures.
**Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5**

**Property 10: API Integration Robustness**
*For any* external API interaction, the system must handle rate limiting appropriately, validate and parse responses correctly, cache responses to minimize calls, and fall back to cached data when API integration fails.
**Validates: Requirements 8.2, 8.3, 8.4, 8.5**

## Error Handling

### Error Categories and Responses

#### API Integration Errors
- **Rate Limiting**: Implement exponential backoff with jitter
- **Authentication Failures**: Retry with token refresh, fallback to cached data
- **Network Timeouts**: Retry with circuit breaker pattern
- **Invalid Responses**: Log error, use cached data, notify user of stale data

#### Data Validation Errors
- **Invalid Weight Values**: Prevent saving, display specific validation messages
- **Missing Service Data**: Show placeholder with "Data unavailable" message
- **Corrupted Cache**: Clear cache, refetch from APIs, log incident

#### User Input Errors
- **Invalid Service Selection**: Highlight invalid selections, provide suggestions
- **Configuration Conflicts**: Show conflict resolution options
- **Export Failures**: Retry operation, provide alternative formats

### Error Recovery Strategies

```typescript
interface ErrorRecoveryStrategy {
  retryPolicy: {
    maxAttempts: number;
    backoffMultiplier: number;
    maxDelay: number;
  };
  fallbackOptions: {
    useCachedData: boolean;
    showPartialResults: boolean;
    provideAlternatives: boolean;
  };
  userNotification: {
    showErrorMessage: boolean;
    suggestActions: string[];
    allowManualRetry: boolean;
  };
}
```

## Testing Strategy

### Dual Testing Approach

The system requires both unit testing and property-based testing to ensure comprehensive coverage:

- **Unit tests**: Verify specific examples, edge cases, and error conditions
- **Property tests**: Verify universal properties across all inputs
- Together they provide comprehensive coverage where unit tests catch concrete bugs and property tests verify general correctness

### Property-Based Testing Configuration

- **Testing Library**: fast-check for TypeScript/JavaScript property-based testing
- **Test Iterations**: Minimum 100 iterations per property test
- **Test Tagging**: Each property test must reference its design document property using the format: **Feature: cloud-service-comparison, Property {number}: {property_text}**

### Testing Categories

#### Unit Testing Focus Areas
- Specific weight validation scenarios (sum equals 100, individual bounds)
- Known service data parsing examples
- Error message formatting and display
- API authentication with specific providers
- Database schema validation

#### Property-Based Testing Focus Areas
- Weight configuration validation across all possible input combinations
- Service scoring consistency across different weight distributions
- Data normalization accuracy across various service specifications
- Cost calculation correctness across different pricing models
- Real-time update behavior across various system state changes

### Test Data Management

```typescript
interface TestDataGenerator {
  generateServiceData(provider: CloudProvider, count: number): ServiceData[];
  generateWeightConfigurations(): ScoringWeights[];
  generatePricingScenarios(): PricingDetails[];
  generatePerformanceMetrics(): ServiceSpecifications[];
}
```

Each property-based test must generate realistic test data that covers the full input space while maintaining data validity constraints.