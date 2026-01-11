import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import '@testing-library/jest-dom';
import { ServiceComparison } from '../ServiceComparison';
import { CloudService, ScoringWeights } from '../../types';

describe('ServiceComparison', () => {
  const mockWeights: ScoringWeights = {
    cost: 30,
    performance: 25,
    reliability: 25,
    features: 20
  };

  const mockServices: CloudService[] = [
    {
      id: 'service-1',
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
        annual: 364.42,
        region: 'us-east-1'
      },
      availability: {
        regions: ['us-east-1', 'us-west-2'],
        uptime: 99.99,
        sla: '99.99%'
      },
      features: ['Auto Scaling', 'Load Balancing'],
      lastUpdated: new Date(),
      scores: {
        cost: 85.5,
        performance: 78.2,
        reliability: 92.1,
        features: 88.0,
        total: 85.8
      }
    },
    {
      id: 'service-2',
      provider: 'Azure',
      name: 'Standard B2s',
      category: 'compute',
      specifications: {
        compute: {
          vcpus: 2,
          memory: 4,
          storage: 8,
          networkPerformance: 'Moderate'
        }
      },
      pricing: {
        hourly: 0.0496,
        monthly: 36.21,
        annual: 434.50,
        region: 'eastus'
      },
      availability: {
        regions: ['eastus', 'westus2'],
        uptime: 99.95,
        sla: '99.95%'
      },
      features: ['Auto Scaling'],
      lastUpdated: new Date(),
      scores: {
        cost: 78.3,
        performance: 82.1,
        reliability: 89.5,
        features: 75.0,
        total: 80.2
      }
    },
    {
      id: 'service-3',
      provider: 'GCP',
      name: 'e2-standard-2',
      category: 'compute',
      specifications: {
        compute: {
          vcpus: 2,
          memory: 8,
          storage: 10,
          networkPerformance: 'Up to 4 Gbps'
        }
      },
      pricing: {
        hourly: 0.0670,
        monthly: 48.91,
        annual: 586.92,
        region: 'us-central1'
      },
      availability: {
        regions: ['us-central1', 'us-east1'],
        uptime: 99.99,
        sla: '99.99%'
      },
      features: ['Auto Scaling', 'Live Migration'],
      lastUpdated: new Date(),
      scores: {
        cost: 65.2,
        performance: 95.8,
        reliability: 91.0,
        features: 92.5,
        total: 82.1
      }
    }
  ];

  const mockOnServiceSelect = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders service comparison table with all services', () => {
    render(
      <ServiceComparison
        services={mockServices}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText('Service Comparison')).toBeInTheDocument();
    expect(screen.getByText('EC2 t3.medium')).toBeInTheDocument();
    expect(screen.getByText('Standard B2s')).toBeInTheDocument();
    expect(screen.getByText('e2-standard-2')).toBeInTheDocument();
  });

  it('displays weighted scores prominently with weight percentages', () => {
    render(
      <ServiceComparison
        services={mockServices}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText('Cost Score (30%)')).toBeInTheDocument();
    expect(screen.getByText('Performance Score (25%)')).toBeInTheDocument();
    expect(screen.getByText('Reliability Score (25%)')).toBeInTheDocument();
    expect(screen.getByText('Features Score (20%)')).toBeInTheDocument();
  });

  it('highlights highest-scoring service in each category', () => {
    render(
      <ServiceComparison
        services={mockServices}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    // Check for highest score highlighting (should have 'highest-score' class)
    const highestScoreElements = document.querySelectorAll('.highest-score');
    expect(highestScoreElements.length).toBeGreaterThan(0);
  });

  it('handles service selection and filtering', () => {
    render(
      <ServiceComparison
        services={mockServices}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    // Test service selection
    const firstCheckbox = screen.getAllByRole('checkbox')[0];
    fireEvent.click(firstCheckbox);
    
    expect(mockOnServiceSelect).toHaveBeenCalledWith('service-1');
    expect(screen.getByText('1 service(s) selected')).toBeInTheDocument();
  });

  it('filters services by provider', () => {
    render(
      <ServiceComparison
        services={mockServices}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    const providerFilter = screen.getByDisplayValue('All Providers');
    fireEvent.change(providerFilter, { target: { value: 'AWS' } });

    expect(screen.getByText('EC2 t3.medium')).toBeInTheDocument();
    expect(screen.queryByText('Standard B2s')).not.toBeInTheDocument();
    expect(screen.queryByText('e2-standard-2')).not.toBeInTheDocument();
  });

  it('filters services by category', () => {
    const servicesWithDifferentCategories: CloudService[] = [
      ...mockServices,
      {
        ...mockServices[0],
        id: 'service-4',
        name: 'S3 Standard',
        category: 'storage',
        scores: {
          cost: 90.0,
          performance: 85.0,
          reliability: 95.0,
          features: 80.0,
          total: 87.5
        }
      }
    ];

    render(
      <ServiceComparison
        services={servicesWithDifferentCategories}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    const categoryFilter = screen.getByDisplayValue('All Categories');
    fireEvent.change(categoryFilter, { target: { value: 'storage' } });

    expect(screen.getByText('S3 Standard')).toBeInTheDocument();
    expect(screen.queryByText('EC2 t3.medium')).not.toBeInTheDocument();
  });

  it('sorts services by different columns', () => {
    render(
      <ServiceComparison
        services={mockServices}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    // Test sorting by provider
    const providerHeader = screen.getByText('Provider');
    fireEvent.click(providerHeader);

    // Check that sort indicator appears
    expect(document.querySelector('.sort-indicator')).toBeInTheDocument();
  });

  it('sorts services by total score by default (descending)', () => {
    render(
      <ServiceComparison
        services={mockServices}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    const rows = screen.getAllByRole('row');
    // Skip header row, check first data row
    const firstDataRow = rows[1];
    
    // Should show highest total score first (service-1 with 85.8)
    expect(firstDataRow).toHaveTextContent('EC2 t3.medium');
  });

  it('displays pricing information correctly', () => {
    render(
      <ServiceComparison
        services={mockServices}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText('$0.0416')).toBeInTheDocument(); // Hourly price
    expect(screen.getByText('$30.37')).toBeInTheDocument(); // Monthly price
  });

  it('shows no services message when filters match nothing', () => {
    render(
      <ServiceComparison
        services={[]}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText('No services match the current filters.')).toBeInTheDocument();
  });

  it('updates display immediately when comparison data changes', () => {
    const { rerender } = render(
      <ServiceComparison
        services={mockServices}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText('Cost Score (30%)')).toBeInTheDocument();

    const newWeights: ScoringWeights = {
      cost: 50,
      performance: 20,
      reliability: 20,
      features: 10
    };

    rerender(
      <ServiceComparison
        services={mockServices}
        weights={newWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText('Cost Score (50%)')).toBeInTheDocument();
    expect(screen.getByText('Performance Score (20%)')).toBeInTheDocument();
  });

  it('handles multiple service selections', () => {
    render(
      <ServiceComparison
        services={mockServices}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);

    expect(screen.getByText('2 service(s) selected')).toBeInTheDocument();
    expect(mockOnServiceSelect).toHaveBeenCalledTimes(2);
  });

  it('handles services with missing scores gracefully', () => {
    const servicesWithMissingScores: CloudService[] = [
      {
        ...mockServices[0],
        scores: undefined
      }
    ];

    render(
      <ServiceComparison
        services={servicesWithMissingScores}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getAllByText('N/A')).toHaveLength(5); // 4 individual scores + 1 total
  });
});