import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import '@testing-library/jest-dom';
import { ScoringConfiguration } from '../ScoringConfiguration';
import { ScoringWeights } from '../../types';

describe('ScoringConfiguration', () => {
  const defaultWeights: ScoringWeights = {
    cost: 25,
    performance: 25,
    reliability: 25,
    features: 25
  };

  const mockOnWeightsChange = jest.fn();
  const mockOnValidationError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with initial weights', () => {
    render(
      <ScoringConfiguration
        weights={defaultWeights}
        onWeightsChange={mockOnWeightsChange}
        onValidationError={mockOnValidationError}
      />
    );

    expect(screen.getByText('Scoring Configuration')).toBeInTheDocument();
    expect(screen.getByText('Total: 100.0/100')).toBeInTheDocument();
    
    // Check that all criteria are displayed
    expect(screen.getByLabelText('Cost')).toBeInTheDocument();
    expect(screen.getByLabelText('Performance')).toBeInTheDocument();
    expect(screen.getByLabelText('Reliability')).toBeInTheDocument();
    expect(screen.getByLabelText('Features')).toBeInTheDocument();
  });

  it('validates weight ranges (0-100)', () => {
    render(
      <ScoringConfiguration
        weights={defaultWeights}
        onWeightsChange={mockOnWeightsChange}
        onValidationError={mockOnValidationError}
      />
    );

    // Get the number input for cost (more specific than display value)
    const costNumberInput = screen.getByLabelText('Cost').parentElement?.querySelector('input[type="number"]') as HTMLInputElement;
    fireEvent.change(costNumberInput, { target: { value: '150' } });

    expect(mockOnValidationError).toHaveBeenCalledWith(
      expect.arrayContaining([expect.stringContaining('cost weight must be between 0 and 100')])
    );
  });

  it('validates sum equals 100', () => {
    render(
      <ScoringConfiguration
        weights={defaultWeights}
        onWeightsChange={mockOnWeightsChange}
        onValidationError={mockOnValidationError}
      />
    );

    const costSlider = screen.getByLabelText('Cost');
    fireEvent.change(costSlider, { target: { value: '50' } });

    expect(mockOnValidationError).toHaveBeenCalledWith(
      expect.arrayContaining([expect.stringContaining('Total weights must equal 100')])
    );
  });

  it('calls onWeightsChange only when valid', () => {
    render(
      <ScoringConfiguration
        weights={defaultWeights}
        onWeightsChange={mockOnWeightsChange}
        onValidationError={mockOnValidationError}
      />
    );

    const costSlider = screen.getByLabelText('Cost');
    fireEvent.change(costSlider, { target: { value: '30' } });

    // Since sum is not 100, should not call onWeightsChange
    expect(mockOnWeightsChange).not.toHaveBeenCalled();
  });

  it('resets to equal weights', () => {
    const unequalWeights: ScoringWeights = {
      cost: 50,
      performance: 30,
      reliability: 15,
      features: 5
    };

    render(
      <ScoringConfiguration
        weights={unequalWeights}
        onWeightsChange={mockOnWeightsChange}
        onValidationError={mockOnValidationError}
      />
    );

    const resetButton = screen.getByText('Reset to Equal Weights');
    fireEvent.click(resetButton);

    expect(mockOnWeightsChange).toHaveBeenCalledWith({
      cost: 25,
      performance: 25,
      reliability: 25,
      features: 25
    });
  });

  it('displays validation errors', () => {
    render(
      <ScoringConfiguration
        weights={defaultWeights}
        onWeightsChange={mockOnWeightsChange}
        onValidationError={mockOnValidationError}
      />
    );

    // Get the number input for cost and set it to an invalid value
    const costNumberInput = screen.getByLabelText('Cost').parentElement?.querySelector('input[type="number"]') as HTMLInputElement;
    fireEvent.change(costNumberInput, { target: { value: '150' } });

    // Should show individual field error
    expect(screen.getByText('cost weight must be between 0 and 100')).toBeInTheDocument();
  });

  it('updates display when props change', () => {
    const { rerender } = render(
      <ScoringConfiguration
        weights={defaultWeights}
        onWeightsChange={mockOnWeightsChange}
        onValidationError={mockOnValidationError}
      />
    );

    const newWeights: ScoringWeights = {
      cost: 40,
      performance: 30,
      reliability: 20,
      features: 10
    };

    rerender(
      <ScoringConfiguration
        weights={newWeights}
        onWeightsChange={mockOnWeightsChange}
        onValidationError={mockOnValidationError}
      />
    );

    // Check specific inputs by their labels and types
    const costSlider = screen.getByLabelText('Cost');
    const performanceSlider = screen.getByLabelText('Performance');
    const reliabilitySlider = screen.getByLabelText('Reliability');
    const featuresSlider = screen.getByLabelText('Features');

    expect(costSlider).toHaveValue('40');
    expect(performanceSlider).toHaveValue('30');
    expect(reliabilitySlider).toHaveValue('20');
    expect(featuresSlider).toHaveValue('10');
  });
});