// Integration tests for complete user workflows

import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import App from '../../src/App';
import { apiClient } from '../../src/services/apiClient';
import { CloudService } from '../../src/types';

// Mock the API client
jest.mock('../../src/services/apiClient');
const mockApiClient = apiClient as jest.Mocked<typeof apiClient>;

describe('Full Workflow Integration Tests', () => {
  const mockServices: CloudService[] = [
    {
      id: 'aws-ec2-t3-micro',
      name: 'EC2 t3.micro',
      provider: 'AWS',
      category: 'compute',
      specifications: {
        compute: {
          vcpus: 2,
          memory: 1,
          storage: 8,
          networkPerformance: 'Low to Moderate'
        }
      },
      pricing: { 
        hourly: 0.0104, 
        monthly: 7.59, 
        annual: 91.08,
        region: 'us-east-1'
      },
      availability: { 
        regions: ['us-east-1'], 
        uptime: 99.99,
        sla: '99.99%'
      },
      features: ['Auto Scaling'],
      lastUpdated: new Date('2024-01-01')
    },
    {
      id: 'azure-vm-b1s',
      name: 'Azure VM B1s',
      provider: 'Azure',
      category: 'compute',
      specifications: {
        compute: {
          vcpus: 1,
          memory: 1,
          storage: 4,
          networkPerformance: 'Low'
        }
      },
      pricing: { 
        hourly: 0.0104, 
        monthly: 7.59, 
        annual: 91.08,
        region: 'eastus'
      },
      availability: { 
        regions: ['eastus'], 
        uptime: 99.95,
        sla: '99.95%'
      },
      features: ['Auto Scaling'],
      lastUpdated: new Date('2024-01-01')
    }
  ];

  const mockScoredServices = [
    {
      service: mockServices[0],
      scores: { cost: 85, performance: 75, reliability: 90, features: 80, total: 82.5 }
    },
    {
      service: mockServices[1],
      scores: { cost: 80, performance: 70, reliability: 85, features: 75, total: 77.5 }
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup default API responses
    mockApiClient.getServices.mockResolvedValue(mockServices);
    mockApiClient.calculateScores.mockResolvedValue({
      services: mockScoredServices,
      rankings: mockScoredServices.map((s, i) => ({ ...s, rank: i + 1 }))
    });
    mockApiClient.validateWeights.mockResolvedValue({ isValid: true, errors: [] });
    mockApiClient.getRecommendations.mockResolvedValue({
      recommendations: [
        { service: mockServices[0], score: 82.5, reasoning: 'Best overall performance' }
      ]
    });
  });

  describe('Complete Service Comparison Workflow', () => {
    it('should allow user to configure weights, select services, and view results', async () => {
      const user = userEvent.setup();
      render(<App />);

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByText('The Refree - Cloud Service Comparison')).toBeInTheDocument();
      });

      // Step 1: Configure weights
      const costSlider = screen.getByLabelText(/cost/i);
      await user.clear(costSlider);
      await user.type(costSlider, '40');

      const performanceSlider = screen.getByLabelText(/performance/i);
      await user.clear(performanceSlider);
      await user.type(performanceSlider, '30');

      const reliabilitySlider = screen.getByLabelText(/reliability/i);
      await user.clear(reliabilitySlider);
      await user.type(reliabilitySlider, '20');

      const featuresSlider = screen.getByLabelText(/features/i);
      await user.clear(featuresSlider);
      await user.type(featuresSlider, '10');

      // Step 2: Select services
      await waitFor(() => {
        expect(screen.getByText('EC2 t3.micro')).toBeInTheDocument();
      });

      const service1Checkbox = screen.getByRole('checkbox', { name: /ec2 t3.micro/i });
      const service2Checkbox = screen.getByRole('checkbox', { name: /azure vm b1s/i });

      await user.click(service1Checkbox);
      await user.click(service2Checkbox);

      // Step 3: Verify scores are calculated
      await waitFor(() => {
        expect(mockApiClient.calculateScores).toHaveBeenCalledWith({
          weights: { cost: 40, performance: 30, reliability: 20, features: 10 },
          serviceIds: ['aws-ec2-t3-micro', 'azure-vm-b1s']
        });
      });

      // Step 4: Verify results are displayed
      await waitFor(() => {
        expect(screen.getByText('Score Visualization')).toBeInTheDocument();
        expect(screen.getByText('Recommendations')).toBeInTheDocument();
      });

      // Verify API calls were made
      expect(mockApiClient.getServices).toHaveBeenCalled();
      expect(mockApiClient.getRecommendations).toHaveBeenCalled();
    });

    it('should handle API errors gracefully', async () => {
      // Mock API failure
      mockApiClient.getServices.mockRejectedValue(new Error('API Error'));
      
      render(<App />);

      // Should show error message but not crash
      await waitFor(() => {
        expect(screen.getByText(/error loading application/i)).toBeInTheDocument();
      });

      // Should provide reload option
      const reloadButton = screen.getByText(/reload application/i);
      expect(reloadButton).toBeInTheDocument();
    });

    it('should validate weight configuration in real-time', async () => {
      const user = userEvent.setup();
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Configuration')).toBeInTheDocument();
      });

      // Set invalid weights (sum > 100)
      const costSlider = screen.getByLabelText(/cost/i);
      await user.clear(costSlider);
      await user.type(costSlider, '60');

      const performanceSlider = screen.getByLabelText(/performance/i);
      await user.clear(performanceSlider);
      await user.type(performanceSlider, '60');

      // Should show validation error
      await waitFor(() => {
        expect(screen.getByText(/total weights must equal 100/i)).toBeInTheDocument();
      });
    });
  });

  describe('Service Filtering and Search', () => {
    it('should filter services by provider', async () => {
      const user = userEvent.setup();
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Service Selection')).toBeInTheDocument();
      });

      // Filter by AWS
      const providerFilter = screen.getByLabelText(/provider/i);
      await user.selectOptions(providerFilter, 'AWS');

      // Should call API with filter
      await waitFor(() => {
        expect(mockApiClient.getServices).toHaveBeenCalledWith({ provider: 'AWS' });
      });
    });

    it('should search services by name', async () => {
      const user = userEvent.setup();
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Service Selection')).toBeInTheDocument();
      });

      // Search for EC2
      const searchInput = screen.getByPlaceholderText(/search services/i);
      await user.type(searchInput, 'EC2');

      // Should filter displayed services
      await waitFor(() => {
        expect(screen.getByText('EC2 t3.micro')).toBeInTheDocument();
        expect(screen.queryByText('Azure VM B1s')).not.toBeInTheDocument();
      });
    });
  });

  describe('Session Management', () => {
    it('should save and load comparison configurations', async () => {
      const user = userEvent.setup();
      
      // Mock comparison API
      mockApiClient.createComparison.mockResolvedValue({
        id: 'comp_123',
        name: 'Test Comparison',
        weights: { cost: 40, performance: 30, reliability: 20, features: 10 },
        serviceIds: ['aws-ec2-t3-micro']
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Configuration')).toBeInTheDocument();
      });

      // Configure and select services
      const service1Checkbox = screen.getByRole('checkbox', { name: /ec2 t3.micro/i });
      await user.click(service1Checkbox);

      // Save comparison
      const saveButton = screen.getByText(/save comparison/i);
      await user.click(saveButton);

      const nameInput = screen.getByPlaceholderText(/comparison name/i);
      await user.type(nameInput, 'Test Comparison');

      const confirmSaveButton = screen.getByText(/save/i);
      await user.click(confirmSaveButton);

      // Verify API call
      await waitFor(() => {
        expect(mockApiClient.createComparison).toHaveBeenCalledWith({
          name: 'Test Comparison',
          weights: expect.any(Object),
          serviceIds: ['aws-ec2-t3-micro']
        });
      });
    });
  });

  describe('Export Functionality', () => {
    it('should export comparison results', async () => {
      const user = userEvent.setup();
      
      // Mock export API
      mockApiClient.exportComparison.mockResolvedValue('csv,data,here');
      
      render(<App />);

      // Select services and wait for scores
      await waitFor(() => {
        expect(screen.getByText('Service Selection')).toBeInTheDocument();
      });

      const service1Checkbox = screen.getByRole('checkbox', { name: /ec2 t3.micro/i });
      await user.click(service1Checkbox);

      // Wait for results to appear
      await waitFor(() => {
        expect(screen.getByText('Score Visualization')).toBeInTheDocument();
      });

      // Export results
      const exportButton = screen.getByText(/export/i);
      await user.click(exportButton);

      const csvOption = screen.getByText(/csv/i);
      await user.click(csvOption);

      // Verify export API call
      await waitFor(() => {
        expect(mockApiClient.exportComparison).toHaveBeenCalledWith(
          expect.any(String),
          'csv'
        );
      });
    });
  });

  describe('Error Recovery', () => {
    it('should recover from scoring calculation errors', async () => {
      const user = userEvent.setup();
      
      // Mock scoring failure then success
      mockApiClient.calculateScores
        .mockRejectedValueOnce(new Error('Scoring failed'))
        .mockResolvedValueOnce({
          services: mockScoredServices,
          rankings: mockScoredServices.map((s, i) => ({ ...s, rank: i + 1 }))
        });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Service Selection')).toBeInTheDocument();
      });

      // Select service (should fail first time)
      const service1Checkbox = screen.getByRole('checkbox', { name: /ec2 t3.micro/i });
      await user.click(service1Checkbox);

      // Should show error but continue with fallback
      await waitFor(() => {
        expect(screen.getByText(/calculating scores/i)).toBeInTheDocument();
      });

      // Retry should work
      const retryButton = screen.getByText(/retry/i);
      await user.click(retryButton);

      await waitFor(() => {
        expect(screen.getByText('Score Visualization')).toBeInTheDocument();
      });
    });
  });
});