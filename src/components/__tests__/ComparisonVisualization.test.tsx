/**
 * ComparisonVisualization Component Tests
 * 
 * Tests for chart rendering, export functionality, and data visualization.
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import '@testing-library/jest-dom';
import { ComparisonVisualization } from '../ComparisonVisualization';
import { CloudService, ScoringWeights } from '../../types';
import { useScoring } from '../../hooks/useScoring';
import { useServices } from '../../hooks/useServices';

// Mock the hooks
jest.mock('../../hooks/useScoring');
jest.mock('../../hooks/useServices');

const mockUseScoring = useScoring as jest.MockedFunction<typeof useScoring>;
const mockUseServices = useServices as jest.MockedFunction<typeof useServices>;

// Mock URL.createObjectURL and related APIs
const mockCreateObjectURL = jest.fn();
const mockRevokeObjectURL = jest.fn();
Object.defineProperty(window.URL, 'createObjectURL', {
  value: mockCreateObjectURL,
});
Object.defineProperty(window.URL, 'revokeObjectURL', {
  value: mockRevokeObjectURL,
});

// Mock canvas context
const mockGetContext = jest.fn();
HTMLCanvasElement.prototype.getContext = mockGetContext;

describe('ComparisonVisualization', () => {
  const mockWeights: ScoringWeights = {
    cost: 30,
    performance: 25,
    reliability: 25,
    features: 20
  };

  const mockServices: CloudService[] = [
    {
      id: 'aws-ec2-t3-medium',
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
        regions: ['us-east-1', 'us-west-2', 'eu-west-1'],
        uptime: 99.99,
        sla: '99.99%'
      },
      features: ['Auto Scaling', 'Load Balancing', 'Monitoring'],
      lastUpdated: new Date('2024-01-15'),
      scores: {
        cost: 85.5,
        performance: 78.2,
        reliability: 92.1,
        features: 88.7,
        total: 85.8
      }
    },
    {
      id: 'azure-vm-b2s',
      provider: 'Azure',
      name: 'VM B2s',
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
        annual: 434.54,
        region: 'East US'
      },
      availability: {
        regions: ['East US', 'West US 2', 'West Europe'],
        uptime: 99.95,
        sla: '99.95%'
      },
      features: ['Auto Scaling', 'Load Balancing'],
      lastUpdated: new Date('2024-01-15'),
      scores: {
        cost: 78.3,
        performance: 72.1,
        reliability: 89.4,
        features: 82.6,
        total: 79.8
      }
    }
  ];

  const mockCalculateScores = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseScoring.mockReturnValue({
      weights: mockWeights,
      selectedServices: mockServices,
      updateScoringWeights: jest.fn(),
      recalculateScores: jest.fn(),
      calculateScores: mockCalculateScores,
      validateWeights: jest.fn().mockReturnValue([]),
      getScoringConfig: jest.fn().mockReturnValue({ weights: mockWeights, isValid: true, errors: [] }),
      isValidConfiguration: true,
      totalSelectedServices: mockServices.length,
      loading: false,
      error: null,
      hasScores: true
    });

    mockUseServices.mockReturnValue({
      availableServices: mockServices,
      selectedServices: mockServices,
      filteredServices: mockServices,
      filters: { provider: 'all', category: 'all', searchTerm: '' },
      loading: false,
      error: null,
      loadServices: jest.fn(),
      toggleServiceSelection: jest.fn(),
      selectService: jest.fn(),
      deselectService: jest.fn(),
      clearSelections: jest.fn(),
      updateFilters: jest.fn(),
      isServiceSelected: jest.fn(),
      getServicesByCategory: jest.fn(),
      getServicesByProvider: jest.fn(),
      totalAvailableServices: mockServices.length,
      totalSelectedServices: mockServices.length,
      hasSelections: true,
      availableProviders: ['AWS', 'Azure', 'GCP'],
      availableCategories: ['compute', 'storage', 'database']
    });

    mockCalculateScores.mockImplementation((service: CloudService) => service.scores);

    // Mock canvas context
    const mockContext = {
      clearRect: jest.fn(),
      fillRect: jest.fn(),
      strokeRect: jest.fn(),
      fillText: jest.fn(),
      beginPath: jest.fn(),
      moveTo: jest.fn(),
      lineTo: jest.fn(),
      stroke: jest.fn(),
      save: jest.fn(),
      restore: jest.fn(),
      translate: jest.fn(),
      rotate: jest.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left'
    };
    mockGetContext.mockReturnValue(mockContext);

    mockCreateObjectURL.mockReturnValue('blob:mock-url');
  });

  describe('Rendering', () => {
    it('renders empty state when no services selected', () => {
      render(
        <ComparisonVisualization
          selectedServices={[]}
          weights={mockWeights}
        />
      );

      expect(screen.getByText('No Services Selected')).toBeInTheDocument();
      expect(screen.getByText('Select services to view comparison charts and export options.')).toBeInTheDocument();
    });

    it('renders visualization with selected services', () => {
      render(
        <ComparisonVisualization
          selectedServices={mockServices}
          weights={mockWeights}
        />
      );

      expect(screen.getByText('Comparison Visualization')).toBeInTheDocument();
      expect(screen.getByText('Export JSON')).toBeInTheDocument();
      expect(screen.getByText('Export CSV')).toBeInTheDocument();
      expect(screen.getByText('Score Breakdown')).toBeInTheDocument();
    });

    it('renders score breakdown table with correct data', () => {
      render(
        <ComparisonVisualization
          selectedServices={mockServices}
          weights={mockWeights}
        />
      );

      // Check table headers
      expect(screen.getByText('Cost (30%)')).toBeInTheDocument();
      expect(screen.getByText('Performance (25%)')).toBeInTheDocument();
      expect(screen.getByText('Reliability (25%)')).toBeInTheDocument();
      expect(screen.getByText('Features (20%)')).toBeInTheDocument();

      // Check service data
      expect(screen.getByText('AWS')).toBeInTheDocument();
      expect(screen.getByText('Azure')).toBeInTheDocument();

      // Check scores
      expect(screen.getByText('85.5')).toBeInTheDocument();
      expect(screen.getByText('78.2')).toBeInTheDocument();
      expect(screen.getByText('85.8')).toBeInTheDocument();
    });

    it('renders summary statistics', () => {
      render(
        <ComparisonVisualization
          selectedServices={mockServices}
          weights={mockWeights}
        />
      );

      expect(screen.getByText('Summary Statistics')).toBeInTheDocument();
      expect(screen.getByText('Services Compared')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument(); // Number of services
      expect(screen.getByText('Average Score')).toBeInTheDocument();
      expect(screen.getByText('Top Performer')).toBeInTheDocument();
    });

    it('applies custom className', () => {
      const { container } = render(
        <ComparisonVisualization
          selectedServices={mockServices}
          weights={mockWeights}
          className="custom-class"
        />
      );

      expect(container.firstChild).toHaveClass('comparison-visualization', 'custom-class');
    });
  });

  describe('Chart Rendering', () => {
    it('renders canvas element', () => {
      render(
        <ComparisonVisualization
          selectedServices={mockServices}
          weights={mockWeights}
        />
      );

      const canvas = document.querySelector('canvas');
      expect(canvas).toBeInTheDocument();
      expect(canvas).toHaveAttribute('width', '800');
      expect(canvas).toHaveAttribute('height', '400');
    });
  });

  describe('Export Functionality', () => {
    it('has export buttons', () => {
      render(
        <ComparisonVisualization
          selectedServices={mockServices}
          weights={mockWeights}
        />
      );

      const jsonButton = screen.getByText('Export JSON');
      const csvButton = screen.getByText('Export CSV');

      expect(jsonButton).toBeInTheDocument();
      expect(csvButton).toBeInTheDocument();
    });

    it('export buttons are clickable', () => {
      render(
        <ComparisonVisualization
          selectedServices={mockServices}
          weights={mockWeights}
        />
      );

      const jsonButton = screen.getByText('Export JSON');
      const csvButton = screen.getByText('Export CSV');

      expect(() => fireEvent.click(jsonButton)).not.toThrow();
      expect(() => fireEvent.click(csvButton)).not.toThrow();
    });
  });

  describe('Data Processing', () => {
    it('calculates scores for all selected services', () => {
      render(
        <ComparisonVisualization
          selectedServices={mockServices}
          weights={mockWeights}
        />
      );

      expect(mockCalculateScores).toHaveBeenCalledTimes(mockServices.length);
      mockServices.forEach(service => {
        expect(mockCalculateScores).toHaveBeenCalledWith(service, mockWeights);
      });
    });

    it('handles empty service list gracefully', () => {
      render(
        <ComparisonVisualization
          selectedServices={[]}
          weights={mockWeights}
        />
      );

      expect(mockCalculateScores).not.toHaveBeenCalled();
      expect(screen.getByText('No Services Selected')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper button labels', () => {
      render(
        <ComparisonVisualization
          selectedServices={mockServices}
          weights={mockWeights}
        />
      );

      const jsonButton = screen.getByRole('button', { name: /export json/i });
      const csvButton = screen.getByRole('button', { name: /export csv/i });

      expect(jsonButton).toHaveAttribute('title', 'Export as JSON');
      expect(csvButton).toHaveAttribute('title', 'Export as CSV');
    });

    it('has proper table structure', () => {
      render(
        <ComparisonVisualization
          selectedServices={mockServices}
          weights={mockWeights}
        />
      );

      const table = screen.getByRole('table');
      expect(table).toBeInTheDocument();

      const headers = screen.getAllByRole('columnheader');
      expect(headers).toHaveLength(6); // Service, Cost, Performance, Reliability, Features, Total

      const rows = screen.getAllByRole('row');
      expect(rows).toHaveLength(3); // Header + 2 services
    });
  });

  describe('Error Handling', () => {
    it('handles missing canvas context gracefully', () => {
      mockGetContext.mockReturnValue(null);

      expect(() => {
        render(
          <ComparisonVisualization
            selectedServices={mockServices}
            weights={mockWeights}
          />
        );
      }).not.toThrow();
    });
  });
});