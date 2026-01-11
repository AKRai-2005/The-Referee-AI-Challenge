import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import '@testing-library/jest-dom';
import { RecommendationDisplay } from '../RecommendationDisplay';
import { Recommendation, ScoringWeights } from '../../types';

describe('RecommendationDisplay', () => {
  const mockWeights: ScoringWeights = {
    cost: 30,
    performance: 25,
    reliability: 25,
    features: 20
  };

  const mockRecommendations: Recommendation[] = [
    {
      service: {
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
      rank: 1,
      reasoning: 'Excellent cost-performance ratio with high reliability scores.',
      strengths: ['Low cost', 'High reliability', 'Good performance'],
      weaknesses: ['Limited storage']
    },
    {
      service: {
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
      rank: 2,
      reasoning: 'Good balance across all criteria with competitive pricing.',
      strengths: ['Balanced performance', 'Good cost efficiency'],
      weaknesses: ['Lower feature set', 'Moderate network performance']
    },
    {
      service: {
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
      },
      rank: 3,
      reasoning: 'Highest performance and features, but at a premium cost.',
      strengths: ['Excellent performance', 'Rich feature set', 'High memory'],
      weaknesses: ['Higher cost', 'Premium pricing']
    }
  ];

  const mockOnServiceSelect = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('displays top 3 services with explanations', () => {
    render(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText('Top Recommendations')).toBeInTheDocument();
    expect(screen.getByText('EC2 t3.medium')).toBeInTheDocument();
    expect(screen.getByText('Standard B2s')).toBeInTheDocument();
    expect(screen.getByText('e2-standard-2')).toBeInTheDocument();
  });

  it('provides reasoning for each recommendation based on scoring criteria', () => {
    render(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    // Check for reasoning sections
    expect(screen.getAllByText('Why This Service?')).toHaveLength(3);
    
    // Check for detailed reasoning based on scores and weights (use getAllByText for multiple matches)
    expect(screen.getAllByText(/Strong performance in/)).toHaveLength(3);
  });

  it('handles tied services and explains trade-offs', () => {
    const tiedRecommendations: Recommendation[] = [
      {
        ...mockRecommendations[0],
        service: {
          ...mockRecommendations[0].service,
          scores: {
            ...mockRecommendations[0].service.scores!,
            total: 85.0
          }
        }
      },
      {
        ...mockRecommendations[1],
        service: {
          ...mockRecommendations[1].service,
          scores: {
            ...mockRecommendations[1].service.scores!,
            total: 85.0
          }
        }
      }
    ];

    render(
      <RecommendationDisplay
        recommendations={tiedRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText('Close Competition')).toBeInTheDocument();
    expect(screen.getByText(/very similar total scores/)).toBeInTheDocument();
  });

  it('updates recommendations automatically when user preferences change', () => {
    const { rerender } = render(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText(/Cost \(30%\)/)).toBeInTheDocument();

    const newWeights: ScoringWeights = {
      cost: 50,
      performance: 20,
      reliability: 20,
      features: 10
    };

    rerender(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={newWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText(/Cost \(50%\)/)).toBeInTheDocument();
  });

  it('displays rank badges with appropriate styling', () => {
    render(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    // Check for rank displays
    expect(screen.getByText('🥇')).toBeInTheDocument(); // 1st place
    expect(screen.getByText('🥈')).toBeInTheDocument(); // 2nd place
    expect(screen.getByText('🥉')).toBeInTheDocument(); // 3rd place
    
    expect(screen.getByText('1st')).toBeInTheDocument();
    expect(screen.getByText('2nd')).toBeInTheDocument();
    expect(screen.getByText('3rd')).toBeInTheDocument();
  });

  it('shows service selection functionality', () => {
    render(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    const selectButtons = screen.getAllByText('Select This Service');
    expect(selectButtons).toHaveLength(3);

    fireEvent.click(selectButtons[0]);
    expect(mockOnServiceSelect).toHaveBeenCalledWith('service-1');
  });

  it('displays score breakdowns with visual bars', () => {
    render(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    // Check for score breakdown sections
    expect(screen.getAllByText('Score Breakdown')).toHaveLength(3);
    
    // Check for score categories
    expect(screen.getAllByText('Cost')).toHaveLength(3);
    expect(screen.getAllByText('Performance')).toHaveLength(3);
    expect(screen.getAllByText('Reliability')).toHaveLength(3);
    expect(screen.getAllByText('Features')).toHaveLength(3);
  });

  it('shows strengths and weaknesses for each service', () => {
    render(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getAllByText('Strengths')).toHaveLength(3);
    expect(screen.getAllByText('Areas for Consideration')).toHaveLength(3);
    
    // Check specific strengths and weaknesses
    expect(screen.getByText('Low cost')).toBeInTheDocument();
    expect(screen.getByText('Limited storage')).toBeInTheDocument();
    expect(screen.getByText('Excellent performance')).toBeInTheDocument();
    expect(screen.getByText('Higher cost')).toBeInTheDocument();
  });

  it('displays pricing information correctly', () => {
    render(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText('$0.0416')).toBeInTheDocument(); // Hourly price
    expect(screen.getByText('$30.37')).toBeInTheDocument(); // Monthly price
  });

  it('handles empty recommendations gracefully', () => {
    render(
      <RecommendationDisplay
        recommendations={[]}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText('No recommendations available. Please ensure services have been scored and try again.')).toBeInTheDocument();
  });

  it('handles services without scores', () => {
    const recommendationsWithoutScores: Recommendation[] = [
      {
        ...mockRecommendations[0],
        service: {
          ...mockRecommendations[0].service,
          scores: undefined
        }
      }
    ];

    render(
      <RecommendationDisplay
        recommendations={recommendationsWithoutScores}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    // Should still render the service but without score breakdown
    expect(screen.getByText('EC2 t3.medium')).toBeInTheDocument();
    expect(screen.queryByText('Score Breakdown')).not.toBeInTheDocument();
  });

  it('handles card click for service selection', () => {
    render(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    const firstCard = screen.getByText('EC2 t3.medium').closest('.recommendation-card');
    fireEvent.click(firstCard!);

    expect(mockOnServiceSelect).toHaveBeenCalledWith('service-1');
  });

  it('displays weight configuration in subtitle', () => {
    render(
      <RecommendationDisplay
        recommendations={mockRecommendations}
        weights={mockWeights}
        onServiceSelect={mockOnServiceSelect}
      />
    );

    expect(screen.getByText(/Cost \(30%\), Performance \(25%\), Reliability \(25%\), Features \(20%\)/)).toBeInTheDocument();
  });
});