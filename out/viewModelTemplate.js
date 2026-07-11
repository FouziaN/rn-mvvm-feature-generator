"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.viewModelTemplate = viewModelTemplate;
function viewModelTemplate(ctx) {
    const { names, language } = ctx;
    const ext = language === 'typescript' ? 'ts' : 'js';
    const isTs = language === 'typescript';
    const typeImports = isTs
        ? `import type { ${names.pascal}Data } from './${names.camel}Types';\n`
        : '';
    const stateType = isTs
        ? `
interface ${names.pascal}State {
  isLoading: boolean;
  error: string | null;
  data: ${names.pascal}Data | null;
}

interface ${names.pascal}Actions {
  refresh: () => Promise<void>;
}

export interface Use${names.pascal}ViewModelResult {
  state: ${names.pascal}State;
  actions: ${names.pascal}Actions;
}
`
        : '';
    const hookSignature = isTs
        ? `export function use${names.pascal}ViewModel(): Use${names.pascal}ViewModelResult {`
        : `export function use${names.pascal}ViewModel() {`;
    const initialStateType = isTs ? `<${names.pascal}State>` : '';
    const contents = `import { useCallback, useEffect, useState } from 'react';
import { ${names.camel}Service } from './${names.camel}Service';
${typeImports}${stateType}
${hookSignature}
  const [state, setState] = useState${initialStateType}({
    isLoading: true,
    error: null,
    data: null,
  });

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await ${names.camel}Service.fetch${names.pascal}();
      setState({ isLoading: false, error: null, data });
    } catch (err${isTs ? ': unknown' : ''}) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setState({ isLoading: false, error: message, data: null });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    state,
    actions: {
      refresh: load,
    },
  };
}
`;
    return {
        relativePath: `use${names.pascal}ViewModel.${ext}`,
        contents,
    };
}
//# sourceMappingURL=viewModelTemplate.js.map