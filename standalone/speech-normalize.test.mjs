import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeMandarinSpeech as n} from './speech-normalize.mjs';
for (const [label,input,expected] of [
 ['decimal and zeros','气温-12.80度，编号：0004。','气温负十二点八零度，编号：零零零四。'],
 ['leading zero standalone','口令0123，编号20261209','口令零一二三，编号二零二六一二零九'],
 ['fullwidth context','工单号：００１２，金额￥１２８．５０。','工单号：零零一二，金额一百二十八点五零元。'],
 ['valid date','日期2026-12-09，2024/02/29，2026年01月05日','日期二零二六年十二月九日，二零二四年二月二十九日，二零二六年一月五日'],
 ['invalid and ambiguous dates','2025-02-29、12/09、2026-1/09','2025-02-29、12/09、2026-1/09'],
 ['currency placement','人民币¥1,234.50元，USD 19.90，15.00美元','人民币一千二百三十四点五零元，十九点九零美元，十五点零零美元'],
 ['percent','增长+12.50%，损失-0.20%','增长正百分之十二点五零，损失负百分之零点二零'],
 ['cardinal place values','10001，10010，100000001，1010','一万零一，一万零一十，一亿零一，一千零一十'],
 ['protect machine identifiers','https://abc.com/2026-12-09?p=7.25，v5.258，192.168.0.1，A12-09，1e-5，README.md，`x = 7.25`','https://abc.com/2026-12-09?p=7.25，v5.258，192.168.0.1，A12-09，1e-5，README.md，`x = 7.25`'],
 ['dont reinterpret ambiguous or malformed formatting','1,23，AA 0123，2-4，3. 订单','1,23，AA 零一二三，2-4，三. 订单'],
 ['no substitutions in polyphones','重庆银行的行长走过长江大桥。','重庆银行的行长走过长江大桥。'],
]) test(label, () => {assert.equal(n(input), expected); assert.equal(n(expected), expected)});
test('no global character conversion',()=>assert.equal(n('ＡＩ：００３。'), 'ＡＩ：零零三。'));
test('empty and nonstring',()=>{assert.equal(n(''), ''); assert.throws(()=>n(null),TypeError);});
test('short decimal form preserves sign and digits',()=>assert.equal(n('金额￥.50，最低-.05。'),'金额零点五零元，最低负零点零五。'));
test('large code-like strings do not backtrack on Latin words',()=>{const word='a'.repeat(100_000);assert.equal(n(word+' 编号0012'),word+' 编号零零一二')});
