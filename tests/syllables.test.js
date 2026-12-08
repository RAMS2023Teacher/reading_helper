const test = require('node:test');
const assert = require('node:assert');
const { breakWord, soundFor } = require('../js/syllables.js');

const SYLLABLES = `
fan-tas-tic ti-ger pa-per ro-bot mu-sic be-gin o-pen ba-by a-bout a-gain be-cause
hap-py lit-tle pret-ty sum-mer win-ter sis-ter let-ter din-ner gar-den num-ber un-der af-ter
nap-kin pump-kin mon-ster hun-dred chil-dren hun-gry emp-ty sand-wich king-dom in-stead
ta-ble ap-ple pick-le cas-tle pur-ple un-cle ta-bles sim-ple ex-am-ple
tick-et chick-en rock-et jack-et tax-i ex-it kitch-en teach-er moth-er broth-er with-out
jump-ing mak-ing run-ning sit-ting tell-ing go-ing fly-ing o-pen-ing morn-ing noth-ing sib-ling
want-ed pat-ted box-es wish-es plac-es end-ed
love-ly care-ful home-less move-ment care-ful-ly
home-work some-thing some-times base-ball fire-fly note-book care-ta-ker
sta-tion na-tion spe-cial li-on ra-di-o pi-an-o vi-o-let re-gion on-ion mil-lion
play-er flow-er pow-er be-tween re-ply de-gree mis-take un-hap-py dis-like
riv-er nev-er sev-en an-i-mal fam-i-ly el-e-phant ev-er-y-one peo-ple
pic-ture na-ture ad-ven-ture moun-tain o-cean is-land an-swer lis-ten friend-ly
birth-day bath-room ath-lete al-though but-ter-fly di-no-saur um-brel-la
to-ma-to po-ta-to vol-ca-no oc-to-ber sun-day tues-day sat-ur-day
ex-plain sur-prise com-plete ex-tra back-pack prob-lem quick-ly slow-ly re-al-ly
to-geth-er beau-ti-ful dif-fer-ent re-mem-ber im-por-tant com-pu-ter yes-ter-day
`.trim().split(/\s+/);

test('multi-syllable words split where a teacher would split them', () => {
  const wrong = [];
  for (const expected of SYLLABLES) {
    const got = breakWord(expected.replace(/-/g, '')).parts.join('-');
    if (got !== expected) wrong.push(`${expected} (got ${got})`);
  }
  assert.deepStrictEqual(wrong, []);
});

test('one-syllable words stay one syllable and split into start + rest', () => {
  const cases = {
    ship: 'sh-ip', cake: 'c-ake', jumped: 'j-umped', makes: 'm-akes', string: 'str-ing',
    king: 'k-ing', night: 'n-ight', quick: 'qu-ick', played: 'pl-ayed', need: 'n-eed',
    smile: 'sm-ile', whole: 'wh-ole', bed: 'b-ed', yes: 'y-es', my: 'm-y', boy: 'b-oy',
    clothes: 'cl-othes', used: 'used', eat: 'eat', at: 'at'
  };
  for (const [word, expected] of Object.entries(cases)) {
    assert.strictEqual(breakWord(word).parts.join('-'), expected, word);
  }
  assert.strictEqual(breakWord('ship').kind, 'sounds');
});

test('irregular words, contractions and single letters are left whole', () => {
  for (const word of ['said', 'The', 'was', "don't", 'I', 'a']) {
    assert.deepStrictEqual(breakWord(word), { parts: [word], kind: 'whole' });
  }
});

test('capital letters are kept', () => {
  assert.deepStrictEqual(breakWord('Tiger').parts, ['Ti', 'ger']);
  assert.deepStrictEqual(breakWord('SHIP').parts, ['SH', 'IP']);
});

test('parts are respelled so text-to-speech says the sound', () => {
  const nation = breakWord('nation');
  assert.strictEqual(soundFor(nation.parts[1], 1, nation), 'shun');
  const ship = breakWord('ship');
  assert.strictEqual(soundFor('sh', 0, ship), 'shuh');
  assert.strictEqual(soundFor('ip', 1, ship), 'ip');
  const cake = breakWord('cake');
  assert.strictEqual(soundFor('c', 0, cake), 'kuh');
});
