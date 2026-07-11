import { FeatureNames } from '../utils/naming';

export type Language = 'typescript' | 'javascript';
export type StyleStrategy = 'stylesheet' | 'inline' | 'none';

export interface TemplateContext {
  names: FeatureNames;
  language: Language;
  styleStrategy: StyleStrategy;
}

/** A single generated file: its relative path from the feature folder + its contents. */
export interface GeneratedFile {
  relativePath: string;
  contents: string;
}
