"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.typesTemplate = typesTemplate;
function typesTemplate(ctx) {
    const { names, language } = ctx;
    // For JavaScript projects we emit a JSDoc-typed file so editors still get
    // autocompletion. This keeps the feature structure consistent.
    if (language === 'javascript') {
        const contents = `/**
 * @typedef {Object} ${names.pascal}Data
 * @property {string} id
 * @property {string} name
 * @property {string} [description]
 * @property {string} createdAt
 */

// This file intentionally exports nothing at runtime; it exists to
// document the shape of ${names.pascal} data consumed by the view/viewmodel.
export {};
`;
        return {
            relativePath: `${names.camel}Types.js`,
            contents,
        };
    }
    const contents = `/**
 * Shared types for the ${names.pascal} feature.
 *
 * Keep these narrow and feature-local. Types that are used by other
 * features should live in a shared module (e.g. src/types) instead.
 */

export interface ${names.pascal}Data {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export type ${names.pascal}Status = 'idle' | 'loading' | 'success' | 'error';
`;
    return {
        relativePath: `${names.camel}Types.ts`,
        contents,
    };
}
//# sourceMappingURL=typesTemplate.js.map