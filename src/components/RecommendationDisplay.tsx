import React from 'react';
import { Recommendation, ScoringWeights } from '../types';
import './RecommendationDisplay.css';

interface RecommendationDisplayProps {
  recommendations: Recommendation[];
  weights: ScoringWeights;
  onServiceSelect?: (serviceId: string) => void;
}

export const RecommendationDisplay: React.FC<RecommendationDisplayProps> = ({
  recommendations,
  weights,
  onServiceSelect
}) => {
  // Sort recommendations by rank
  const sortedRecommendations = [...recommendations].sort((a, b) => a.rank - b.rank);
  
  // Get top 3 recommendations
  const topRecommendations = sortedRecommendations.slice(0, 3);

  // Handle service selection
  const handleServiceClick = (serviceId: string) => {
    if (onServiceSelect) {
      onServiceSelect(serviceId);
    }
  };

  // Format score for display
  const formatScore = (score: number) => {
    return score.toFixed(1);
  };

  // Format price for display
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 4
    }).format(price);
  };

  // Get rank display with medal icons
  const getRankDisplay = (rank: number) => {
    switch (rank) {
      case 1:
        return { icon: '🥇', label: '1st', className: 'rank-first' };
      case 2:
        return { icon: '🥈', label: '2nd', className: 'rank-second' };
      case 3:
        return { icon: '🥉', label: '3rd', className: 'rank-third' };
      default:
        return { icon: `#${rank}`, label: `${rank}th`, className: 'rank-other' };
    }
  };

  // Generate reasoning explanation based on scores and weights
  const generateDetailedReasoning = (recommendation: Recommendation) => {
    const { service } = recommendation;
    const scores = service.scores;
    
    if (!scores) return recommendation.reasoning;

    const weightedContributions = [
      { category: 'Cost', score: scores.cost, weight: weights.cost, contribution: (scores.cost * weights.cost) / 100 },
      { category: 'Performance', score: scores.performance, weight: weights.performance, contribution: (scores.performance * weights.performance) / 100 },
      { category: 'Reliability', score: scores.reliability, weight: weights.reliability, contribution: (scores.reliability * weights.reliability) / 100 },
      { category: 'Features', score: scores.features, weight: weights.features, contribution: (scores.features * weights.features) / 100 }
    ].sort((a, b) => b.contribution - a.contribution);

    const topContributor = weightedContributions[0];
    const secondContributor = weightedContributions[1];

    return `Strong performance in ${topContributor.category.toLowerCase()} (${formatScore(topContributor.score)}/100, ${topContributor.weight}% weight) and ${secondContributor.category.toLowerCase()} (${formatScore(secondContributor.score)}/100, ${secondContributor.weight}% weight) drives this recommendation.`;
  };

  // Handle tied services explanation
  const getTieExplanation = () => {
    if (topRecommendations.length < 2) return null;
    
    const firstScore = topRecommendations[0].service.scores?.total || 0;
    const secondScore = topRecommendations[1].service.scores?.total || 0;
    
    if (Math.abs(firstScore - secondScore) < 0.1) {
      return (
        <div className="tie-explanation">
          <h4>Close Competition</h4>
          <p>
            The top services have very similar total scores ({formatScore(firstScore)} vs {formatScore(secondScore)}). 
            Consider your specific use case requirements when making the final decision.
          </p>
        </div>
      );
    }
    
    return null;
  };

  if (topRecommendations.length === 0) {
    return (
      <div className="recommendation-display">
        <h2>Recommendations</h2>
        <div className="no-recommendations">
          No recommendations available. Please ensure services have been scored and try again.
        </div>
      </div>
    );
  }

  return (
    <div className="recommendation-display">
      <div className="recommendations-header">
        <h2>Top Recommendations</h2>
        <p className="recommendations-subtitle">
          Based on your current weight configuration: Cost ({weights.cost}%), 
          Performance ({weights.performance}%), Reliability ({weights.reliability}%), 
          Features ({weights.features}%)
        </p>
      </div>

      {getTieExplanation()}

      <div className="recommendations-grid">
        {topRecommendations.map((recommendation) => {
          const rankDisplay = getRankDisplay(recommendation.rank);
          const { service } = recommendation;
          
          return (
            <div 
              key={service.id} 
              className={`recommendation-card ${rankDisplay.className}`}
              onClick={() => handleServiceClick(service.id)}
            >
              <div className="card-header">
                <div className="rank-badge">
                  <span className="rank-icon">{rankDisplay.icon}</span>
                  <span className="rank-label">{rankDisplay.label}</span>
                </div>
                <div className="provider-badge">
                  <span className={`provider provider-${service.provider.toLowerCase()}`}>
                    {service.provider}
                  </span>
                </div>
              </div>

              <div className="service-info">
                <h3 className="service-name">{service.name}</h3>
                <p className="service-category">{service.category}</p>
                
                {service.scores && (
                  <div className="total-score">
                    <span className="score-label">Total Score:</span>
                    <span className="score-value">{formatScore(service.scores.total)}/100</span>
                  </div>
                )}
              </div>

              <div className="pricing-info">
                <div className="price-item">
                  <span className="price-label">Hourly:</span>
                  <span className="price-value">{formatPrice(service.pricing.hourly)}</span>
                </div>
                <div className="price-item">
                  <span className="price-label">Monthly:</span>
                  <span className="price-value">{formatPrice(service.pricing.monthly)}</span>
                </div>
              </div>

              {service.scores && (
                <div className="score-breakdown">
                  <h4>Score Breakdown</h4>
                  <div className="score-bars">
                    <div className="score-bar">
                      <span className="score-category">Cost</span>
                      <div className="score-bar-container">
                        <div 
                          className="score-bar-fill cost" 
                          style={{ width: `${service.scores.cost}%` }}
                        ></div>
                        <span className="score-text">{formatScore(service.scores.cost)}</span>
                      </div>
                    </div>
                    <div className="score-bar">
                      <span className="score-category">Performance</span>
                      <div className="score-bar-container">
                        <div 
                          className="score-bar-fill performance" 
                          style={{ width: `${service.scores.performance}%` }}
                        ></div>
                        <span className="score-text">{formatScore(service.scores.performance)}</span>
                      </div>
                    </div>
                    <div className="score-bar">
                      <span className="score-category">Reliability</span>
                      <div className="score-bar-container">
                        <div 
                          className="score-bar-fill reliability" 
                          style={{ width: `${service.scores.reliability}%` }}
                        ></div>
                        <span className="score-text">{formatScore(service.scores.reliability)}</span>
                      </div>
                    </div>
                    <div className="score-bar">
                      <span className="score-category">Features</span>
                      <div className="score-bar-container">
                        <div 
                          className="score-bar-fill features" 
                          style={{ width: `${service.scores.features}%` }}
                        ></div>
                        <span className="score-text">{formatScore(service.scores.features)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="reasoning-section">
                <h4>Why This Service?</h4>
                <p className="reasoning-text">{generateDetailedReasoning(recommendation)}</p>
              </div>

              <div className="strengths-weaknesses">
                {recommendation.strengths.length > 0 && (
                  <div className="strengths">
                    <h5>Strengths</h5>
                    <ul>
                      {recommendation.strengths.map((strength, index) => (
                        <li key={index} className="strength-item">{strength}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {recommendation.weaknesses.length > 0 && (
                  <div className="weaknesses">
                    <h5>Areas for Consideration</h5>
                    <ul>
                      {recommendation.weaknesses.map((weakness, index) => (
                        <li key={index} className="weakness-item">{weakness}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="card-footer">
                <button 
                  className="select-service-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleServiceClick(service.id);
                  }}
                >
                  Select This Service
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="recommendations-footer">
        <p className="disclaimer">
          Recommendations are based on your current weight configuration. 
          Adjust weights in the scoring configuration to see different recommendations.
        </p>
      </div>
    </div>
  );
};

export default RecommendationDisplay;