/** ColaMD Theme Development Tool. */

export * from "./models.js";
export * from "./color-utils.js";
export * from "./generator.js";
export { UrlExtractor } from "./extractors/url-extractor.js";
export { DocxExtractor } from "./extractors/docx-extractor.js";
export { PdfExtractor } from "./extractors/pdf-extractor.js";
export type { Extractor } from "./extractors/base.js";
export {
  DESIGN_SPEC_ID,
  DESIGN_SPEC_VERSION,
  LIVE_VARIABLES,
  DESIGN_TOKEN_DEFS,
  DEFAULT_LIVE_TOKENS,
  resolveLiveTokens,
  themeCssToDesignMd,
  loadThemeCssForDesign,
  parseDesignMd,
  validateDesignMd,
  isDesignMd,
  deriveSeedFromTokens,
  designMdToThemeStyle,
  DesignMdExtractor,
} from "./design-md.js";

export {
  ACADEMIC_PAPER_DEFAULTS,
  BUSINESS_REPORT_DEFAULTS,
  TECHNICAL_DOC_DEFAULTS,
  generatePrintFriendlyGrayscale,
  generateMorandiPrintPalette,
  validateDocumentStyle,
  normalizeForPrinting,
  getRecommendedPreset,
  DOCUMENT_STYLE_PRESETS,
} from "./docx-style-paradigm.js";

export type {
  DocumentStyleParadigm,
  FontStyleDefinition,
  TableCellStyle,
  PrintOptimization,
  StyleValidationIssue,
} from "./docx-style-paradigm.js";

// Platform compatibility layer — runtime probes for @bytechain.cn/colamd
// version / contract drift and the renderer API surface.
export {
  SUPPORTED_CONTRACT,
  MIN_RENDERER_VERSION,
  REQUIRED_RENDERER_API,
  getColamdCompat,
  formatColamdCompat,
} from "./compat.js";
export type { ColamdCompat, ColamdContract, CompatStatus } from "./compat.js";

// Iconify icon inlining (`:icon-<collection>:<name>:`)
export {
  DEFAULT_ICON_CACHE_DIR,
  DEFAULT_ICON_API_BASE,
  ICON_BASE_CSS,
  IconifyError,
  iconCacheDir,
  resolveIconColorFromCss,
  sanitizeIconSvg,
  colorizeIconSvg,
  resolveMarkdownIcons,
  inlineIconTokensInMarkdown,
  rasterizeIconSvgsToPng,
} from "./iconify.js";
export type { IconResolveOptions, ResolvedIcons, IconFetchImpl } from "./iconify.js";
export { parseIconToken, parseIconTokens, replaceIconTokens } from "./slides-markdown.js";
export type { IconTokenNode } from "./slides-markdown.js";

// DSH (dsh-market) plugin protocol exports — consumed by the Harness runtime.
export { apply, inject, name } from "./dsh-plugin.js";
