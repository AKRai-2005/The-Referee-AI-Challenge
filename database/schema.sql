-- Database schema for The Refree cloud service comparison tool

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Services table (renamed to cloud_services for consistency with DataManager)
CREATE TABLE IF NOT EXISTS cloud_services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider VARCHAR(20) NOT NULL CHECK (provider IN ('AWS', 'Azure', 'GCP')),
  name VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('compute', 'storage', 'database')),
  specifications JSONB NOT NULL,
  pricing JSONB NOT NULL,
  availability JSONB NOT NULL,
  features TEXT[],
  last_updated TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW(),
  
  -- Ensure unique service names per provider
  CONSTRAINT unique_service_per_provider UNIQUE (provider, name)
);

-- Service cache table for API data caching
CREATE TABLE IF NOT EXISTS service_cache (
  service_id VARCHAR(255) PRIMARY KEY,
  provider VARCHAR(20) NOT NULL CHECK (provider IN ('AWS', 'Azure', 'GCP')),
  name VARCHAR(255) NOT NULL,
  specifications JSONB NOT NULL,
  pricing JSONB NOT NULL,
  last_updated TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Legacy services table (for backward compatibility)
CREATE TABLE IF NOT EXISTS services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider VARCHAR(20) NOT NULL CHECK (provider IN ('AWS', 'Azure', 'GCP')),
  name VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('compute', 'storage', 'database')),
  specifications JSONB NOT NULL,
  pricing JSONB NOT NULL,
  availability JSONB NOT NULL,
  features TEXT[],
  last_updated TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW(),
  
  -- Ensure unique service names per provider
  CONSTRAINT unique_legacy_service_per_provider UNIQUE (provider, name)
);

-- Scoring configurations table
CREATE TABLE IF NOT EXISTS scoring_configurations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID,
  name VARCHAR(255) NOT NULL,
  weights JSONB NOT NULL,
  service_types TEXT[],
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Ensure unique configuration names per user
  CONSTRAINT unique_config_per_user UNIQUE (user_id, name)
);

-- Comparison results table
CREATE TABLE IF NOT EXISTS comparison_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  configuration_id UUID REFERENCES scoring_configurations(id) ON DELETE CASCADE,
  services UUID[],
  scores JSONB NOT NULL,
  recommendations JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_cloud_services_provider ON cloud_services(provider);
CREATE INDEX IF NOT EXISTS idx_cloud_services_category ON cloud_services(category);
CREATE INDEX IF NOT EXISTS idx_cloud_services_last_updated ON cloud_services(last_updated);
CREATE INDEX IF NOT EXISTS idx_cloud_services_provider_category ON cloud_services(provider, category);
CREATE INDEX IF NOT EXISTS idx_cloud_services_features ON cloud_services USING GIN(features);
CREATE INDEX IF NOT EXISTS idx_cloud_services_pricing ON cloud_services USING GIN(pricing);
CREATE INDEX IF NOT EXISTS idx_cloud_services_specifications ON cloud_services USING GIN(specifications);

CREATE INDEX IF NOT EXISTS idx_service_cache_provider ON service_cache(provider);
CREATE INDEX IF NOT EXISTS idx_service_cache_last_updated ON service_cache(last_updated);
CREATE INDEX IF NOT EXISTS idx_service_cache_service_id ON service_cache(service_id);

CREATE INDEX IF NOT EXISTS idx_services_provider ON services(provider);
CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_services_last_updated ON services(last_updated);
CREATE INDEX IF NOT EXISTS idx_services_provider_category ON services(provider, category);
CREATE INDEX IF NOT EXISTS idx_services_features ON services USING GIN(features);
CREATE INDEX IF NOT EXISTS idx_services_pricing ON services USING GIN(pricing);
CREATE INDEX IF NOT EXISTS idx_services_specifications ON services USING GIN(specifications);

CREATE INDEX IF NOT EXISTS idx_scoring_configurations_user_id ON scoring_configurations(user_id);
CREATE INDEX IF NOT EXISTS idx_scoring_configurations_created_at ON scoring_configurations(created_at);
CREATE INDEX IF NOT EXISTS idx_scoring_configurations_weights ON scoring_configurations USING GIN(weights);

CREATE INDEX IF NOT EXISTS idx_comparison_results_configuration_id ON comparison_results(configuration_id);
CREATE INDEX IF NOT EXISTS idx_comparison_results_created_at ON comparison_results(created_at);
CREATE INDEX IF NOT EXISTS idx_comparison_results_services ON comparison_results USING GIN(services);
CREATE INDEX IF NOT EXISTS idx_comparison_results_scores ON comparison_results USING GIN(scores);

-- Data integrity constraints
ALTER TABLE scoring_configurations 
ADD CONSTRAINT IF NOT EXISTS check_weights_sum 
CHECK ((weights->>'cost')::numeric + (weights->>'performance')::numeric + 
       (weights->>'reliability')::numeric + (weights->>'features')::numeric = 100);

ALTER TABLE scoring_configurations 
ADD CONSTRAINT IF NOT EXISTS check_weight_ranges 
CHECK ((weights->>'cost')::numeric BETWEEN 0 AND 100 AND
       (weights->>'performance')::numeric BETWEEN 0 AND 100 AND
       (weights->>'reliability')::numeric BETWEEN 0 AND 100 AND
       (weights->>'features')::numeric BETWEEN 0 AND 100);

-- Ensure service types are valid
ALTER TABLE scoring_configurations
ADD CONSTRAINT IF NOT EXISTS check_service_types
CHECK (service_types <@ ARRAY['compute', 'storage', 'database']);

-- Ensure pricing values are non-negative
ALTER TABLE cloud_services
ADD CONSTRAINT IF NOT EXISTS check_cloud_services_pricing_positive
CHECK (
  (pricing->>'hourly')::numeric >= 0 AND
  (pricing->>'monthly')::numeric >= 0 AND
  (pricing->>'annual')::numeric >= 0
);

ALTER TABLE service_cache
ADD CONSTRAINT IF NOT EXISTS check_service_cache_pricing_positive
CHECK (
  (pricing->>'hourly')::numeric >= 0 AND
  (pricing->>'monthly')::numeric >= 0 AND
  (pricing->>'annual')::numeric >= 0
);

ALTER TABLE services
ADD CONSTRAINT IF NOT EXISTS check_services_pricing_positive
CHECK (
  (pricing->>'hourly')::numeric >= 0 AND
  (pricing->>'monthly')::numeric >= 0 AND
  (pricing->>'annual')::numeric >= 0
);

-- Ensure availability uptime is between 0 and 100
ALTER TABLE cloud_services
ADD CONSTRAINT IF NOT EXISTS check_cloud_services_uptime_range
CHECK ((availability->>'uptime')::numeric BETWEEN 0 AND 100);

ALTER TABLE services
ADD CONSTRAINT IF NOT EXISTS check_services_uptime_range
CHECK ((availability->>'uptime')::numeric BETWEEN 0 AND 100);

-- Ensure at least one region is specified
ALTER TABLE cloud_services
ADD CONSTRAINT IF NOT EXISTS check_cloud_services_regions_not_empty
CHECK (jsonb_array_length(availability->'regions') > 0);

ALTER TABLE services
ADD CONSTRAINT IF NOT EXISTS check_services_regions_not_empty
CHECK (jsonb_array_length(availability->'regions') > 0);

-- Function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_scoring_configurations_updated_at ON scoring_configurations;
CREATE TRIGGER update_scoring_configurations_updated_at
    BEFORE UPDATE ON scoring_configurations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function to update last_updated timestamp for services
CREATE OR REPLACE FUNCTION update_last_updated_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update last_updated for cloud_services
DROP TRIGGER IF EXISTS update_cloud_services_last_updated ON cloud_services;
CREATE TRIGGER update_cloud_services_last_updated
    BEFORE UPDATE ON cloud_services
    FOR EACH ROW
    EXECUTE FUNCTION update_last_updated_column();

-- Trigger to automatically update last_updated for service_cache
DROP TRIGGER IF EXISTS update_service_cache_last_updated ON service_cache;
CREATE TRIGGER update_service_cache_last_updated
    BEFORE UPDATE ON service_cache
    FOR EACH ROW
    EXECUTE FUNCTION update_last_updated_column();

-- Trigger to automatically update last_updated for services (legacy)
DROP TRIGGER IF EXISTS update_services_last_updated ON services;
CREATE TRIGGER update_services_last_updated
    BEFORE UPDATE ON services
    FOR EACH ROW
    EXECUTE FUNCTION update_last_updated_column();