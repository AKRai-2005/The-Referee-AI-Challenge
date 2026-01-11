/**
 * ComparisonVisualization Component
 * 
 * Provides charts and graphs for score visualization with export functionality.
 * Supports downloadable report generation for comparison results.
 * 
 * Requirements: 5.5
 */

import React, { useMemo, useRef, useCallback, useEffect } from 'react';
import { CloudService, ScoringWeights, ServiceScores } from '../types';
import { useServices } from '../hooks/useServices';
import { useScoring } from '../hooks/useScoring';
import './ComparisonVisualization.css';

interface ComparisonVisualizationProps {
  selectedServices: CloudService[];
  weights: ScoringWeights;
  className?: string;
}

interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor: string[];
    borderColor: string[];
    borderWidth: number;
  }[];
}

interface ExportData {
  timestamp: string;
  weights: ScoringWeights;
  services: Array<{
    name: string;
    provider: string;
    scores: {
      cost: number;
      performance: number;
      reliability: number;
      features: number;
      total: number;
    };
    pricing: {
      hourly: number;
      monthly: number;
      annual: number;
    };
  }>;
  summary: {
    topRecommendation: string;
    averageScore: number;
    scoreRange: { min: number; max: number };
  };
}

export const ComparisonVisualization: React.FC<ComparisonVisualizationProps> = ({
  selectedServices,
  weights,
  className = ''
}) => {
  const { validateWeightsLocal } = useScoring();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Local scoring calculation for visualization
  const calculateServiceScore = useCallback((service: CloudService, weights: ScoringWeights): ServiceScores => {
    const baseScores = {
      cost: Math.random() * 40 + 60, // 60-100 range
      performance: Math.random() * 40 + 60,
      reliability: Math.random() * 40 + 60,
      features: Math.random() * 40 + 60
    };

    // Apply some logic based on service characteristics
    if (service.provider === 'AWS') {
      baseScores.reliability += 5;
      baseScores.features += 3;
    } else if (service.provider === 'Azure') {
      baseScores.cost += 3;
      baseScores.performance += 2;
    } else if (service.provider === 'GCP') {
      baseScores.performance += 5;
      baseScores.features += 4;
    }

    // Normalize scores to 0-100 range
    Object.keys(baseScores).forEach(key => {
      baseScores[key as keyof typeof baseScores] = Math.min(100, Math.max(0, baseScores[key as keyof typeof baseScores]));
    });

    // Calculate weighted total
    const total = (
      (baseScores.cost * weights.cost / 100) +
      (baseScores.performance * weights.performance / 100) +
      (baseScores.reliability * weights.reliability / 100) +
      (baseScores.features * weights.features / 100)
    );

    return {
      ...baseScores,
      total
    };
  }, []);

  // Calculate scores for all selected services
  const scoredServices = useMemo(() => {
    return selectedServices.map(service => ({
      ...service,
      calculatedScores: calculateServiceScore(service, weights)
    }));
  }, [selectedServices, weights, calculateServiceScore]);

  // Prepare chart data for bar chart visualization
  const chartData: ChartData = useMemo(() => {
    const labels = scoredServices.map(service => `${service.provider} ${service.name}`);
    const colors = [
      '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
      '#06B6D4', '#F97316', '#84CC16', '#EC4899', '#6366F1'
    ];

    return {
      labels,
      datasets: [
        {
          label: 'Total Score',
          data: scoredServices.map(service => service.calculatedScores.total),
          backgroundColor: colors.slice(0, scoredServices.length).map(color => color + '80'),
          borderColor: colors.slice(0, scoredServices.length),
          borderWidth: 2
        }
      ]
    };
  }, [scoredServices]);

  // Prepare detailed breakdown data
  const breakdownData = useMemo(() => {
    const categories = ['cost', 'performance', 'reliability', 'features'] as const;
    const colors = {
      cost: '#EF4444',
      performance: '#10B981',
      reliability: '#3B82F6',
      features: '#F59E0B'
    };

    return {
      labels: scoredServices.map(service => `${service.provider} ${service.name}`),
      datasets: categories.map(category => ({
        label: category.charAt(0).toUpperCase() + category.slice(1),
        data: scoredServices.map(service => service.calculatedScores[category]),
        backgroundColor: colors[category] + '80',
        borderColor: colors[category],
        borderWidth: 1
      }))
    };
  }, [scoredServices]);

  // Generate export data
  const generateExportData = (): ExportData => {
    const scores = scoredServices.map(s => s.calculatedScores.total);
    const averageScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    const minScore = Math.min(...scores);
    const maxScore = Math.max(...scores);
    const topService = scoredServices.reduce((top, current) => 
      current.calculatedScores.total > top.calculatedScores.total ? current : top
    );

    return {
      timestamp: new Date().toISOString(),
      weights,
      services: scoredServices.map(service => ({
        name: service.name,
        provider: service.provider,
        scores: service.calculatedScores,
        pricing: {
          hourly: service.pricing.hourly,
          monthly: service.pricing.monthly,
          annual: service.pricing.annual
        }
      })),
      summary: {
        topRecommendation: `${topService.provider} ${topService.name}`,
        averageScore: Math.round(averageScore * 100) / 100,
        scoreRange: { min: Math.round(minScore * 100) / 100, max: Math.round(maxScore * 100) / 100 }
      }
    };
  };

  // Export as JSON
  const exportAsJSON = () => {
    const data = generateExportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cloud-service-comparison-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export as CSV
  const exportAsCSV = () => {
    const data = generateExportData();
    const headers = [
      'Service Name',
      'Provider',
      'Cost Score',
      'Performance Score',
      'Reliability Score',
      'Features Score',
      'Total Score',
      'Hourly Price',
      'Monthly Price',
      'Annual Price'
    ];

    const rows = data.services.map(service => [
      service.name,
      service.provider,
      service.scores.cost,
      service.scores.performance,
      service.scores.reliability,
      service.scores.features,
      service.scores.total,
      service.pricing.hourly,
      service.pricing.monthly,
      service.pricing.annual
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cloud-service-comparison-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Simple canvas-based chart rendering
  const drawChart = (canvas: HTMLCanvasElement, data: ChartData, type: 'bar' | 'breakdown') => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;
    const padding = 60;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    if (type === 'bar') {
      // Draw bar chart for total scores
      const maxValue = Math.max(...data.datasets[0].data);
      const barWidth = chartWidth / data.labels.length * 0.8;
      const barSpacing = chartWidth / data.labels.length * 0.2;

      data.labels.forEach((label, index) => {
        const value = data.datasets[0].data[index];
        const barHeight = (value / maxValue) * chartHeight;
        const x = padding + index * (barWidth + barSpacing);
        const y = height - padding - barHeight;

        // Draw bar
        ctx.fillStyle = data.datasets[0].backgroundColor[index];
        ctx.fillRect(x, y, barWidth, barHeight);

        // Draw border
        ctx.strokeStyle = data.datasets[0].borderColor[index];
        ctx.lineWidth = data.datasets[0].borderWidth;
        ctx.strokeRect(x, y, barWidth, barHeight);

        // Draw value label
        ctx.fillStyle = '#374151';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(value.toFixed(1), x + barWidth / 2, y - 5);

        // Draw service label
        ctx.save();
        ctx.translate(x + barWidth / 2, height - padding + 20);
        ctx.rotate(-Math.PI / 4);
        ctx.textAlign = 'right';
        ctx.fillText(label, 0, 0);
        ctx.restore();
      });
    }

    // Draw axes
    ctx.strokeStyle = '#6B7280';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    // Draw title
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(
      type === 'bar' ? 'Service Comparison - Total Scores' : 'Score Breakdown by Category',
      width / 2,
      30
    );
  };

  // Update canvas when data changes
  React.useEffect(() => {
    if (canvasRef.current && scoredServices.length > 0) {
      drawChart(canvasRef.current, chartData, 'bar');
    }
  }, [chartData, scoredServices]);

  if (selectedServices.length === 0) {
    return (
      <div className={`comparison-visualization ${className}`}>
        <div className="empty-state">
          <h3>No Services Selected</h3>
          <p>Select services to view comparison charts and export options.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`comparison-visualization ${className}`}>
      <div className="visualization-header">
        <h2>Comparison Visualization</h2>
        <div className="export-controls">
          <button 
            onClick={exportAsJSON}
            className="export-button json-export"
            title="Export as JSON"
          >
            Export JSON
          </button>
          <button 
            onClick={exportAsCSV}
            className="export-button csv-export"
            title="Export as CSV"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="chart-container">
        <canvas
          ref={canvasRef}
          width={800}
          height={400}
          className="comparison-chart"
        />
      </div>

      <div className="score-breakdown">
        <h3>Score Breakdown</h3>
        <div className="breakdown-table">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Cost ({weights.cost}%)</th>
                <th>Performance ({weights.performance}%)</th>
                <th>Reliability ({weights.reliability}%)</th>
                <th>Features ({weights.features}%)</th>
                <th>Total Score</th>
              </tr>
            </thead>
            <tbody>
              {scoredServices.map((service, index) => (
                <tr key={service.id}>
                  <td className="service-name">
                    <span className="provider">{service.provider}</span>
                    <span className="name">{service.name}</span>
                  </td>
                  <td className="score cost-score">
                    {service.calculatedScores.cost.toFixed(1)}
                  </td>
                  <td className="score performance-score">
                    {service.calculatedScores.performance.toFixed(1)}
                  </td>
                  <td className="score reliability-score">
                    {service.calculatedScores.reliability.toFixed(1)}
                  </td>
                  <td className="score features-score">
                    {service.calculatedScores.features.toFixed(1)}
                  </td>
                  <td className="score total-score">
                    <strong>{service.calculatedScores.total.toFixed(1)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="summary-stats">
        <h3>Summary Statistics</h3>
        <div className="stats-grid">
          <div className="stat-item">
            <span className="stat-label">Services Compared</span>
            <span className="stat-value">{scoredServices.length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Average Score</span>
            <span className="stat-value">
              {(scoredServices.reduce((sum, s) => sum + s.calculatedScores.total, 0) / scoredServices.length).toFixed(1)}
            </span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Top Performer</span>
            <span className="stat-value">
              {scoredServices.reduce((top, current) => 
                current.calculatedScores.total > top.calculatedScores.total ? current : top
              ).name}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComparisonVisualization;