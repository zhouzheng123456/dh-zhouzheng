export declare const SCHEMA_VERSION: 1;
/** 坐标系固定 480×683（背景图 3840×5464 的 1/8），模板 JSON 不带 width/height */
export declare const TEMPLATE_WIDTH: 480;
export declare const TEMPLATE_HEIGHT: 683;

export interface CertGroupLine {
  prefix?: string;
  bind?: string;
  value?: string;
}

export interface CertField {
  key: string;
  label?: string;
  type?: 'text' | 'image' | 'group';
  bind?: string;
  prefix?: string;
  suffix?: string;
  value?: string;
  /** type:'group' 时的多行内容，整体定位 */
  lines?: CertGroupLine[];
  x: number;
  y: number;
  width?: number;
  height?: number;
  fontSize?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  weight?: number;
  fontFamily?: string;
  lineHeight?: number;
  visible?: boolean;
  hideWhenEmpty?: boolean;
  visibleWhen?: string;
  objectFit?: 'contain' | 'cover' | 'fill';
  borderRadius?: number;
  opacity?: number;
}

export interface CertTemplate {
  schemaVersion: number;
  background?: string;
  backgroundImage?: string;
  fields: CertField[];
}

export interface CertRendererOptions {
  template?: CertTemplate;
  data?: Record<string, unknown>;
  maxWidth?: number;
  maxHeight?: number;
  fitViewport?: boolean;
  viewportMargin?: number;
  autoFit?: boolean;
  onChange?: (config: CertTemplate) => void;
}

export interface CertRenderer {
  setData(data: Record<string, unknown>): void;
  getConfig(): CertTemplate;
  setConfig(config: CertTemplate): void;
  fit(maxWidth?: number, maxHeight?: number): void;
  stage: HTMLElement;
  stageWrap: HTMLElement;
  renderField(field: CertField): void;
  renderAll(): void;
  setBackground(url: string): void;
  destroy(): void;
}

export declare const DEFAULT_TEMPLATE: CertTemplate;
export declare function migrateTemplate(template?: Partial<CertTemplate>): CertTemplate;
export declare function fieldText(field: CertField): string;
export declare function isFieldVisible(field: CertField): boolean;
export declare function createCertRenderer(container: HTMLElement, opts?: CertRendererOptions): CertRenderer;
