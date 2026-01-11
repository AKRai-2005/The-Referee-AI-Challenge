// Main App component integrating all features

import React, { useState, useEffect } from 'react';
import { AppProvider } from './context/AppContext';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';
import ScoringConfiguration from './components/ScoringConfiguration';
import ServiceComparison from './components/ServiceComparison';
import RecommendationDisplay from './components/RecommendationDisplay';
import ComparisonVisualization from './components/ComparisonVisualization';
import SessionManager from './components/SessionManager';
import { useServices } from './hooks/useServices';
import { useScoring } from './hooks/useScoring';
import './App.css';

const AppContent: React.FC = () => {
  const { loading, error, hasSelections, availableServices, selectedServices, toggleServiceSelection, isServiceSelected } = useServices();
  const { weights, updateScoringWeights, hasScores, validateWeightsLocal, getRecommendations } = useScoring();
  const [recommendations, setRecommendations] = useState([]);

  // Load recommendations when we have scores
  useEffect(() => {
    if (hasScores && selectedServices.length > 0) {
      getRecommendations(3)
        .then(setRecommendations)
        .catch(console.error);
    }
  }, [hasScores, selectedServices.length, getRecommendations]);

  const handleWeightsChange = (newWeights: any) => {
    updateScoringWeights(newWeights);
  };

  const handleValidationError = (errors: string[]) => {
    console.warn('Weight validation errors:', errors);
  };

  const handleServiceSelect = (serviceId: string) => {
    const service = availableServices.find(s => s.id === serviceId);
    if (service) {
      toggleServiceSelection(service);
    }
  };

  if (error) {
    return (
      <div className="error-message">
        <h2>Error Loading Application</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Reload Application
        </button>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>The Refree - Cloud Service Comparison</h1>
        <p>Compare cloud services with weighted scoring</p>
      </header>

      <main className="app-main">
        {loading && <LoadingSpinner overlay message="Loading services..." />}
        
        <div className="app-grid">
          {/* Configuration Panel */}
          <section className="config-panel">
            <h2>Configuration</h2>
            <ScoringConfiguration 
              weights={weights}
              onWeightsChange={handleWeightsChange}
              onValidationError={handleValidationError}
            />
            <SessionManager />
          </section>

          {/* Service Selection */}
          <section className="service-panel">
            <h2>Service Selection</h2>
            <ServiceComparison 
              services={availableServices}
              weights={weights}
              onServiceSelect={handleServiceSelect}
            />
          </section>

          {/* Results Panel */}
          {hasSelections && (
            <section className="results-panel">
              <h2>Results</h2>
              
              {hasScores && (
                <>
                  <div className="visualization-section">
                    <h3>Score Visualization</h3>
                    <ComparisonVisualization 
                      selectedServices={selectedServices}
                      weights={weights}
                    />
                  </div>
                  
                  <div className="recommendations-section">
                    <h3>Recommendations</h3>
                    <RecommendationDisplay 
                      recommendations={recommendations}
                      weights={weights}
                    />
                  </div>
                </>
              )}
              
              {!hasScores && selectedServices.length > 0 && (
                <div className="calculating-scores">
                  <LoadingSpinner message="Calculating scores..." />
                </div>
              )}
            </section>
          )}

          {/* Help Panel */}
          {!hasSelections && (
            <section className="help-panel">
              <h2>Getting Started</h2>
              <div className="help-content">
                <h3>How to use The Refree:</h3>
                <ol>
                  <li>
                    <strong>Configure Weights:</strong> Adjust the importance of different criteria 
                    (Cost, Performance, Reliability, Features) using the sliders above.
                  </li>
                  <li>
                    <strong>Select Services:</strong> Choose cloud services from the table to compare. 
                    You can filter by provider, category, or search by name.
                  </li>
                  <li>
                    <strong>View Results:</strong> Once services are selected, scores will be calculated 
                    automatically and displayed with visualizations and recommendations.
                  </li>
                  <li>
                    <strong>Save Comparisons:</strong> Use the Session Manager to save your 
                    configurations and comparison results for later reference.
                  </li>
                </ol>
                
                <div className="help-tips">
                  <h4>Tips:</h4>
                  <ul>
                    <li>Weights must total 100% for valid scoring</li>
                    <li>Select multiple services to see meaningful comparisons</li>
                    <li>Use filters to narrow down services by your needs</li>
                    <li>Export results as JSON or CSV for external analysis</li>
                  </ul>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className="app-footer">
        <p>&copy; 2024 The Refree - Cloud Service Comparison Tool</p>
      </footer>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
};

export default App;