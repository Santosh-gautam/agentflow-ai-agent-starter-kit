const MAX_STRING_LENGTH = 500;
const MAX_ARRAY_LENGTH = 50;

const isPlainObject = (val) => val !== null && typeof val === 'object' && !Array.isArray(val);

const validateValue = (schema, value, path) => {
  const expected = String(schema?.type || '').toUpperCase();

  if (expected === 'STRING') {
    if (typeof value !== 'string') {
      return `${path} must be a string.`;
    }
    if (value.length > MAX_STRING_LENGTH) {
      return `${path} exceeds max length of ${MAX_STRING_LENGTH} characters.`;
    }
    if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
      return `${path} must be one of: ${schema.enum.join(', ')}.`;
    }
    return null;
  }

  if (expected === 'NUMBER' || expected === 'INTEGER') {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return `${path} must be a finite number.`;
    }
    if (expected === 'INTEGER' && !Number.isInteger(value)) {
      return `${path} must be an integer.`;
    }
    if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
      return `${path} must be one of: ${schema.enum.join(', ')}.`;
    }
    return null;
  }

  if (expected === 'BOOLEAN') {
    if (typeof value !== 'boolean') {
      return `${path} must be a boolean.`;
    }
    return null;
  }

  if (expected === 'ARRAY') {
    if (!Array.isArray(value)) {
      return `${path} must be an array.`;
    }
    if (value.length > MAX_ARRAY_LENGTH) {
      return `${path} exceeds max length of ${MAX_ARRAY_LENGTH} items.`;
    }
    if (schema.items) {
      for (let i = 0; i < value.length; i += 1) {
        const itemErr = validateValue(schema.items, value[i], `${path}[${i}]`);
        if (itemErr) return itemErr;
      }
    }
    return null;
  }

  return null;
};

/**
 * Validates runtime tool arguments strictly against a tool's JSON Schema declaration.
 * Returns { valid: true, args } or { valid: false, error }.
 */
export const validateToolArgs = (declaration, rawArgs) => {
  if (rawArgs === undefined || rawArgs === null) {
    rawArgs = {};
  }
  if (!isPlainObject(rawArgs)) {
    return { valid: false, error: 'Tool arguments must be a JSON object.' };
  }

  const schema = declaration?.parameters || {};
  const properties = isPlainObject(schema.properties) ? schema.properties : {};
  const required = Array.isArray(schema.required) ? schema.required : [];
  const allowedKeys = new Set(Object.keys(properties));

  for (const key of Object.keys(rawArgs)) {
    if (!allowedKeys.has(key)) {
      return { valid: false, error: `Unknown argument "${key}" for tool "${declaration.name}".` };
    }
  }

  for (const reqKey of required) {
    if (!Object.hasOwn(rawArgs, reqKey) || rawArgs[reqKey] === undefined || rawArgs[reqKey] === null) {
      return { valid: false, error: `Missing required argument "${reqKey}".` };
    }
    if (typeof rawArgs[reqKey] === 'string' && rawArgs[reqKey].trim() === '') {
      return { valid: false, error: `Required argument "${reqKey}" cannot be empty.` };
    }
  }

  const cleanArgs = {};
  for (const [key, propSchema] of Object.entries(properties)) {
    if (Object.hasOwn(rawArgs, key) && rawArgs[key] !== undefined) {
      const err = validateValue(propSchema, rawArgs[key], key);
      if (err) return { valid: false, error: err };
      cleanArgs[key] = rawArgs[key];
    }
  }

  return { valid: true, args: cleanArgs };
};

/**
 * Sanitizes client-supplied conversation history for multi-turn agent calls.
 */
export const sanitizeHistory = (rawHistory, maxMessages = 12, maxContentLength = 4000) => {
  if (!Array.isArray(rawHistory)) return [];

  const sanitized = [];
  for (const item of rawHistory.slice(-maxMessages)) {
    if (!isPlainObject(item)) continue;
    const role = item.role === 'model' || item.role === 'assistant' ? 'model' : item.role === 'user' ? 'user' : null;
    if (!role) continue;
    if (typeof item.text !== 'string') continue;
    const text = item.text.trim();
    if (!text) continue;
    sanitized.push({
      role,
      parts: [{ text: text.slice(0, maxContentLength) }],
    });
  }

  // Gemini requires conversation contents to begin with a user turn.
  while (sanitized.length > 0 && sanitized[0].role !== 'user') {
    sanitized.shift();
  }

  return sanitized;
};
