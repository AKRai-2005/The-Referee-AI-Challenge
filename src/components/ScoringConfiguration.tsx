import React, { useState, useEffect } from 'react';
import { ScoringWeights } from '../types';
import './ScoringConfiguration.css';

interface ScoringConfigurationProps {
  weights: ScoringWeights;
  onWeightsChange: (weights: ScoringWeights) => void;
  onValidationError: (errors: string[]) => void;
}

interface ValidationErrors {
  cost?: string;
  performance?: string;
  reliability?: string;
  features?: string;
  sum?: string;
}

export const ScoringConfiguration: React.FC<ScoringConfigurationProps> = ({
  weights,
  onWeightsChange,
  onValidationError
}) => {
  const [localWeights, setLocalWeights] = useState<ScoringWeights>(weights);
  const [errors, setErrors] = useState<ValidationErrors>({});

  // Validate weights and calculate sum
  const validateWeights = (newWeights: ScoringWeights): ValidationErrors => {
    const validationErrors: ValidationErrors = {};
    
    // Validate individual weight ranges (0-100)
    Object.entries(newWeights).forEach(([key, value]) => {
      if (value < 0 || value > 100) {
        validationErrors[key as keyof ScoringWeights] = `${key} weight must be between 0 and 100`;
      }
    });

    // Validate sum equals 100
    const sum = Object.values(newWeights).reduce((acc, val) => acc + val, 0);
    if (Math.abs(sum - 100) > 0.01) { // Allow small floating point differences
      validationErrors.sum = `Total weights must equal 100 (current: ${sum.toFixed(1)})`;
    }

    return validationErrors;
  };

  // Handle weight changes with validation
  const handleWeightChange = (criterion: keyof ScoringWeights, value: number) => {
    const newWeights = { ...localWeights, [criterion]: value };
    setLocalWeights(newWeights);

    const validationErrors = validateWeights(newWeights);
    setErrors(validationErrors);

    // Convert validation errors to string array for parent component
    const errorMessages = Object.values(validationErrors).filter(Boolean);
    onValidationError(errorMessages);

    // Only call onWeightsChange if no errors
    if (errorMessages.length === 0) {
      onWeightsChange(newWeights);
    }
  };

  // Calculate current sum for display
  const currentSum = Object.values(localWeights).reduce((acc, val) => acc + val, 0);

  // Update local weights when props change
  useEffect(() => {
    setLocalWeights(weights);
  }, [weights]);

  return (
    <div className="scoring-configuration">
      <h2>Scoring Configuration</h2>
      <p>Adjust the importance of each criterion (weights must sum to 100)</p>
      
      <div className="weight-controls">
        {Object.entries(localWeights).map(([criterion, value]) => (
          <div key={criterion} className="weight-control">
            <label htmlFor={`weight-${criterion}`}>
              {criterion.charAt(0).toUpperCase() + criterion.slice(1)}
            </label>
            <div className="slider-container">
              <input
                id={`weight-${criterion}`}
                type="range"
                min="0"
                max="100"
                step="1"
                value={value}
                onChange={(e) => handleWeightChange(criterion as keyof ScoringWeights, Number(e.target.value))}
                className={errors[criterion as keyof ScoringWeights] ? 'error' : ''}
              />
              <input
                type="number"
                min="0"
                max="100"
                value={value}
                onChange={(e) => handleWeightChange(criterion as keyof ScoringWeights, Number(e.target.value))}
                className={`weight-input ${errors[criterion as keyof ScoringWeights] ? 'error' : ''}`}
              />
            </div>
            {errors[criterion as keyof ScoringWeights] && (
              <span className="error-message">{errors[criterion as keyof ScoringWeights]}</span>
            )}
          </div>
        ))}
      </div>

      <div className="weight-summary">
        <div className={`sum-display ${errors.sum ? 'error' : currentSum === 100 ? 'valid' : 'warning'}`}>
          Total: {currentSum.toFixed(1)}/100
        </div>
        {errors.sum && <span className="error-message">{errors.sum}</span>}
      </div>

      <div className="auto-adjust-controls">
        <button
          type="button"
          onClick={() => {
            const equalWeight = 25; // 100/4 criteria
            const equalWeights: ScoringWeights = {
              cost: equalWeight,
              performance: equalWeight,
              reliability: equalWeight,
              features: equalWeight
            };
            setLocalWeights(equalWeights);
            onWeightsChange(equalWeights);
            setErrors({});
            onValidationError([]);
          }}
          className="reset-button"
        >
          Reset to Equal Weights
        </button>
      </div>
    </div>
  );
};

export default ScoringConfiguration;