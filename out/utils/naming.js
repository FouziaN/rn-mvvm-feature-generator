"use strict";
/**
 * Naming helpers. Centralised so every generator and template uses
 * the same conventions — one source of truth for casing.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.toPascalCase = toPascalCase;
exports.toCamelCase = toCamelCase;
exports.toKebabCase = toKebabCase;
exports.validateFeatureName = validateFeatureName;
exports.buildFeatureNames = buildFeatureNames;
/** Strip everything that isn't [A-Za-z0-9] and collapse separators to spaces. */
function normalize(input) {
    return input
        .replace(/[^a-zA-Z0-9]+/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
}
function toPascalCase(input) {
    return normalize(input)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join('');
}
function toCamelCase(input) {
    const pascal = toPascalCase(input);
    return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}
function toKebabCase(input) {
    return normalize(input).map((w) => w.toLowerCase()).join('-');
}
/**
 * Validate a feature name. Returns null if valid, or a user-facing
 * error message if invalid. Used directly as `validateInput` in the
 * VS Code input box.
 */
function validateFeatureName(raw) {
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
function buildFeatureNames(raw) {
    return {
        pascal: toPascalCase(raw),
        camel: toCamelCase(raw),
        kebab: toKebabCase(raw),
    };
}
//# sourceMappingURL=naming.js.map