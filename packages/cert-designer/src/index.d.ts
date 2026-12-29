import type { CertRenderer, CertRendererOptions, CertTemplate } from './core.js';
import type { CertGridOptions } from './editor.js';

export * from './core.js';
export * from './editor.js';

export interface CertDesignerOptions extends CertRendererOptions {
  /** false 纯预览；true 点击证书画布编辑模板 */
  editable?: boolean;
  grid?: CertGridOptions;
}

export interface CertDesigner extends CertRenderer {
  openEditor(): void;
}

export declare function createCertDesigner(container: HTMLElement, opts?: CertDesignerOptions): CertDesigner;
export { createCertDesigner as DhCreateCertDesigner };
