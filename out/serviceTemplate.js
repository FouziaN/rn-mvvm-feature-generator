"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serviceTemplate = serviceTemplate;
function serviceTemplate(ctx) {
    const { names, language } = ctx;
    const ext = language === 'typescript' ? 'ts' : 'js';
    const isTs = language === 'typescript';
    const typeImport = isTs
        ? `import type { ${names.pascal}Data } from './${names.camel}Types';\n\n`
        : '';
    const returnType = isTs ? `: Promise<${names.pascal}Data>` : '';
    const bodyReturnType = isTs ? `: Promise<${names.pascal}Data>` : '';
    const contents = `${typeImport}/**
 * Service layer for the ${names.pascal} feature.
 *
 * The service owns all side effects: HTTP calls, local storage, analytics,
 * etc. ViewModels should never touch fetch/axios directly — they call the
 * service so it can be mocked in tests and swapped for a different transport.
 */

const ENDPOINT = '/api/${names.kebab}';

async function fetch${names.pascal}()${returnType} {
  // TODO: replace with your real HTTP client (axios, ky, fetch wrapper, etc.)
  const response = await fetch(ENDPOINT);
  if (!response.ok) {
    throw new Error(\`Request failed with status \${response.status}\`);
  }
  const json = await response.json();
  return json${isTs ? ' as ' + names.pascal + 'Data' : ''};
}

async function update${names.pascal}(payload${isTs ? `: Partial<${names.pascal}Data>` : ''})${bodyReturnType} {
  const response = await fetch(ENDPOINT, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(\`Update failed with status \${response.status}\`);
  }
  const json = await response.json();
  return json${isTs ? ' as ' + names.pascal + 'Data' : ''};
}

export const ${names.camel}Service = {
  fetch${names.pascal},
  update${names.pascal},
};
`;
    return {
        relativePath: `${names.camel}Service.${ext}`,
        contents,
    };
}
//# sourceMappingURL=serviceTemplate.js.map