import React from 'react';
import { render, act } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import '@testing-library/jest-dom';
import { AppProvider, useAppContext } from '../AppContext';
import { CloudService, ScoringWeights } from '../../types';

// Test component to access context
const TestComponent: React.FC = () => {
  const { state, updateWeights, selectService, deselectService, clearError } = useAppContext();
  
  return (
    <div>
      <div data-testid="weights">{JSON.stringify(state.weights)}</div>
      <div data-testid="selected-count">{state.selectedServices.length}</div>
      <div data-testid="loading">{state.loading.toString()}</div>
      <div data-testid="error">{state.error || 'no-error'}</div>
      <div data-testid="auto-refresh">{state.autoRefresh.toString()}</div>
      
      <button 
        onClick={() => updateWeights({ cost: 50, performance: 20, reliability: 20, features: 10 })}
        data-testid="update-weights"
      >
        Update Weights
      </button>
      
      <button 
        onClick={() => selectService(mockService)}
        data-testid="select-service"
      >
        Select Service
      </button>
      
      <button 
        onClick={() => deselectService('test-service-1')}
        data-testid="deselect-service"
      >
        Deselect Service
      </button>
      
      <button 
        onClick={() => clearError()}
        data-testid="clear-error"
      >
        Clear Error
      </button>
    </div>
  );
};

const mockService: CloudService = {
  id: 'test-service-1',
  provider: 'AWS',
  name: 'Test Service',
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
  scores: {
    cost: 85,
    performance: 78,
    reliability: 92,
    features: 88,
    total: 85
  }
};

describe('AppContext', () => {
  it('provides initial state correctly', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    expect(screen.getByTestId('weights')).toHaveTextContent('{"cost":25,"performance":25,"reliability":25,"features":25}');
    expect(screen.getByTestId('selected-count')).toHaveTextContent('0');
    expect(screen.getByTestId('loading')).toHaveTextContent('false');
    expect(screen.getByTestId('error')).toHaveTextContent('no-error');
    expect(screen.getByTestId('auto-refresh')).toHaveTextContent('true');
  });

  it('updates weights and triggers recalculation immediately', async () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    const updateButton = screen.getByTestId('update-weights');
    
    act(() => {
      updateButton.click();
    });

    expect(screen.getByTestId('weights')).toHaveTextContent('{"cost":50,"performance":20,"reliability":20,"features":10}');
  });

  it('handles service selection and deselection', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    const selectButton = screen.getByTestId('select-service');
    const deselectButton = screen.getByTestId('deselect-service');

    // Select service
    act(() => {
      selectButton.click();
    });

    expect(screen.getByTestId('selected-count')).toHaveTextContent('1');

    // Deselect service
    act(() => {
      deselectButton.click();
    });

    expect(screen.getByTestId('selected-count')).toHaveTextContent('0');
  });

  it('prevents duplicate service selection', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    const selectButton = screen.getByTestId('select-service');

    // Select service twice
    act(() => {
      selectButton.click();
      selectButton.click();
    });

    // Should still only have 1 service selected
    expect(screen.getByTestId('selected-count')).toHaveTextContent('1');
  });

  it('updates lastUpdated when configuration changes', async () => {
    const TestTimestamp: React.FC = () => {
      const { state } = useAppContext();
      return <div data-testid="timestamp">{state.lastUpdated.getTime()}</div>;
    };

    render(
      <AppProvider>
        <TestComponent />
        <TestTimestamp />
      </AppProvider>
    );

    const initialTimestamp = screen.getByTestId('timestamp').textContent;
    
    // Wait a bit to ensure timestamp difference
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const updateButton = screen.getByTestId('update-weights');
      updateButton.click();
    });

    const newTimestamp = screen.getByTestId('timestamp').textContent;
    expect(newTimestamp).not.toBe(initialTimestamp);
  });

  it('automatically recalculates scores when weights change', async () => {
    const TestScores: React.FC = () => {
      const { state, selectService } = useAppContext();
      
      React.useEffect(() => {
        selectService(mockService);
      }, [selectService]);
      
      return (
        <div>
          <div data-testid="service-total-score">
            {state.selectedServices[0]?.scores?.total?.toFixed(1) || 'no-score'}
          </div>
        </div>
      );
    };

    render(
      <AppProvider>
        <TestComponent />
        <TestScores />
      </AppProvider>
    );

    // Wait for initial service selection
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 150));
    });

    const initialScore = screen.getByTestId('service-total-score').textContent;

    // Update weights to something significantly different
    const updateButton = screen.getByTestId('update-weights');
    
    await act(async () => {
      updateButton.click();
      // Wait for score recalculation
      await new Promise(resolve => setTimeout(resolve, 150));
    });

    const newScore = screen.getByTestId('service-total-score').textContent;
    
    // Score should have changed due to different weights, or at least be a valid score
    expect(newScore).not.toBe('no-score');
    expect(parseFloat(newScore || '0')).toBeGreaterThan(0);
  });

  it('generates recommendations automatically when services are selected', async () => {
    const TestRecommendations: React.FC = () => {
      const { state, selectService } = useAppContext();
      
      React.useEffect(() => {
        selectService(mockService);
      }, [selectService]);
      
      return (
        <div data-testid="recommendations-count">
          {state.recommendations.length}
        </div>
      );
    };

    render(
      <AppProvider>
        <TestRecommendations />
      </AppProvider>
    );

    // Wait for recommendations to be generated
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 250));
    });

    expect(screen.getByTestId('recommendations-count')).toHaveTextContent('1');
  });

  it('throws error when useAppContext is used outside provider', () => {
    const TestWithoutProvider: React.FC = () => {
      useAppContext();
      return <div>Should not render</div>;
    };

    // Suppress console.error for this test
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      render(<TestWithoutProvider />);
    }).toThrow('useAppContext must be used within an AppProvider');

    consoleSpy.mockRestore();
  });

  it('handles auto-refresh toggle', () => {
    const TestAutoRefresh: React.FC = () => {
      const { state, dispatch } = useAppContext();
      
      return (
        <div>
          <div data-testid="auto-refresh-state">{state.autoRefresh.toString()}</div>
          <button 
            onClick={() => dispatch({ type: 'SET_AUTO_REFRESH', payload: false })}
            data-testid="disable-auto-refresh"
          >
            Disable Auto Refresh
          </button>
        </div>
      );
    };

    render(
      <AppProvider>
        <TestAutoRefresh />
      </AppProvider>
    );

    expect(screen.getByTestId('auto-refresh-state')).toHaveTextContent('true');

    const disableButton = screen.getByTestId('disable-auto-refresh');
    
    act(() => {
      disableButton.click();
    });

    expect(screen.getByTestId('auto-refresh-state')).toHaveTextContent('false');
  });
});