"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.viewTemplate = viewTemplate;
function viewTemplate(ctx) {
    const { names, language, styleStrategy } = ctx;
    const ext = language === 'typescript' ? 'tsx' : 'jsx';
    const isTs = language === 'typescript';
    const importsBlock = buildImports(styleStrategy);
    const propsBlock = isTs ? buildPropsInterface(names.pascal) : '';
    const componentSignature = isTs
        ? `const ${names.pascal}View: React.FC<${names.pascal}ViewProps> = () => {`
        : `const ${names.pascal}View = () => {`;
    const stylesBlock = buildStyles(styleStrategy);
    const rootStyle = buildRootStyleAttr(styleStrategy);
    const titleStyle = buildTitleStyleAttr(styleStrategy);
    const contents = `${importsBlock}
import { use${names.pascal}ViewModel } from './use${names.pascal}ViewModel';
${propsBlock}
${componentSignature}
  const { state, actions } = use${names.pascal}ViewModel();

  if (state.isLoading) {
    return (
      <View${rootStyle}>
        <ActivityIndicator />
      </View>
    );
  }

  if (state.error) {
    return (
      <View${rootStyle}>
        <Text${titleStyle}>Something went wrong</Text>
        <Text>{state.error}</Text>
      </View>
    );
  }

  return (
    <View${rootStyle}>
      <Text${titleStyle}>${names.pascal}</Text>
      {state.data ? (
        <Text>{JSON.stringify(state.data, null, 2)}</Text>
      ) : (
        <Text>No data yet.</Text>
      )}
      <Button title="Reload" onPress={actions.refresh} />
    </View>
  );
};
${stylesBlock}
export default ${names.pascal}View;
`;
    return {
        relativePath: `${names.pascal}View.${ext}`,
        contents,
    };
}
function buildImports(style) {
    const rnImports = ['View', 'Text', 'Button', 'ActivityIndicator'];
    if (style === 'stylesheet') {
        rnImports.push('StyleSheet');
    }
    return `import React from 'react';
import { ${rnImports.join(', ')} } from 'react-native';`;
}
function buildPropsInterface(pascal) {
    return `
export interface ${pascal}ViewProps {
  // Add any props your screen needs to receive from navigation or parents here.
}
`;
}
function buildStyles(style) {
    if (style !== 'stylesheet') {
        return '';
    }
    return `
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
});
`;
}
function buildRootStyleAttr(style) {
    switch (style) {
        case 'stylesheet':
            return ' style={styles.container}';
        case 'inline':
            return ' style={{ flex: 1, padding: 16, gap: 12 }}';
        case 'none':
        default:
            return '';
    }
}
function buildTitleStyleAttr(style) {
    switch (style) {
        case 'stylesheet':
            return ' style={styles.title}';
        case 'inline':
            return " style={{ fontSize: 20, fontWeight: '600' }}";
        case 'none':
        default:
            return '';
    }
}
//# sourceMappingURL=viewTemplate.js.map