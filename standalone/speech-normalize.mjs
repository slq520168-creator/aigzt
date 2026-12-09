const digits = '零一二三四五六七八九';
const places = ['', '十', '百', '千'];
const groups = ['', '万', '亿', '万亿'];
const D = '[0-9０-９]';
const N = '(?:[0-9０-９]+(?:,[0-9０-９]+)*(?:[.．][0-9０-９]+)?|[.．][0-9０-９]+)';
// Preserve identifiers/code/date-times before considering any individual numbers.
const TOKEN = new RegExp([
  '(?<protected>`+`?[^\u0060]*`+|(?:https?://|www\\.)[^\\s，。；！、？！）】<>]+)',
  '(?<serial>(?:订单号|訂單號|工单号|工單號|交易号|交易號|流水号|流水號|单号|單號|编号|編號|序列号|序列號|运单号|運單號|验证码|驗證碼|口令)(?:[ \\t]*[:：]?[ \\t]*)(?<serialDigits>'+D+'+)(?!'+D+'|[A-Za-zＡ-Ｚａ-ｚ_]|[.．/／:：\\-]'+D+'))',
  '(?<date>'+D+'{4}(?:[./／-]'+D+'{1,2}[./／-]'+D+'{1,2}(?:[Tt][A-Za-z0-9:.+\\-]+)?(?![0-9０-９./／-])|年[ \\t]*'+D+'{1,2}月[ \\t]*'+D+'{1,2}[日号號]))',
  '(?<year>'+D+'{4}年)',
  '(?<opaque>'+D+'+(?:[.．:/／\\-]'+D+'+){1,}(?!'+D+')|'+D+'+[eE][+\\-]?'+D+'+)(?<opaquePercent>[％%])?',
  '(?<money>(?<prefix>人民币|人民幣|CNY|RMB|USD|HKD|EUR|GBP|JPY|[¥￥€£])(?:[ \\t]*[¥￥€£])?[ \\t]*(?<amount>[+＋−－-]?'+N+')(?<suffix>元|圆|圓|人民币|人民幣|美元|港元|欧元|歐元|英镑|英鎊|日元)?)',
  '(?<word>[A-Za-zＡ-Ｚａ-ｚ_@][A-Za-zＡ-Ｚａ-ｚ0-9０-９_.@-]*)',
  '(?<number>[+＋−－-]?'+N+')(?<percent>[％%])?'
].join('|'), 'gu');

const narrow = s => s.replace(/[０-９．，／＋－％−]/gu, c => c === '−' ? '-' : String.fromCharCode(c.charCodeAt(0) - 0xfee0));
const spell = s => s.replace(/[0-9]/g, d => digits[Number(d)]);
const hanCardinal = s => {
  if (s.length > 16 || (s.length > 1 && s[0] === '0')) return spell(s);
  if (s === '0') return '零';
  let result = '', pendingZero = false;
  const blocks = s.padStart(Math.ceil(s.length / 4) * 4, '0').match(/.{4}/g);
  for (const [index, block] of blocks.entries()) {
    if (block === '0000') { pendingZero = !!result; continue; }
    for (let i = 0; i < 4; i++) {
      if (block[i] === '0') { pendingZero = !!result; continue; }
      if (pendingZero) result += '零';
      pendingZero = false;
      if (!(i === 2 && block[i] === '1' && !result)) result += digits[Number(block[i])];
      result += places[3 - i];
    }
    result += groups[blocks.length - index - 1];
  }
  return result;
};
function numberSpeech(raw, percent = false) {
  const m = /^([+-]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?$/.exec(narrow(raw).replace(/^([+-]?)\./,(_all,sign)=>sign+'0.'));
  if (!m) return null;
  const [, sign, integer, fraction] = m;
  return (sign === '-' ? '负' : sign === '+' ? '正' : '') + (percent ? '百分之' : '') +
    hanCardinal(integer.replace(/,/g, '')) + (fraction ? '点' + spell(fraction) : '');
}
function dateSpeech(raw) {
  const s = narrow(raw);
  const m = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/.exec(s) ||
    /^(\d{4})(年)[ \t]*(\d{1,2})月[ \t]*(\d{1,2})[日号號]$/.exec(s);
  if (!m) return raw;
  const [, year, , month, day] = m;
  const [y, mon, d] = [year, month, day].map(Number);
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const limit = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mon - 1];
  return y && limit && d >= 1 && d <= limit
    ? spell(year)+'年'+hanCardinal(String(mon))+'月'+hanCardinal(String(d))+'日' : raw;
}
const latinEdge = /[A-Za-zＡ-Ｚａ-ｚ0-9０-９_]/u;
const currencies = {人民币:'元',人民幣:'元', CNY:'元',RMB:'元',USD:'美元',HKD:'港元', EUR:'欧元',GBP:'英镑',JPY:'日元','¥':'元','￥':'元','€':'欧元','£':'英镑'};

/** Format a copy for Mandarin synthesis only; caller retains original text and uses engine G2P for Han. */
export function normalizeMandarinSpeech(text) {
  if (typeof text !== 'string') throw new TypeError('Speech text must be a string');
  return text.replace(TOKEN, (...args) => {
    const match = args[0];
    const a = args.at(-1);
    const offset = args.at(-3);
    if (a.protected || a.word) return match;
    if (latinEdge.test(text[offset - 1] || '') || latinEdge.test(text[offset + match.length] || '')) return match;
    if (a.serial) return match.slice(0, -a.serialDigits.length) + spell(narrow(a.serialDigits));
    if (a.date) return dateSpeech(match);
    if (a.year) return spell(narrow(match.slice(0,-1))) + '年';
    if (a.money) {
      const spoken = numberSpeech(a.amount);
      return spoken === null ? match : (/^(人民币|人民幣)$/.test(a.prefix) ? a.prefix : '') + spoken + (a.suffix || currencies[a.prefix]);
    }
    if (a.opaque) return numberSpeech(a.opaque, !!a.opaquePercent) ?? match;
    return numberSpeech(a.number, !!a.percent) ?? match;
  });
}
