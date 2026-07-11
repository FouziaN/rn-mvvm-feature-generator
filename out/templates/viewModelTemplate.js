"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.viewModelTemplate = viewModelTemplate;
function viewModelTemplate(ctx) {
    const { names, language, stateAdapter } = ctx;
    const ext = language === 'typescript' ? 'ts' : 'js';
    const builders = {
        useState: () => useStateViewModel(ctx),
        zustand: () => zustandViewModel(ctx),
        redux: () => reduxViewModel(ctx),
        'tanstack-query': () => tanstackViewModel(ctx),
        jotai: () => jotaiViewModel(ctx),
    };
    return {
        relativePath: `use${names.pascal}ViewModel.${ext}`,
        contents: builders[stateAdapter](),
    };
}
function useStateViewModel({ names, language }) {
    const isTs = language === 'typescript';
    const typeImport = isTs ? `import type { ${names.pascal}Data } from './${names.camel}Types';\n` : '';
    const stateInterface = isTs ? `
interface ${names.pascal}State {
  isLoading: boolean;
  error: string | null;
  data: ${names.pascal}Data | null;
}
` : '';
    const returnType = isTs ? `: { state: ${names.pascal}State; actions: { refresh: () => Promise<void> } }` : '';
    return `import { useCallback, useEffect, useState } from 'react';
import { ${names.camel}Service } from './${names.camel}Service';
${typeImport}${stateInterface}
export function use${names.pascal}ViewModel()${returnType} {
  const [state, setState] = useState${isTs ? `<${names.pascal}State>` : ''}({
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

  useEffect(() => { void load(); }, [load]);

  return { state, actions: { refresh: load } };
}
`;
}
function zustandViewModel({ names, language }) {
    const isTs = language === 'typescript';
    const typeImport = isTs ? `import type { ${names.pascal}Data } from './${names.camel}Types';\n` : '';
    const storeType = isTs ? `
interface ${names.pascal}Store {
  isLoading: boolean;
  error: string | null;
  data: ${names.pascal}Data | null;
  fetch${names.pascal}: () => Promise<void>;
}
` : '';
    return `import { create } from 'zustand';
import { ${names.camel}Service } from './${names.camel}Service';
${typeImport}${storeType}
const use${names.pascal}Store = create${isTs ? `<${names.pascal}Store>` : ''}((set) => ({
  isLoading: false,
  error: null,
  data: null,
  fetch${names.pascal}: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await ${names.camel}Service.fetch${names.pascal}();
      set({ isLoading: false, data });
    } catch (err${isTs ? ': unknown' : ''}) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      set({ isLoading: false, error: message });
    }
  },
}));

export function use${names.pascal}ViewModel() {
  const { isLoading, error, data, fetch${names.pascal} } = use${names.pascal}Store();
  return {
    state: { isLoading, error, data },
    actions: { refresh: fetch${names.pascal} },
  };
}
`;
}
function reduxViewModel({ names, language }) {
    const isTs = language === 'typescript';
    const typeImport = isTs ? `import type { ${names.pascal}Data } from './${names.camel}Types';\n` : '';
    const stateType = isTs ? `
interface ${names.pascal}State {
  isLoading: boolean;
  error: string | null;
  data: ${names.pascal}Data | null;
}

const initialState: ${names.pascal}State = { isLoading: false, error: null, data: null };
` : `
const initialState = { isLoading: false, error: null, data: null };
`;
    return `import { useDispatch, useSelector } from 'react-redux';
import { createSlice${isTs ? ', PayloadAction' : ''} } from '@reduxjs/toolkit';
import { useCallback } from 'react';
import { ${names.camel}Service } from './${names.camel}Service';
${typeImport}${stateType}
export const ${names.camel}Slice = createSlice({
  name: '${names.camel}',
  initialState,
  reducers: {
    setLoading(state${isTs ? ', action: PayloadAction<boolean>' : ', action'}) {
      state.isLoading = action.payload;
    },
    setData(state${isTs ? `, action: PayloadAction<${names.pascal}Data>` : ', action'}) {
      state.data = action.payload;
      state.error = null;
      state.isLoading = false;
    },
    setError(state${isTs ? ', action: PayloadAction<string>' : ', action'}) {
      state.error = action.payload;
      state.isLoading = false;
    },
  },
});

const { setLoading, setData, setError } = ${names.camel}Slice.actions;

export function use${names.pascal}ViewModel() {
  const dispatch = useDispatch();
  const state = useSelector(${isTs ? `(s: { ${names.camel}: ${names.pascal}State })` : '(s)'} => s.${names.camel});

  const refresh = useCallback(async () => {
    dispatch(setLoading(true));
    try {
      const data = await ${names.camel}Service.fetch${names.pascal}();
      dispatch(setData(data));
    } catch (err${isTs ? ': unknown' : ''}) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      dispatch(setError(message));
    }
  }, [dispatch]);

  return { state, actions: { refresh } };
}
`;
}
function tanstackViewModel({ names, language }) {
    const isTs = language === 'typescript';
    const typeImport = isTs ? `import type { ${names.pascal}Data } from './${names.camel}Types';\n` : '';
    return `import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ${names.camel}Service } from './${names.camel}Service';
${typeImport}
const QUERY_KEY = ['${names.camel}']${isTs ? ' as const' : ''};

export function use${names.pascal}ViewModel() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery${isTs ? `<${names.pascal}Data>` : ''}({
    queryKey: QUERY_KEY,
    queryFn: () => ${names.camel}Service.fetch${names.pascal}(),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });

  return {
    state: {
      data: data ?? null,
      isLoading,
      error: error ? (error instanceof Error ? error.message : 'Unknown error') : null,
    },
    actions: { refresh },
  };
}
`;
}
function jotaiViewModel({ names, language }) {
    const isTs = language === 'typescript';
    const typeImport = isTs ? `import type { ${names.pascal}Data } from './${names.camel}Types';\n` : '';
    const atomType = isTs ? `<${names.pascal}Data | null>` : '';
    const loadingType = isTs ? '<boolean>' : '';
    const errorType = isTs ? '<string | null>' : '';
    return `import { atom, useAtom } from 'jotai';
import { useCallback } from 'react';
import { ${names.camel}Service } from './${names.camel}Service';
${typeImport}
const ${names.camel}DataAtom = atom${atomType}(null);
const ${names.camel}LoadingAtom = atom${loadingType}(false);
const ${names.camel}ErrorAtom = atom${errorType}(null);

export function use${names.pascal}ViewModel() {
  const [data, setData] = useAtom(${names.camel}DataAtom);
  const [isLoading, setLoading] = useAtom(${names.camel}LoadingAtom);
  const [error, setError] = useAtom(${names.camel}ErrorAtom);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await ${names.camel}Service.fetch${names.pascal}();
      setData(result);
    } catch (err${isTs ? ': unknown' : ''}) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [setData, setError, setLoading]);

  return {
    state: { isLoading, error, data },
    actions: { refresh },
  };
}
`;
}
//# sourceMappingURL=viewModelTemplate.js.map