"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.viewModelTestTemplate = viewModelTestTemplate;
function viewModelTestTemplate(ctx) {
    const { names, language } = ctx;
    const ext = language === 'typescript' ? 'ts' : 'js';
    const isTs = language === 'typescript';
    const contents = `import { renderHook, act, waitFor } from '@testing-library/react-native';
import { use${names.pascal}ViewModel } from './use${names.pascal}ViewModel';
import { ${names.camel}Service } from './${names.camel}Service';

jest.mock('./${names.camel}Service');

const mock${names.pascal}Service = ${names.camel}Service${isTs ? ' as jest.Mocked<typeof ' + names.camel + 'Service>' : ''};

const mock${names.pascal}Data = {
  id: '1',
  name: 'Test ${names.pascal}',
  description: 'Test description',
  createdAt: new Date().toISOString(),
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('use${names.pascal}ViewModel', () => {
  it('starts in loading state', () => {
    mock${names.pascal}Service.fetch${names.pascal}.mockResolvedValue(mock${names.pascal}Data);
    const { result } = renderHook(() => use${names.pascal}ViewModel());
    expect(result.current.state.isLoading).toBe(true);
    expect(result.current.state.data).toBeNull();
    expect(result.current.state.error).toBeNull();
  });

  it('loads data successfully', async () => {
    mock${names.pascal}Service.fetch${names.pascal}.mockResolvedValue(mock${names.pascal}Data);
    const { result } = renderHook(() => use${names.pascal}ViewModel());

    await waitFor(() => {
      expect(result.current.state.isLoading).toBe(false);
    });

    expect(result.current.state.data).toEqual(mock${names.pascal}Data);
    expect(result.current.state.error).toBeNull();
  });

  it('handles fetch error', async () => {
    mock${names.pascal}Service.fetch${names.pascal}.mockRejectedValue(new Error('Network error'));
    const { result } = renderHook(() => use${names.pascal}ViewModel());

    await waitFor(() => {
      expect(result.current.state.isLoading).toBe(false);
    });

    expect(result.current.state.error).toBe('Network error');
    expect(result.current.state.data).toBeNull();
  });

  it('refreshes data on actions.refresh()', async () => {
    mock${names.pascal}Service.fetch${names.pascal}.mockResolvedValue(mock${names.pascal}Data);
    const { result } = renderHook(() => use${names.pascal}ViewModel());

    await waitFor(() => expect(result.current.state.isLoading).toBe(false));

    await act(async () => {
      await result.current.actions.refresh();
    });

    expect(mock${names.pascal}Service.fetch${names.pascal}).toHaveBeenCalledTimes(2);
  });
});
`;
    return {
        relativePath: `use${names.pascal}ViewModel.test.${ext}`,
        contents,
    };
}
//# sourceMappingURL=viewModelTestTemplate.js.map