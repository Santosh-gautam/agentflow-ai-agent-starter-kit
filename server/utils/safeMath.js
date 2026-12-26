/**
 * Safe Mathematical Expression Evaluator (Zero Dependencies)
 *
 * Uses a tokenizer + recursive descent parser.
 * Never invokes eval() or Function().
 * Supports: +, -, *, /, %, ^ (right-associative power), unary +/-, parentheses,
 * constants (pi, e), and allowlisted Math functions.
 */

const MAX_EXPRESSION_LENGTH = 200;
const MAX_RECURSION_DEPTH = 20;

const CONSTANTS = new Map([
  ['pi', Math.PI],
  ['e', Math.E],
]);

const FUNCTIONS = new Map([
  ['sqrt', { min: 1, max: 1, fn: (x) => Math.sqrt(x) }],
  ['abs', { min: 1, max: 1, fn: (x) => Math.abs(x) }],
  ['round', { min: 1, max: 2, fn: (x, d = 0) => {
    const factor = 10 ** Math.trunc(d);
    return Math.round(x * factor) / factor;
  } }],
  ['floor', { min: 1, max: 1, fn: (x) => Math.floor(x) }],
  ['ceil', { min: 1, max: 1, fn: (x) => Math.ceil(x) }],
  ['min', { min: 1, max: 10, fn: (...xs) => Math.min(...xs) }],
  ['max', { min: 1, max: 10, fn: (...xs) => Math.max(...xs) }],
  ['pow', { min: 2, max: 2, fn: (a, b) => a ** b }],
  ['log', { min: 1, max: 1, fn: (x) => Math.log10(x) }],
  ['ln', { min: 1, max: 1, fn: (x) => Math.log(x) }],
]);

const tokenize = (input) => {
  const tokens = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          dotCount += 1;
          if (dotCount > 1) throw new Error(`Invalid number literal near "${numStr}."`);
        }
        numStr += input[i];
        i += 1;
      }
      if (numStr === '.') throw new Error('Invalid standalone decimal point.');
      const value = Number(numStr);
      if (!Number.isFinite(value)) throw new Error(`Number out of range: "${numStr}"`);
      tokens.push({ type: 'number', value });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i];
        i += 1;
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }

    if ('+-*/%^(),'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    throw new Error(`Unsupported character "${ch}" in expression.`);
  }

  return tokens;
};

const normalizeNumber = (value) => {
  if (!Number.isFinite(value)) {
    throw new Error('Result is not a finite number.');
  }
  if (Object.is(value, -0)) return 0;
  // Eliminate IEEE-754 display noise like 130274.99999999999
  return Number(value.toPrecision(12));
};

export const evaluateSafeMath = (rawExpression) => {
  if (typeof rawExpression !== 'string') {
    throw new Error('Expression must be a string.');
  }

  const trimmed = rawExpression.trim();
  if (!trimmed) {
    throw new Error('Expression cannot be empty.');
  }
  if (trimmed.length > MAX_EXPRESSION_LENGTH) {
    throw new Error(`Expression exceeds maximum length of ${MAX_EXPRESSION_LENGTH} characters.`);
  }

  const tokens = tokenize(trimmed);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpression = (depth) => {
    if (depth > MAX_RECURSION_DEPTH) throw new Error('Expression nesting is too deep.');
    let left = parseTerm(depth + 1);
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseTerm(depth + 1);
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (depth) => {
    if (depth > MAX_RECURSION_DEPTH) throw new Error('Expression nesting is too deep.');
    let left = parseUnary(depth + 1);
    while (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
      const op = consume().value;
      const right = parseUnary(depth + 1);
      if (op === '*') {
        left *= right;
      } else if (op === '/') {
        if (right === 0) throw new Error('Division by zero is not allowed.');
        left /= right;
      } else {
        if (right === 0) throw new Error('Modulo by zero is not allowed.');
        left %= right;
      }
    }
    return left;
  };

  const parseUnary = (depth) => {
    if (depth > MAX_RECURSION_DEPTH) throw new Error('Expression nesting is too deep.');
    if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const val = parseUnary(depth + 1);
      return op === '-' ? -val : val;
    }
    return parsePower(depth + 1);
  };

  const parsePower = (depth) => {
    if (depth > MAX_RECURSION_DEPTH) throw new Error('Expression nesting is too deep.');
    const base = parsePrimary(depth + 1);
    if (peek()?.type === 'op' && peek().value === '^') {
      consume();
      const exponent = parseUnary(depth + 1);
      if (Math.abs(exponent) > 1000) throw new Error('Exponent magnitude exceeds safe limit (1000).');
      return base ** exponent;
    }
    return base;
  };

  const parsePrimary = (depth) => {
    if (depth > MAX_RECURSION_DEPTH) throw new Error('Expression nesting is too deep.');
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression.');

    if (tok.type === 'number') {
      consume();
      return tok.value;
    }

    if (tok.type === 'ident') {
      consume();
      if (peek()?.type === 'op' && peek().value === '(') {
        const spec = FUNCTIONS.get(tok.value);
        if (!spec) throw new Error(`Unknown or disallowed function "${tok.value}".`);
        consume(); // '('
        const args = [];
        if (!(peek()?.type === 'op' && peek().value === ')')) {
          args.push(parseExpression(depth + 1));
          while (peek()?.type === 'op' && peek().value === ',') {
            consume();
            args.push(parseExpression(depth + 1));
          }
        }
        if (peek()?.type !== 'op' || peek().value !== ')') {
          throw new Error(`Missing closing parenthesis for function "${tok.value}".`);
        }
        consume(); // ')'
        if (args.length < spec.min || args.length > spec.max) {
          throw new Error(`Function "${tok.value}" expects ${spec.min}-${spec.max} argument(s), got ${args.length}.`);
        }
        return spec.fn(...args);
      }

      if (CONSTANTS.has(tok.value)) {
        return CONSTANTS.get(tok.value);
      }
      throw new Error(`Unknown identifier "${tok.value}".`);
    }

    if (tok.type === 'op' && tok.value === '(') {
      consume();
      const val = parseExpression(depth + 1);
      if (peek()?.type !== 'op' || peek().value !== ')') {
        throw new Error('Unmatched opening parenthesis.');
      }
      consume();
      return val;
    }

    throw new Error(`Unexpected token "${tok.value}".`);
  };

  const value = parseExpression(0);
  if (pos !== tokens.length) {
    throw new Error(`Unexpected trailing token "${tokens[pos].value}".`);
  }

  return normalizeNumber(value);
};
