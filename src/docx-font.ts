/**
 * Word（DOCX）导出的统一字体解析模块（对齐 ColaMD-extend `docx-export.ts` /
 * `docx-style.ts` 的双槽字体策略，并适配纯 Node 无 DOM 的同步导出路径）。
 *
 * 设计原则与优先级：
 * 1. Word 只认具体字体名，且按 `w:ascii`/`w:hAnsi`（拉丁）与 `w:eastAsia`（中日韩）
 *    分槽取字。CSS 的 `var()`、`local()` 别名、`@font-face` 虚拟别名与 generic
 *    关键字不能直接写进 `w:rFonts`。
 * 2. 单条字体栈内严格尊重原始回退顺序：西文槽取第一个非 CJK 具体字体（栈里只有
 *    中文字体时才用首字族兜底）；中文槽取第一个 CJK 具体字体，找不到时回退到
 *    平台默认中文字体——绝不把 `Georgia`/`Segoe UI` 这类纯西文字体塞进 eastAsia。
 * 3. 跨平台差异集中在「平台默认字体表」收口：系统伪字族（`-apple-system` 等）、
 *    generic 关键字（`sans-serif`/`monospace`/`serif` 等）、`fangsong` 裸关键字、
 *    非本机系统自带等宽字体（如 Windows 上的 `Menlo`）统一映射为当前平台的
 *    实体字体，避免 Word 随机替换为宋体或 Calibri。
 * 4. 特殊符号（勾选框、箭头、数学运算符等）与全角标点不依赖正文字体偶然包含的
 *    字形：前者拆到平台符号字体 run，后者加 `w:hint="eastAsia"` 交给中文字体槽。
 */

export interface DocxFont {
  /** 西文（拉丁）字体，对应 `w:ascii` / `w:hAnsi` / `w:cs`。 */
  ascii: string;
  /** 中日韩字体，对应 `w:eastAsia`。 */
  eastAsia: string;
}

/** 平台级默认字体表：所有跨平台回退的唯一来源。 */
export interface PlatformFontProfile {
  /** 无衬线西文默认。 */
  sans: string;
  /** 衬线西文默认。 */
  serif: string;
  /** 等宽西文默认。 */
  mono: string;
  /** 中文（eastAsia 槽）默认。 */
  cjk: string;
  /** 特殊符号（项目符号、勾选框、数学符号）默认。 */
  symbol: string;
}

/** 纯 local() 的 @font-face 别名表：key 为小写别名族名，value 为展开后的 local() 候选。 */
export type FontAliasMap = ReadonlyMap<string, readonly string[]>;

export interface ResolveDocxFontOptions {
  /** 等宽上下文（代码块/行内代码）：缺省西文字体回退到平台等宽而非正文比例字体。 */
  mono?: boolean;
  /** CSS `@font-face` 中纯 local() 定义的别名映射。 */
  aliases?: FontAliasMap;
  /** 目标操作系统平台（默认 `process.platform`，测试可显式指定 win32/darwin/linux）。 */
  platform?: string;
}

const GENERIC_FONT_FAMILIES = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "emoji",
  "math",
  "inherit",
  "initial",
  "unset",
  "revert",
]);

// 只认真正的 CJK 字族名：区域后缀按整词匹配（SC/TC/JP/KR/GB 等），避免把
// Chakra Petch / PinkScript 之类拉丁字族里的 sc/tc 子串误判成中文字体。
const CJK_FONT_RE =
  /(?:\b(?:sc|tc|hk|jp|kr|cjk|gb)\b|simsun|nsimsun|simhei|simkai|fangsong|kaiti|yahei|dengxian|jhenghei|mingliu|pmingliu|youyuan|stkaiti|stsong|stheiti|stxihei|stfangsong|songti|heiti|pingfang|hiragino|yuanti|weibei|wawati|lantinghei|hannotate|hanzipen|xingkai|baoli|libian|source[- ]han|noto (?:sans|serif) (?:sc|tc|hk|jp|kr|cjk)|noto sans mono cjk|lxgw|wenkai|yozai|sarasa|klee|fandol|wenquanyi|alimama|fangyuan|zcool|harmonyos|mi sans|oppo ?sans|vivo ?sans|smiley sans|meiryo|yu gothic|ms gothic|malgun|batang|gulim|dotum|宋|黑|楷|仿宋|雅黑|等线|华文|方正|思源|站酷)/i;

/** 判断字体族名是否属于中日韩字族。 */
export function isCjkFontFamily(family: string): boolean {
  return CJK_FONT_RE.test(family);
}

/**
 * 系统自带等宽字体与原生平台的绑定：Windows 不自带 Menlo，Linux 默认不带
 * Consolas。仅对这几个 OS 内建等宽字体做本机过滤（不动主题显式指定的正文字体），
 * 让 BASE_CSS 的 `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
 * 在 Windows/macOS/Linux 分别落到 Consolas/Menlo/DejaVu Sans Mono（与上游探针一致）。
 */
const MONO_BUILTIN_PLATFORM: Readonly<Record<string, string>> = {
  menlo: "darwin",
  consolas: "win32",
  "dejavu sans mono": "linux",
};

/** 不暴露给 Word 字体菜单的内部字体名（即使本机存在也不写进 DOCX）。 */
const INTERNAL_ONLY_FAMILIES = new Set(["sfmono-regular", ".sf ns mono", ".sf ns text", ".sf ns display"]);

/**
 * 各平台原生字体替代表（key 为小写字体族名）：把其他 OS 专有字体或非本机
 * 系统字族映射到当前平台语义、样式最接近的原生字体。未命中的第三方主题字体
 * （如 Inter / JetBrains Mono）保持原名，由 Word 与 fontTable 的 altName 兜底。
 */
const PLATFORM_FONT_SUBSTITUTES: Readonly<Record<"win32" | "darwin" | "linux", Readonly<Record<string, string>>>> = {
  win32: {
    "helvetica neue": "Arial",
    helvetica: "Arial",
    "sf pro text": "Segoe UI",
    "sf pro display": "Segoe UI",
    "sf pro": "Segoe UI",
    "sf mono": "Consolas",
    "san francisco": "Segoe UI",
    menlo: "Consolas",
    monaco: "Consolas",
    "pingfang sc": "Microsoft YaHei",
    "pingfang hk": "Microsoft YaHei",
    "songti sc": "SimSun",
    "heiti sc": "Microsoft YaHei",
    heiti: "Microsoft YaHei",
    "hiragino sans gb": "Microsoft YaHei",
    stheiti: "Microsoft YaHei",
    stxihei: "Microsoft YaHei",
    stsong: "SimSun",
    stfangsong: "FangSong",
    stkaiti: "KaiTi",
    "apple symbols": "Segoe UI Symbol",
    "apple sd gothic neo": "Malgun Gothic",
    "hiragino sans": "Yu Gothic",
    "hiragino mincho pron": "Yu Mincho",
    "liberation sans": "Arial",
    "liberation serif": "Times New Roman",
    "liberation mono": "Courier New",
    "dejavu sans": "Segoe UI",
    "dejavu serif": "Times New Roman",
    "dejavu sans mono": "Consolas",
    ubuntu: "Segoe UI",
  },
  darwin: {
    "segoe ui": "Helvetica Neue",
    "segoe ui symbol": "Apple Symbols",
    calibri: "Helvetica Neue",
    cambria: "Times New Roman",
    consolas: "Menlo",
    "sf pro text": "Helvetica Neue",
    "sf pro display": "Helvetica Neue",
    "sf pro": "Helvetica Neue",
    "sf mono": "Menlo",
    "san francisco": "Helvetica Neue",
    "microsoft yahei": "PingFang SC",
    heiti: "PingFang SC",
    simsun: "Songti SC",
    nsimsun: "Songti SC",
    simhei: "PingFang SC",
    dengxian: "PingFang SC",
    fangsong: "STFangsong",
    kaiti: "Kaiti SC",
    "microsoft jhenghei": "PingFang SC",
    pmingliu: "Songti SC",
    mingliu: "Songti SC",
    "yu gothic": "Hiragino Sans",
    "ms gothic": "Hiragino Sans",
    "yu mincho": "Hiragino Mincho ProN",
    "ms mincho": "Hiragino Mincho ProN",
    "malgun gothic": "Apple SD Gothic Neo",
    batang: "Apple SD Gothic Neo",
    gulim: "Apple SD Gothic Neo",
    "liberation sans": "Helvetica Neue",
    "liberation serif": "Times New Roman",
    "liberation mono": "Menlo",
    "dejavu sans": "Helvetica Neue",
    "dejavu serif": "Times New Roman",
    "dejavu sans mono": "Menlo",
    ubuntu: "Helvetica Neue",
  },
  linux: {
    "segoe ui": "Noto Sans",
    "segoe ui symbol": "DejaVu Sans",
    calibri: "Noto Sans",
    cambria: "Liberation Serif",
    consolas: "DejaVu Sans Mono",
    menlo: "DejaVu Sans Mono",
    monaco: "DejaVu Sans Mono",
    "sf mono": "DejaVu Sans Mono",
    "sf pro text": "Noto Sans",
    "sf pro display": "Noto Sans",
    helvetica: "Liberation Sans",
    "helvetica neue": "Liberation Sans",
    arial: "Liberation Sans",
    "times new roman": "Liberation Serif",
    georgia: "Liberation Serif",
    "courier new": "Liberation Mono",
    "microsoft yahei": "Noto Sans CJK SC",
    simsun: "Noto Serif CJK SC",
    nsimsun: "Noto Serif CJK SC",
    simhei: "Noto Sans CJK SC",
    dengxian: "Noto Sans CJK SC",
    fangsong: "Noto Serif CJK SC",
    kaiti: "Noto Serif CJK SC",
    "kaiti sc": "Noto Serif CJK SC",
    stkaiti: "Noto Serif CJK SC",
    "pingfang sc": "Noto Sans CJK SC",
    "pingfang hk": "Noto Sans CJK SC",
    "songti sc": "Noto Serif CJK SC",
    heiti: "Noto Sans CJK SC",
    "heiti sc": "Noto Sans CJK SC",
    "microsoft jhenghei": "Noto Sans CJK SC",
    pmingliu: "Noto Serif CJK SC",
    "yu gothic": "Noto Sans CJK JP",
    "hiragino sans": "Noto Sans CJK JP",
    "malgun gothic": "Noto Sans CJK KR",
    "apple sd gothic neo": "Noto Sans CJK KR",
    "apple symbols": "DejaVu Sans",
  },
};

function platformFontKey(platform: string): "win32" | "darwin" | "linux" {
  if (platform === "win32") return "win32";
  if (platform === "darwin") return "darwin";
  return "linux";
}

/** 把字体族名映射为指定平台语义最接近的原生字体（本机已有或保持原样）。 */
function substitutePlatformFont(family: string, platform: string): string {
  return PLATFORM_FONT_SUBSTITUTES[platformFontKey(platform)][family.toLowerCase()] ?? family;
}

/** 取当前平台的默认字体配置。 */
export function platformFontProfile(platform: string = process.platform): PlatformFontProfile {
  if (platform === "darwin") {
    return { sans: "Helvetica Neue", serif: "Times New Roman", mono: "Menlo", cjk: "PingFang SC", symbol: "Apple Symbols" };
  }
  if (platform === "win32") {
    return { sans: "Segoe UI", serif: "Times New Roman", mono: "Consolas", cjk: "Microsoft YaHei", symbol: "Segoe UI Symbol" };
  }
  return { sans: "Noto Sans", serif: "Liberation Serif", mono: "DejaVu Sans Mono", cjk: "Noto Sans CJK SC", symbol: "DejaVu Sans" };
}

/** 平台默认正文双槽字体。 */
export function defaultBodyDocxFont(platform?: string): DocxFont {
  const profile = platformFontProfile(platform);
  return { ascii: profile.sans, eastAsia: profile.cjk };
}

/** 平台默认代码双槽字体（西文等宽 + 中文黑体回退）。 */
export function defaultMonoDocxFont(platform?: string): DocxFont {
  const profile = platformFontProfile(platform);
  return { ascii: profile.mono, eastAsia: profile.cjk };
}

/** 平台符号字体名（用于勾选框、几何图形、箭头与数学符号 run）。 */
export function symbolFontFamily(platform: string = process.platform): string {
  return platformFontProfile(platform).symbol;
}

/** 按顶层逗号拆分字体栈（忽略引号内与括号内的逗号）。 */
function splitFontList(stack: string): string[] {
  const parts: string[] = [];
  let current = "";
  let quote = "";
  let depth = 0;
  for (let i = 0; i < stack.length; i += 1) {
    const ch = stack[i] ?? "";
    if (quote !== "") {
      current += ch;
      if (ch === quote && stack[i - 1] !== "\\") quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === "(") depth += 1;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts;
}

/** 去掉字族两侧成对引号，并返回是否原本带引号（决定 generic 关键字能否按具体字体处理）。 */
function unquoteFamily(raw: string): { family: string; quoted: boolean } {
  const trimmed = raw.trim();
  const quoted =
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2);
  const family = (quoted ? trimmed.slice(1, -1) : trimmed).trim();
  return { family, quoted };
}

/** CSS 里常见的连字符形式思源/Noto 字族（如 source-han-sans-sc）归一为空格分隔的 Word 族名。 */
function canonicalWordFamilyName(family: string): string {
  if (/^(?:source|noto)(?:[-_][a-z0-9]+)+$/i.test(family)) {
    return family.replace(/[-_]+/g, " ").trim();
  }
  return family;
}

// 词尾 TC 标记（如 "Heiti TC" / "PingFang TC" / "noto-serif-tc"）。
// Windows 系统字库没有任何以 TC 命名的字族（繁中标准为 Microsoft JhengHei / PMingLiU）；
// macOS 原生标准字库仅保证 PingFang TC，Heiti TC 属于旧版遗留字体，LXGW WenKai TC、
// Noto * TC、Source Han * TC 均为第三方字族，两端系统默认均未安装。
const TC_REGION_SUFFIX_RE = /(?:^|[\s_-])tc$/i;
const MACOS_NATIVE_TC_FAMILIES: ReadonlySet<string> = new Set(["pingfang tc"]);

/**
 * 把 CSS 字体栈展开为有序的具体实体字体候选列表（保持原栈顺序、按小写去重）。
 * 规则与 ColaMD-extend `expandFontCandidates` 对齐：
 * - 纯 local() 的 @font-face 别名递归展开（Word 不读 @font-face，虚拟别名无效）；
 * - 裸 `fangsong` 是 CSS 通用关键字，映射为 Windows 实体字族 `FangSong`；
 * - 带引号的 `"Fangsong"` 视为字体名保留，未加引号的其它 generic 关键字跳过；
 * - 系统伪字族（`-apple-system`/`BlinkMacSystemFont`/`ui-*`）不写入 Word；
 * - 非本机 OS 原生支持的 `TC` 区域后缀字族映射为当前平台默认中文字体（macOS 保留原生 `PingFang TC`）；
 * - 非本机 OS 自带等宽字体与内部字体名跳过，交由后续候选或平台默认接管。
 */
export function concreteDocxFontFamilies(
  stack: string,
  aliases: FontAliasMap = new Map(),
  platform: string = process.platform
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (name: string): void => {
    const key = name.toLowerCase();
    if (name === "" || seen.has(key)) return;
    seen.add(key);
    out.push(name);
  };

  const walk = (text: string, depth: number): void => {
    for (const raw of splitFontList(text)) {
      const { family: rawFamily, quoted } = unquoteFamily(raw);
      if (rawFamily === "") continue;
      const lowerRaw = rawFamily.toLowerCase();
      if (!quoted && lowerRaw === "fangsong") {
        add(substitutePlatformFont("FangSong", platform));
        continue;
      }
      if (!quoted && GENERIC_FONT_FAMILIES.has(lowerRaw)) continue;
      if (lowerRaw.startsWith("-") || lowerRaw.startsWith("ui-") || lowerRaw === "blinkmacsystemfont") continue;
      if (INTERNAL_ONLY_FAMILIES.has(lowerRaw)) continue;

      let canonical = canonicalWordFamilyName(rawFamily);
      const lowerCanonicalRaw = canonical.toLowerCase();
      if (
        TC_REGION_SUFFIX_RE.test(canonical) &&
        !(platform === "darwin" && MACOS_NATIVE_TC_FAMILIES.has(lowerCanonicalRaw))
      ) {
        canonical = platformFontProfile(platform).cjk;
      }
      canonical = substitutePlatformFont(canonical, platform);
      const lowerCanonical = canonical.toLowerCase();
      if (MONO_BUILTIN_PLATFORM[lowerCanonical] !== undefined && MONO_BUILTIN_PLATFORM[lowerCanonical] !== platform) {
        continue;
      }

      const locals = depth < 3 ? aliases.get(lowerCanonical) : undefined;
      if (locals !== undefined && locals.length > 0) {
        walk(locals.map((local) => `"${local.replace(/["\\]/g, "")}"`).join(", "), depth + 1);
      } else {
        add(canonical);
      }
    }
  };

  walk(stack, 0);
  return out;
}

/**
 * 从一条 `font-family` CSS 栈解析 Word 双槽字体（所有块级/行内样式共用的唯一入口）。
 *
 * 匹配优先级：
 * - `ascii`：展开后的第一个非 CJK 具体字体 → 栈首具体字体（全为 CJK 时）→
 *   平台默认（mono 取等宽字体；原栈含未加引号 `serif` 取衬线默认；其余取无衬线默认）。
 * - `eastAsia`：展开后的第一个 CJK 具体字体 → 平台默认中文字体。
 *   找不到 CJK 时不再复用 `concrete[0]` 或西文 fallback，避免中文字形被塞进西文字体槽。
 * - `value` 为空（CSS 未声明 `font-family`）时原样返回 `fallback`，模拟继承。
 */
export function resolveDocxFont(
  value: string | undefined,
  fallback: DocxFont,
  options: ResolveDocxFontOptions = {}
): DocxFont {
  if (value === undefined || value.trim() === "") return { ...fallback };
  const platform = options.platform ?? process.platform;
  const profile = platformFontProfile(platform);
  const families = concreteDocxFontFamilies(value, options.aliases, platform);

  const prefersSerif = splitFontList(value).some((raw) => {
    const { family, quoted } = unquoteFamily(raw);
    return !quoted && family.toLowerCase() === "serif";
  });
  const fallbackAscii = options.mono === true ? profile.mono : prefersSerif ? profile.serif : profile.sans;

  const ascii = families.find((family) => !isCjkFontFamily(family)) ?? families[0] ?? fallbackAscii;
  const eastAsia = families.find(isCjkFontFamily) ?? profile.cjk;
  return { ascii, eastAsia };
}

/**
 * 从 `@font-face` 声明里提取纯 `local()` 别名（不含 `url()` 的规则不展开——带 url()
 * 的 webfont 在浏览器里可直接下载渲染，且 Word 安装版可能存在同名实体字体，
 * 与 ColaMD-extend `localAliasFaces` 的取舍一致）。
 */
export function localFontFaceAlias(
  fontFamily: string | undefined,
  src: string | undefined
): readonly [string, string[]] | undefined {
  if (!fontFamily || !src || !/\blocal\s*\(/i.test(src) || /\burl\s*\(/i.test(src)) return undefined;
  const alias = unquoteFamily(fontFamily).family;
  if (alias === "") return undefined;
  const locals: string[] = [];
  for (const match of src.matchAll(/\blocal\(\s*([^)]+?)\s*\)/gi)) {
    const name = unquoteFamily(match[1] ?? "").family;
    if (name !== "" && name.toLowerCase() !== alias.toLowerCase()) locals.push(name);
  }
  if (locals.length === 0) return undefined;
  return [alias.toLowerCase(), locals];
}

/**
 * 跨平台字体替换备用名（写入 `fontTable.xml` 的 `<w:altName>`）：当打开文档的
 * 操作系统未安装原字体时，Word 优先用 altName 替代，减少 Mac 宋体类落到西文默认体、
 * Windows 雅黑落到日文字体之类的版式漂移。
 */
const CROSS_PLATFORM_ALT_NAMES: Readonly<Record<string, string>> = {
  "pingfang sc": "Microsoft YaHei",
  "pingfang tc": "Microsoft YaHei",
  "pingfang hk": "Microsoft YaHei",
  "microsoft yahei": "PingFang SC",
  "microsoft jhenghei": "PingFang SC",
  dengxian: "PingFang SC",
  "songti sc": "SimSun",
  "stsong": "SimSun",
  "simsun": "Songti SC",
  "noto sans sc": "Microsoft YaHei",
  "noto sans cjk sc": "Microsoft YaHei",
  "noto serif sc": "SimSun",
  "noto serif cjk sc": "Songti SC",
  "source han sans sc": "Microsoft YaHei",
  "source han serif sc": "SimSun",
  "heiti sc": "Microsoft YaHei",
  heiti: "Microsoft YaHei",
  "stheiti": "SimHei",
  "simhei": "PingFang SC",
  "hiragino sans gb": "Microsoft YaHei",
  "kaiti sc": "KaiTi",
  "stkaiti": "KaiTi",
  kaiti: "Kaiti SC",
  fangsong: "STFangsong",
  stfangsong: "FangSong",
  menlo: "Consolas",
  consolas: "Menlo",
  monaco: "Consolas",
  "helvetica neue": "Arial",
  "sf pro text": "Segoe UI",
  "sf pro display": "Segoe UI",
  "sf mono": "Consolas",
  calibri: "Helvetica Neue",
  cambria: "Times New Roman",
  "segoe ui": "Helvetica Neue",
  "segoe ui symbol": "Apple Symbols",
  "apple symbols": "Segoe UI Symbol",
  "liberation sans": "Arial",
  "liberation serif": "Times New Roman",
  "liberation mono": "Courier New",
  "dejavu sans": "Segoe UI",
  "dejavu serif": "Times New Roman",
  "dejavu sans mono": "Consolas",
};

/** 返回指定字体的跨平台备用字体名（无已知映射时返回 undefined）。 */
export function crossPlatformFontAltName(family: string): string | undefined {
  const alt = CROSS_PLATFORM_ALT_NAMES[family.trim().toLowerCase()];
  if (alt === undefined || alt.toLowerCase() === family.trim().toLowerCase()) return undefined;
  return alt;
}

// ═══════════════════════════════════════════════════════════
// 特殊字符与东亚标点适配（供 dsh-office 拆 run 使用）
// ═══════════════════════════════════════════════════════════

/**
 * 正文字体（尤其拉丁展示字体如 Chakra Petch / DM Serif Display）经常缺字形的符号区间：
 * 箭头、数学运算符、制表/技术符号、几何图形（■□○●）、杂项符号（☑☐★）、装饰符号（✓✔）。
 * 普通拉丁字母/数字、常用标点、CJK 汉字不在其中，继续走主题字体，保证版面字体统一。
 */
function isSymbolCodePoint(cp: number): boolean {
  return (
    (cp >= 0x2190 && cp <= 0x23ff) ||
    (cp >= 0x25a0 && cp <= 0x25ff) ||
    (cp >= 0x2600 && cp <= 0x27bf) ||
    (cp >= 0x2b00 && cp <= 0x2bff) ||
    cp === 0xfe0f
  );
}

/**
 * 把一行文本拆成「正文字体段」与「符号字体段」交替的片段列表。
 * 片段不跨 `\n`（换行由调用方转成 `<w:br/>`），连续同类字符合并为一个片段，避免 run 碎片化。
 */
export function splitSymbolFontSegments(text: string): Array<{ text: string; symbol: boolean }> {
  const out: Array<{ text: string; symbol: boolean }> = [];
  for (const ch of text) {
    const symbol = isSymbolCodePoint(ch.codePointAt(0) ?? 0);
    const last = out[out.length - 1];
    if (last !== undefined && last.symbol === symbol) last.text += ch;
    else out.push({ text: ch, symbol });
  }
  return out;
}

// Word 对中日韩汉字（U+4E00 等）固定路由到 eastAsia，无需 hint；只有全角标点、
// CJK 标点以及中文弯引号/破折号/省略号这类在 ascii 与 eastAsia 之间归属模糊的字符，
// 在中文 run 里才需要显式 `w:hint="eastAsia"` 交给中文字体渲染。
const EAST_ASIA_HINT_RE = /[\u3000-\u303f\uff00-\uffef\u2014\u2026\u201c\u201d\u2018\u2019]/;

/** 该非符号文本片段是否建议写 `w:hint="eastAsia"`。 */
export function needsEastAsiaHint(text: string): boolean {
  return EAST_ASIA_HINT_RE.test(text);
}
