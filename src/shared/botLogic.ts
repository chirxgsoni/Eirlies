import type {
  AutoModConfig,
  AutoModEvalResult,
  AutoModEvalTrigger,
  FormatContext,
  UnicodeFontStyle,
} from './types';

export const HOMOGLYPH_MAP: Record<string, string> = {
  'а': 'a', 'α': 'a', '@': 'a', '4': 'a', 'ä': 'a', 'á': 'a', 'à': 'a', 'â': 'a', 'ã': 'a', 'å': 'a',
  'в': 'b', 'β': 'b', '8': 'b',
  'с': 'c', '©': 'c', '<': 'c', '(': 'c', 'ç': 'c',
  'đ': 'd', 'ð': 'd',
  'е': 'e', '3': 'e', '€': 'e', 'є': 'e', 'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
  'ƒ': 'f',
  '6': 'g', '9': 'g',
  'н': 'h', '#': 'h',
  'і': 'i', '!': 'i', 'ï': 'i', 'í': 'i', 'ì': 'i', 'î': 'i',
  '1': 'l', '|': 'l',
  'м': 'm',
  'п': 'n', 'ñ': 'n',
  'о': 'o', '0': 'o', 'ø': 'o', 'θ': 'o', 'ö': 'o', 'ó': 'o', 'ò': 'o', 'ô': 'o', 'õ': 'o',
  'р': 'p', 'ρ': 'p',
  'г': 'r', '®': 'r',
  'ѕ': 's', '$': 's', '5': 's',
  'т': 't', '+': 't', '7': 't',
  'υ': 'u', 'µ': 'u', 'ü': 'u', 'ú': 'u', 'ù': 'u', 'û': 'u',
  'ν': 'v',
  'ш': 'w',
  'х': 'x', '%': 'x',
  'у': 'y', '¥': 'y', 'ÿ': 'y', 'ý': 'y',
  '2': 'z',
};

export const ZERO_WIDTH_CHARS = new Set([
  '\u200b', '\u200c', '\u200d', '\ufeff', '\u2060',
  '\u200e', '\u200f', '\u00ad', '\u180e',
  '\u2000', '\u2001', '\u2002', '\u2003', '\u2004',
  '\u2005', '\u2006', '\u2007', '\u2008', '\u2009', '\u200a',
]);

export const ANTILINK_REGEX = new RegExp(
  [
    '(?:https?:\\/\\/|ftp:\\/\\/|www\\.)[^\\s<>"{}|\\\\^`]+',
    'discord(?:\\.gg|\\.com\\/invite|\\.me|\\.io)\\/[a-zA-Z0-9_-]+',
    '(?:dsc\\.gg|t\\.me|telegram\\.me|bit\\.ly|tinyurl\\.com|cutt\\.ly|is\\.gd|rb\\.gy|v\\.ht|goo\\.gl)\\/[a-zA-Z0-9_-]+',
    '\\b\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}(?::\\d{1,5})?\\b',
    '\\b[a-zA-Z0-9_-]+\\s*\\.\\s*(?:com|org|net|xyz|gg|io|info|biz|me|online|site|store|app|dev|tech|co|top|fun|live|link|pro|run|club|space)\\b',
  ].join('|'),
  'gi'
);

/**
 * Ported directly from main.py normalize_text:
 * Strips zero-width obfuscation characters, folds Unicode NFKD diacritics,
 * and maps Cyrillic/Greek/leetspeak homoglyphs to plain ASCII lowercase.
 */
export function normalizeText(text: string): string {
  if (!text) return '';
  let cleaned = '';
  for (const ch of text) {
    if (!ZERO_WIDTH_CHARS.has(ch)) {
      cleaned += ch;
    }
  }

  // First map non-ASCII homoglyphs (Cyrillic/Greek/accented symbols) before stripping combining marks
  const nfkd = cleaned.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const lowered = nfkd.toLowerCase();

  let out = '';
  for (const ch of lowered) {
    out += HOMOGLYPH_MAP[ch] ?? ch;
  }
  return out;
}

export function detectLinks(text: string): string[] {
  if (!text) return [];
  const matches = new Set<string>();
  const rawMatches = text.match(ANTILINK_REGEX) ?? [];
  for (const m of rawMatches) matches.add(m.trim());

  const normalized = normalizeText(text);
  const normMatches = normalized.match(ANTILINK_REGEX) ?? [];
  for (const m of normMatches) matches.add(m.trim());

  return Array.from(matches);
}

export function evaluateAutoModMessage(
  content: string,
  config: AutoModConfig,
  recentMessageCount = 1
): AutoModEvalResult {
  const normalizedText = normalizeText(content);
  const triggers: AutoModEvalTrigger[] = [];

  if (config.antispam && recentMessageCount >= config.spamMaxMessages) {
    triggers.push({
      module: 'antispam',
      label: 'Anti-Spam',
      detail: `Rate limit reached (${recentMessageCount}/${config.spamMaxMessages} messages within ${config.spamInterval}s)`,
      punishment: config.punishments.antispam,
    });
  }

  if (config.antilink) {
    const links = detectLinks(content);
    if (links.length > 0) {
      triggers.push({
        module: 'antilink',
        label: 'Anti-Link',
        detail: `Blocked link pattern: ${links.slice(0, 2).join(', ')}`,
        punishment: config.punishments.antilink,
      });
    }
  }

  if (config.antiword && config.badwords.length > 0) {
    const matchedWords: string[] = [];
    for (const rawWord of config.badwords) {
      const normWord = normalizeText(rawWord.trim());
      if (!normWord) continue;
      if (normalizedText.includes(normWord)) {
        matchedWords.push(rawWord);
      }
    }
    if (matchedWords.length > 0) {
      triggers.push({
        module: 'antiword',
        label: 'Anti-Word',
        detail: `Matched blocked term${matchedWords.length > 1 ? 's' : ''}: ${matchedWords.join(', ')}`,
        punishment: config.punishments.antiword,
      });
    }
  }

  return {
    flagged: triggers.length > 0,
    originalText: content,
    normalizedText,
    triggers,
  };
}

export function parseDurationSeconds(timeStr: string): number | null {
  const match = timeStr.trim().toLowerCase().match(/^(\d+)([smhd])$/);
  if (!match) return null;
  const num = Number.parseInt(match[1], 10);
  const unit = match[2];
  if (num <= 0) return null;
  if (unit === 's') return num;
  if (unit === 'm') return num * 60;
  if (unit === 'h') return num * 3600;
  if (unit === 'd') return num * 86400;
  return null;
}

export function toUnicodeFont(text: string, style: UnicodeFontStyle): string {
  let result = '';
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      if (style === 'bold') result += String.fromCodePoint(code + 120211);
      else if (style === 'italic') result += String.fromCodePoint(code + 119795);
      else if (style === 'bolditalic') result += String.fromCodePoint(code + 120263);
      else if (style === 'mono') result += String.fromCodePoint(code + 120367);
      else if (style === 'script') result += String.fromCodePoint(code + 119899);
      else if (style === 'fraktur') result += String.fromCodePoint(code + 120003);
      else if (style === 'double') result += String.fromCodePoint(code + 120055);
      else result += ch;
    } else if (code >= 97 && code <= 122) {
      if (style === 'bold') result += String.fromCodePoint(code + 120205);
      else if (style === 'italic') {
        result += ch === 'h' ? String.fromCodePoint(0x210e) : String.fromCodePoint(code + 119789);
      } else if (style === 'bolditalic') result += String.fromCodePoint(code + 120257);
      else if (style === 'mono') result += String.fromCodePoint(code + 120361);
      else if (style === 'script') result += String.fromCodePoint(code + 119893);
      else if (style === 'fraktur') result += String.fromCodePoint(code + 119997);
      else if (style === 'double') result += String.fromCodePoint(code + 120049);
      else result += ch;
    } else if (code >= 48 && code <= 57) {
      if (style === 'bold') result += String.fromCodePoint(code + 120764);
      else if (style === 'mono') result += String.fromCodePoint(code + 120774);
      else if (style === 'double') result += String.fromCodePoint(code + 120744);
      else result += ch;
    } else {
      result += ch;
    }
  }
  return result;
}

export function safeFormat(templateStr: string, ctx: FormatContext): string {
  if (!templateStr) return '';
  let res = templateStr;

  const replacements: Record<string, string> = {
    '{user.mention}': `@${ctx.userName}`,
    '{user}': `@${ctx.userName}`,
    '{user.name}': ctx.userName,
    '{user.id}': ctx.userId,
    '{member.mention}': `@${ctx.userName}`,
    '{member}': `@${ctx.userName}`,
    '{member.name}': ctx.userName,
    '{member.id}': ctx.userId,
    '{guild.name}': ctx.guildName,
    '{guild}': ctx.guildName,
    '{guild.id}': ctx.guildId,
    '{guild.member_count}': String(ctx.memberCount),
    '{server.name}': ctx.guildName,
    '{server}': ctx.guildName,
    '{server.id}': ctx.guildId,
    '{server.member_count}': String(ctx.memberCount),
  };

  for (const [token, val] of Object.entries(replacements)) {
    res = res.split(token).join(val);
  }

  const fontPattern = /\{(bold|italic|bolditalic|mono|script|fraktur|double):([^{}]+)\}/g;
  for (let i = 0; i < 3; i++) {
    const next = res.replace(fontPattern, (_m, style: UnicodeFontStyle, content: string) =>
      toUnicodeFont(content, style)
    );
    if (next === res) break;
    res = next;
  }

  return res;
}

export function parseHexColor(colorStr: string): string {
  if (!colorStr) return '#2B2D31';
  const cleaned = colorStr.trim().replace(/^#/, '').replace(/^0x/i, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return '#2B2D31';
}

export function isValidUpiId(upiId: string): boolean {
  if (!upiId) return false;
  return /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(upiId.trim());
}

export function generateUpiUri(upiId: string, amount?: number, payeeName?: string): string {
  const cleanUpi = upiId.trim();
  const fallbackName = cleanUpi.split('@')[0] || 'Merchant';
  const formattedName =
    payeeName && payeeName.trim().length > 0
      ? payeeName.trim()
      : fallbackName.charAt(0).toUpperCase() + fallbackName.slice(1);

  const params = new URLSearchParams({
    pa: cleanUpi,
    pn: formattedName,
    cu: 'INR',
  });

  if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) {
    params.set('am', amount.toFixed(2));
  }

  return `upi://pay?${params.toString()}`;
}

export function isValidLtcAddress(address: string): boolean {
  if (!address) return false;
  return /^(L|M|ltc1)[a-zA-Z0-9]{25,90}$/i.test(address.trim());
}

export function generateLtcUri(ltcAddress: string, amount?: number): string {
  const clean = ltcAddress.trim();
  if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) {
    const formatted = amount.toFixed(8).replace(/\.?0+$/, '');
    return `litecoin:${clean}?amount=${formatted}`;
  }
  return `litecoin:${clean}`;
}
