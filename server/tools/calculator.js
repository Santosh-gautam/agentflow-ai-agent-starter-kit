import { evaluateSafeMath } from '../utils/safeMath.js';

/**
 * Mathematical Calculation Tool (Safe recursive-descent parser, zero eval/Function)
 */
export const calculatorTool = {
  icon: '🧮',
  source: 'live',
  sampleArgs: { expression: '1500 * 86.85 + (2400 / 1.18)' },
  declaration: {
    name: 'calculate_expression',
    description:
      'Safely evaluates a mathematical expression (+, -, *, /, %, ^, parentheses, sqrt, abs, round, floor, ceil, min, max, pow, log, ln, pi, e) and returns the numeric result.',
    parameters: {
      type: 'OBJECT',
      properties: {
        expression: {
          type: 'STRING',
          description: "The mathematical expression to evaluate (e.g. '1500 * 1.18 + 250' or 'sqrt(144) * 20')",
        },
      },
      required: ['expression'],
    },
  },
  async execute({ expression }) {
    try {
      const result = evaluateSafeMath(expression);
      return {
        expression,
        result,
        source: 'live',
        status: 'success',
      };
    } catch (err) {
      return {
        expression,
        error: `Calculation failed: ${err.message}`,
        source: 'live',
        status: 'error',
      };
    }
  },
};
