import React from 'react';
import { render, act } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import '@testing-library/jest-dom';
import { AppProvider } from '../../context/AppContext';
import { useScoring } from '../useScoring';
import { ScoringWeights, CloudService } from '../../types';

const TestComponent: React.FC = () => {
  const {
    weights,
    updateScoringWeights,
    validateWeights,
    getScoringConfig,
    isValidConfiguration,
    totalSelectedServices
  } = useScoring();

  const testWeights: ScoringWeights = {
    cost: 40,
    performance: 30,
    reliability: 20,
    features: 10
  };

  const invalidWeights: ScoringWeights = {
    cost: 150, // Invalid - over 100
    performance: 30,
    reliability: 20,
    features: 10
  };

  return (
    <div>
      <div data-testid="current-weights">{JSON.stringify(weights)}</div>
      <div data-testid="is-valid">{isValidConfiguration.toString()}</div>
      <div data-testid="total-selected">{totalSelectedServices}</div>
      
      <button 
        onClick={() => updateScoringWeights(testWeights)}
        data-testid="update-weights"
      >
        Update Weights
      </button>
      
      <button 
        onClick={async () => {
          const errors = await validateWeights(invalidWeights);
          const errorDiv = document.getElementById('validation-errors');
          if (errorDiv) {
            errorDiv.textContent = errors.join(', ');
          }
        }}
        data-testid="validate-invalid"
      >
        Validate Invalid Weights
      </button>
      
      <button 
        onClick={() => {
          const config = getScoringConfig();
          const configDiv = document.getElementById('config-info');
          if (configDiv) {
            configDiv.textContent = `Valid: ${config.isValid}, Errors: ${config.errors.length}`;
          }
        }}
        data-testid="get-config"
      >
        Get Config
      </button>
      
      <div id="validation-errors" data-testid="validation-errors"></div>
      <div id="config-info" data-testid="config-info"></div>
    </div>
  );
};

describe('useScoring', () => {
  it('provides initial scoring state', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    expect(screen.getByTestId('current-weights')).toHaveTextContent('{"cost":25,"performance":25,"reliability":25,"features":25}');
    expect(screen.getByTestId('is-valid')).toHaveTextContent('true');
    expect(screen.getByTestId('total-selected')).toHaveTextContent('0');
  });

  it('updates scoring weights correctly', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    const updateButton = screen.getByTestId('update-weights');
    
    act(() => {
      updateButton.click();
    });

    expect(screen.getByTestId('current-weights')).toHaveTextContent('{"cost":40,"performance":30,"reliability":20,"features":10}');
  });

  it('validates weight configurations correctly', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    const validateButton = screen.getByTestId('validate-invalid');
    
    act(() => {
      validateButton.click();
    });

    expect(screen.getByTestId('validation-errors')).toHaveTextContent('cost weight must be between 0 and 100');
  });

  it('provides scoring configuration info', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    const configButton = screen.getByTestId('get-config');
    
    act(() => {
      configButton.click();
    });

    expect(screen.getByTestId('config-info')).toHaveTextContent('Valid: true, Errors: 0');
  });

  it('validates sum equals 100 requirement', async () => {
    const TestSumValidation: React.FC = () => {
      const { validateWeights } = useScoring();
      const [errors, setErrors] = React.useState<string[]>([]);
      
      React.useEffect(() => {
        const invalidSumWeights: ScoringWeights = {
          cost: 30,
          performance: 30,
          reliability: 30,
          features: 30 // Sum = 120, should be 100
        };
        
        validateWeights(invalidSumWeights).then(setErrors);
      }, [validateWeights]);
      
      return (
        <div data-testid="sum-errors">
          {errors.filter(error => error.includes('Total weights')).join(', ')}
        </div>
      );
    };

    render(
      <AppProvider>
        <TestSumValidation />
      </AppProvider>
    );

    await act(async () => {
      // Wait for async validation
    });

    expect(screen.getByTestId('sum-errors')).toHaveTextContent('Total weights must equal 100 (current: 120.0)');
  });

  it('calculates service scores correctly', () => {
    const TestServiceScoring: React.FC = () => {
      const { calculateScores } = useScoring();
      
      const mockService = {
        id: 'test-service',
        provider: 'AWS' as const,
        name: 'Test Service',
        category: 'compute' as const,
        specifications: {},
        pricing: { hourly: 0.05, monthly: 36.5, annual: 438, region: 'us-east-1' },
        availability: { regions: ['us-east-1'], uptime: 99.99, sla: '99.99%' },
        features: [],
        lastUpdated: new Date()
      };
      
      const weights: ScoringWeights = {
        cost: 25,
        performance: 25,
        reliability: 25,
        features: 25
      };
      
      const scores = calculateScores([mockService], weights);
      
      return (
        <div>
          <div data-testid="has-scores">{scores && scores.length > 0 ? 'true' : 'false'}</div>
          <div data-testid="total-score">{scores?.[0]?.scores?.total || 0}</div>
          <div data-testid="cost-score">{scores?.[0]?.scores?.cost || 0}</div>
        </div>
      );
    };

    render(
      <AppProvider>
        <TestServiceScoring />
      </AppProvider>
    );

    expect(screen.getByTestId('has-scores')).toHaveTextContent('true');
    
    // Scores should be numbers greater than 0
    const totalScore = parseFloat(screen.getByTestId('total-score').textContent || '0');
    const costScore = parseFloat(screen.getByTestId('cost-score').textContent || '0');
    
    expect(totalScore).toBeGreaterThan(0);
    expect(costScore).toBeGreaterThan(0);
    expect(costScore).toBeLessThanOrEqual(100);
  });

  it('handles edge case weight values', async () => {
    const TestEdgeCases: React.FC = () => {
      const { validateWeights } = useScoring();
      const [isValid, setIsValid] = React.useState<boolean>(false);
      
      React.useEffect(() => {
        const edgeCaseWeights: ScoringWeights = {
          cost: 0,
          performance: 0,
          reliability: 0,
          features: 100
        };
        
        validateWeights(edgeCaseWeights).then(errors => {
          setIsValid(errors.length === 0);
        });
      }, [validateWeights]);
      
      return (
        <div data-testid="edge-case-valid">
          {isValid ? 'valid' : 'invalid'}
        </div>
      );
    };

    render(
      <AppProvider>
        <TestEdgeCases />
      </AppProvider>
    );

    await act(async () => {
      // Wait for async validation
    });

    expect(screen.getByTestId('edge-case-valid')).toHaveTextContent('valid');
  });
});