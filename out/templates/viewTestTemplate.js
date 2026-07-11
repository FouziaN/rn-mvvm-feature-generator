"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.viewTestTemplate = viewTestTemplate;
function viewTestTemplate(ctx) {
    const { names, language } = ctx;
    const ext = language === 'typescript' ? 'tsx' : 'jsx';
    const isTs = language === 'typescript';
    const mockType = isTs ? `: jest.Mocked<ReturnType<typeof use${names.pascal}ViewModel>>` : '';
    const contents = `import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import ${names.pascal}View from './${names.pascal}View';
import { use${names.pascal}ViewModel } from './use${names.pascal}ViewModel';

jest.mock('./use${names.pascal}ViewModel');

const mockUse${names.pascal}ViewModel = use${names.pascal}ViewModel${isTs ? ' as jest.MockedFunction<typeof use' + names.pascal + 'ViewModel>' : ''};

const baseMock${mockType} = {
  state: { isLoading: false, error: null, data: null },
  actions: { refresh: jest.fn() },
};

beforeEach(() => {
  jest.clearAllMocks();
  mockUse${names.pascal}ViewModel.mockReturnValue(baseMock);
});

describe('${names.pascal}View', () => {
  it('renders the feature title', () => {
    render(<${names.pascal}View />);
    expect(screen.getByText('${names.pascal}')).toBeTruthy();
  });

  it('shows activity indicator while loading', () => {
    mockUse${names.pascal}ViewModel.mockReturnValue({
      ...baseMock,
      state: { ...baseMock.state, isLoading: true },
    });
    render(<${names.pascal}View />);
    expect(screen.getByTestId('activity-indicator')).toBeTruthy();
  });

  it('shows error message on failure', () => {
    mockUse${names.pascal}ViewModel.mockReturnValue({
      ...baseMock,
      state: { ...baseMock.state, error: 'Something went wrong' },
    });
    render(<${names.pascal}View />);
    expect(screen.getByText('Something went wrong')).toBeTruthy();
  });

  it('calls refresh when Reload button is pressed', () => {
    const refresh = jest.fn();
    mockUse${names.pascal}ViewModel.mockReturnValue({
      ...baseMock,
      actions: { refresh },
    });
    render(<${names.pascal}View />);
    fireEvent.press(screen.getByText('Reload'));
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
`;
    return {
        relativePath: `${names.pascal}View.test.${ext}`,
        contents,
    };
}
//# sourceMappingURL=viewTestTemplate.js.map