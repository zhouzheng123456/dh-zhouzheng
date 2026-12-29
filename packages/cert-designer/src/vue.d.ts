import type { DefineComponent } from 'vue';
import type { CertTemplate } from './core.js';
import type { CertGridOptions } from './editor.js';

export interface CertDesignerProps {
  template?: CertTemplate;
  data?: Record<string, unknown>;
  editable?: boolean;
  grid?: CertGridOptions;
  maxWidth?: number;
  maxHeight?: number;
  fitScreen?: boolean;
}

export declare const CertDesigner: DefineComponent<
  CertDesignerProps,
  {},
  {},
  {},
  {},
  {},
  {},
  { change: (config: CertTemplate) => void }
>;
export { CertDesigner as DhCertDesigner };
export default CertDesigner;
