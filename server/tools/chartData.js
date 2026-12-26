/**
 * Visual Data Chart Generator Tool
 */
export const chartDataTool = {
  icon: '📊',
  source: 'live',
  sampleArgs: {
    title: '2026 Tech Growth',
    chartType: 'bar',
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    values: [40000, 65000, 88000, 115000],
  },
  declaration: {
    name: 'generate_chart_visualization',
    description: 'Generates structured chart points and comparison metrics for inline visual display.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: {
          type: 'STRING',
          description: "Title of the chart (e.g. 'Monthly Revenue 2026' or 'Tech Stack Performance')",
        },
        chartType: {
          type: 'STRING',
          enum: ['bar', 'line', 'pie'],
          description: 'Type of visualization requested',
        },
        labels: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: "List of categorical labels (e.g. ['Jan', 'Feb', 'Mar', 'Apr'])",
        },
        values: {
          type: 'ARRAY',
          items: { type: 'NUMBER' },
          description: 'Corresponding numerical metric values (e.g. [4500, 6200, 8900, 11400])',
        },
      },
      required: ['title', 'chartType', 'labels', 'values'],
    },
  },
  async execute({ title, chartType, labels, values }) {
    if (!Array.isArray(labels) || !Array.isArray(values) || labels.length === 0) {
      return {
        status: 'error',
        error: 'Both "labels" and "values" must be non-empty arrays.',
        source: 'live',
      };
    }

    if (labels.length !== values.length) {
      return {
        status: 'error',
        error: `Mismatched lengths: received ${labels.length} label(s) and ${values.length} value(s).`,
        source: 'live',
      };
    }

    const numericValues = values.map((v) => Number(v));
    if (numericValues.some((v) => !Number.isFinite(v))) {
      return {
        status: 'error',
        error: 'All chart values must be finite numbers.',
        source: 'live',
      };
    }

    const data = labels.map((label, i) => ({
      label: String(label),
      value: numericValues[i],
    }));

    const total = Number(numericValues.reduce((a, b) => a + b, 0).toPrecision(12));
    const maxValue = Math.max(...numericValues.map((v) => Math.abs(v)), 0);

    return {
      status: 'success',
      source: 'live',
      title,
      chartType: chartType || 'bar',
      data,
      total,
      maxValue,
      timestamp: new Date().toISOString(),
    };
  },
};
