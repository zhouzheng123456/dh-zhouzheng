import type { CertRenderer, CertTemplate } from './core.js';

export interface CertGridOptions {
  show?: boolean;
  /** 横向等分数，默认 48（每格 10px） */
  cols?: number;
  snap?: boolean;
}

export interface CertEditor {
  select(key: string): void;
  setGrid(patch: CertGridOptions): void;
  refresh(): void;
  destroy(): void;
}

export declare function attachCertEditor(
  renderer: CertRenderer,
  container: HTMLElement,
  opts?: { grid?: CertGridOptions; panelHost?: HTMLElement },
): CertEditor;

export declare function openCertEditorModal(opts: {
  template?: CertTemplate;
  data?: Record<string, unknown>;
  grid?: CertGridOptions;
  /** 关闭弹框时回调最新模板 */
  onSave?: (config: CertTemplate) => void;
}): { close(): void; renderer: CertRenderer; editor: CertEditor };
