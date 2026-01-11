import React, { useState, useMemo } from 'react';
import { CloudService, ScoringWeights, ServiceScores } from '../types';
import './ServiceComparison.css';

interface ServiceComparisonProps {
  services: CloudService[];
  weights: ScoringWeights;
  onServiceSelect: (serviceId: string) => void;
}

interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

export const ServiceComparison: React.FC<ServiceComparisonProps> = ({
  services,
  weights,
  onServiceSelect
}) => {
  const [selectedServices, setSelectedServices] = useState<Set<string>>(new Set());
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'total', direction: 'desc' });
  const [filterProvider, setFilterProvider] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  // Filter services based on selected filters
  const filteredServices = useMemo(() => {
    return services.filter(service => {
      const providerMatch = filterProvider === 'all' || service.provider === filterProvider;
      const categoryMatch = filterCategory === 'all' || service.category === filterCategory;
      return providerMatch && categoryMatch;
    });
  }, [services, filterProvider, filterCategory]);

  // Sort services based on current sort configuration
  const sortedServices = useMemo(() => {
    const sorted = [...filteredServices].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      if (sortConfig.key === 'total') {
        aValue = a.scores?.total || 0;
        bValue = b.scores?.total || 0;
      } else if (sortConfig.key === 'provider') {
        aValue = a.provider;
        bValue = b.provider;
      } else if (sortConfig.key === 'name') {
        aValue = a.name;
        bValue = b.name;
      } else if (sortConfig.key === 'category') {
        aValue = a.category;
        bValue = b.category;
      } else if (sortConfig.key.startsWith('score-')) {
        const scoreType = sortConfig.key.replace('score-', '') as keyof typeof a.scores;
        aValue = a.scores?.[scoreType] || 0;
        bValue = b.scores?.[scoreType] || 0;
      } else if (sortConfig.key.startsWith('pricing-')) {
        const pricingType = sortConfig.key.replace('pricing-', '') as keyof typeof a.pricing;
        aValue = a.pricing[pricingType] || 0;
        bValue = b.pricing[pricingType] || 0;
      } else {
        aValue = 0;
        bValue = 0;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortConfig.direction === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
    });

    return sorted;
  }, [filteredServices, sortConfig]);

  // Handle service selection
  const handleServiceToggle = (serviceId: string) => {
    const newSelected = new Set(selectedServices);
    if (newSelected.has(serviceId)) {
      newSelected.delete(serviceId);
    } else {
      newSelected.add(serviceId);
    }
    setSelectedServices(newSelected);
    onServiceSelect(serviceId);
  };

  // Handle column sorting
  const handleSort = (key: string) => {
    setSortConfig(prevConfig => ({
      key,
      direction: prevConfig.key === key && prevConfig.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  // Get highest scoring service for each category
  const getHighestScorer = (scoreType: keyof ServiceScores) => {
    if (!sortedServices.length) return null;
    return sortedServices.reduce((highest, service) => {
      const currentScore = service.scores?.[scoreType] || 0;
      const highestScore = highest?.scores?.[scoreType] || 0;
      return currentScore > highestScore ? service : highest;
    });
  };

  const highestCost = getHighestScorer('cost');
  const highestPerformance = getHighestScorer('performance');
  const highestReliability = getHighestScorer('reliability');
  const highestFeatures = getHighestScorer('features');
  const highestTotal = getHighestScorer('total');

  // Format pricing display
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 4
    }).format(price);
  };

  // Format score display with highlighting
  const formatScore = (score: number | undefined, serviceId: string, scoreType: keyof ServiceScores) => {
    if (score === undefined) return 'N/A';
    
    const highest = getHighestScorer(scoreType);
    const isHighest = highest?.id === serviceId;
    
    return (
      <span className={`score ${isHighest ? 'highest-score' : ''}`}>
        {score.toFixed(1)}
      </span>
    );
  };

  return (
    <div className="service-comparison">
      <div className="comparison-header">
        <h2>Service Comparison</h2>
        <div className="comparison-controls">
          <div className="filter-controls">
            <select 
              value={filterProvider} 
              onChange={(e) => setFilterProvider(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Providers</option>
              <option value="AWS">AWS</option>
              <option value="Azure">Azure</option>
              <option value="GCP">GCP</option>
            </select>
            
            <select 
              value={filterCategory} 
              onChange={(e) => setFilterCategory(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Categories</option>
              <option value="compute">Compute</option>
              <option value="storage">Storage</option>
              <option value="database">Database</option>
            </select>
          </div>
          
          <div className="selection-info">
            {selectedServices.size > 0 && (
              <span>{selectedServices.size} service(s) selected</span>
            )}
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="comparison-table">
          <thead>
            <tr>
              <th className="select-column">Select</th>
              <th 
                className="sortable" 
                onClick={() => handleSort('provider')}
              >
                Provider
                {sortConfig.key === 'provider' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th 
                className="sortable" 
                onClick={() => handleSort('name')}
              >
                Service Name
                {sortConfig.key === 'name' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th 
                className="sortable" 
                onClick={() => handleSort('category')}
              >
                Category
                {sortConfig.key === 'category' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th 
                className="sortable score-header" 
                onClick={() => handleSort('score-cost')}
              >
                Cost Score ({weights.cost}%)
                {sortConfig.key === 'score-cost' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th 
                className="sortable score-header" 
                onClick={() => handleSort('score-performance')}
              >
                Performance Score ({weights.performance}%)
                {sortConfig.key === 'score-performance' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th 
                className="sortable score-header" 
                onClick={() => handleSort('score-reliability')}
              >
                Reliability Score ({weights.reliability}%)
                {sortConfig.key === 'score-reliability' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th 
                className="sortable score-header" 
                onClick={() => handleSort('score-features')}
              >
                Features Score ({weights.features}%)
                {sortConfig.key === 'score-features' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th 
                className="sortable total-score-header" 
                onClick={() => handleSort('total')}
              >
                Total Score
                {sortConfig.key === 'total' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th 
                className="sortable" 
                onClick={() => handleSort('pricing-hourly')}
              >
                Hourly Price
                {sortConfig.key === 'pricing-hourly' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th 
                className="sortable" 
                onClick={() => handleSort('pricing-monthly')}
              >
                Monthly Price
                {sortConfig.key === 'pricing-monthly' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedServices.map((service) => (
              <tr 
                key={service.id}
                className={selectedServices.has(service.id) ? 'selected' : ''}
              >
                <td className="select-column">
                  <input
                    type="checkbox"
                    checked={selectedServices.has(service.id)}
                    onChange={() => handleServiceToggle(service.id)}
                  />
                </td>
                <td className={`provider provider-${service.provider.toLowerCase()}`}>
                  {service.provider}
                </td>
                <td className="service-name">{service.name}</td>
                <td className="category">{service.category}</td>
                <td className="score-cell">
                  {formatScore(service.scores?.cost, service.id, 'cost')}
                </td>
                <td className="score-cell">
                  {formatScore(service.scores?.performance, service.id, 'performance')}
                </td>
                <td className="score-cell">
                  {formatScore(service.scores?.reliability, service.id, 'reliability')}
                </td>
                <td className="score-cell">
                  {formatScore(service.scores?.features, service.id, 'features')}
                </td>
                <td className="total-score-cell">
                  {formatScore(service.scores?.total, service.id, 'total')}
                </td>
                <td className="price-cell">
                  {formatPrice(service.pricing.hourly)}
                </td>
                <td className="price-cell">
                  {formatPrice(service.pricing.monthly)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sortedServices.length === 0 && (
        <div className="no-services">
          No services match the current filters.
        </div>
      )}
    </div>
  );
};

export default ServiceComparison;