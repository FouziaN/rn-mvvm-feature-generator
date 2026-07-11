/**
 * Naming helpers. Centralised so every generator and template uses
 * the same conventions — one source of truth for casing.
 */

/** Strip everything that isn't [A-Za-z0-9] and collapse separators to spaces. */
function normalize(input: string): string[] {
  return input
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function toPascalCase(input: string): string {
  return normalize(input)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}

export function toCamelCase(input: string): string {
  const pascal = toPascalCase(input);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

export function toKebabCase(input: string): string {
  return normalize(input).map((w) => w.toLowerCase()).join('-');
}

/**
 * Validate a feature name. Returns null if valid, or a user-facing
 * error message if invalid. Used directly as `validateInput` in the
 * VS Code input box.
 */
export function validateFeatureName(raw: string): string | null {
  const value = raw.trim();
  if (!value) {
    return 'Feature name cannot be empty.';
  }
  if (value.length > 50) {
    return 'Feature name must be 50 characters or fewer.';
  }
  if (!/^[A-Za-z][A-Za-z0-9 _-]*$/.test(value)) {
    return 'Feature name must start with a letter and contain only letters, numbers, spaces, hyphens or underscores.';
  }
  return null;
}

export interface FeatureNames {
  /** Profile */
  pascal: string;
  /** profile */
  camel: string;
  /** profile */
  kebab: string;
}

export function buildFeatureNames(raw: string): FeatureNames {
  return {
    pascal: toPascalCase(raw),
    camel: toCamelCase(raw),
    kebab: toKebabCase(raw),
  };
}
