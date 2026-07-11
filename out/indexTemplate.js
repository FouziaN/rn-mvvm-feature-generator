"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.indexTemplate = indexTemplate;
function indexTemplate(ctx) {
    const { names, language } = ctx;
    const ext = language === 'typescript' ? 'ts' : 'js';
    const contents = `export { default as ${names.pascal}View } from './${names.pascal}View';
export { use${names.pascal}ViewModel } from './use${names.pascal}ViewModel';
export { ${names.camel}Service } from './${names.camel}Service';
${language === 'typescript' ? `export type { ${names.pascal}Data, ${names.pascal}Status } from './${names.camel}Types';\n` : ''}`;
    return {
        relativePath: `index.${ext}`,
        contents,
    };
}
//# sourceMappingURL=indexTemplate.js.map