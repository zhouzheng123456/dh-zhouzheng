import type { CertRenderer, CertRendererOptions, CertTemplate } from './core.js';
import type { CertGridOptions } from './editor.js';

export * from './core.js';
export * from './editor.js';

export interface CertDesignerOptions extends CertRendererOptions {
  /** false 纯预览；true 证书左上角有「编辑模板」按钮 */
  editable?: boolean;
  grid?: CertGridOptions;
}

export interface CertDesigner extends CertRenderer {
  openEditor(): void;
}

export declare function createCertDesigner(container: HTMLElement, opts?: CertDesignerOptions): CertDesigner;
