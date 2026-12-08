/*
 * Word breaking for Reading Helper.
 *
 * breakWord("fantastic") -> { parts: ["fan", "tas", "tic"], kind: "syllables" }
 * breakWord("ship")      -> { parts: ["sh", "ip"],          kind: "sounds" }
 * breakWord("said")      -> { parts: ["said"],              kind: "whole" }
 *
 * English spelling is irregular, so this is rules plus a list of exceptions,
 * not a dictionary. Add words that split badly to EXCEPTIONS below.
 */
(function (root) {
  'use strict';

  // Consonant groups that can start a syllable (used to decide where a
  // cluster of three or more consonants divides: "mon-ster", "pump-kin").
  var ONSETS = new Set(('bl br ch cl cr dr fl fr gl gr ph pl pr qu sc sh sk sl sm sn sp st sw ' +
    'th tr tw wh wr sch scr shr spl spr squ str thr').split(' '));

  // Letter groups that act as one consonant.
  var UNITS = ['ght', 'tch', 'ch', 'sh', 'th', 'ph', 'wh', 'ck', 'qu', 'gh'];

  // A single one of these between two vowels stays with the first syllable:
  // "tick-et", "tax-i", "teach-er", "moth-er".
  var STICKS_LEFT = new Set(['x', 'ck', 'ght', 'tch', 'ch', 'sh', 'th', 'gh']);

  // Words the rules get wrong. Written with the breaks in place.
  var EXCEPTIONS = {};
  ('cab-in lem-on mel-on sal-ad wag-on drag-on plan-et rob-in sec-ond sol-id rap-id tim-id ' +
    'val-id viv-id liz-ard wiz-ard haz-ard com-ic top-ic mag-ic log-ic pan-ic at-om ' +
    'riv-er nev-er sev-en e-lev-en ev-er clev-er cov-er ov-en shiv-er liv-er de-liv-er ' +
    'dis-cov-er prop-er mod-el mod-ern pan-el cam-el trav-el lev-el nov-el shov-el grav-el ' +
    'pet-al met-al med-al ped-al col-or hon-ey mon-ey bod-y cop-y stud-y cit-y pit-y bus-y ' +
    'man-y an-y ver-y lil-y heav-y read-y stead-y hab-it lim-it vis-it ed-it cred-it prof-it ' +
    'fin-ish pun-ish van-ish pol-ish min-ute clos-et prom-ise pres-ent par-ent pal-ace ' +
    'im-age dam-age man-age ol-ive sug-ar fig-ure meas-ure treas-ure pleas-ure pleas-ant ' +
    'pris-on wom-an wom-en lin-en ' +
    'ev-er-y ev-er-y-one ev-er-y-thing ev-er-y-where ev-er-y-bod-y ev-er-y-day ' +
    'an-y-one an-y-thing an-y-where an-y-bod-y some-one some-thing ' +
    'for-ev-er wher-ev-er when-ev-er what-ev-er how-ev-er ' +
    'an-i-mal fam-i-ly hol-i-day el-e-phant el-e-ment sev-er-al gen-er-al ben-e-fit ' +
    'choc-o-late veg-e-ta-ble fa-vor-ite in-ter-est in-ter-est-ing a-mer-i-ca ex-er-cise ' +
    'mem-o-ry en-e-my en-er-gy med-i-cine vis-i-tor pres-i-dent prob-a-bly prop-er-ty ' +
    'cel-e-brate dec-o-rate tel-e-phone tel-e-vi-sion cat-er-pil-lar croc-o-dile ' +
    'spa-ghet-ti cam-er-a vid-e-o pat-i-o i-de-a ar-e-a cre-ate the-a-ter re-al re-al-ly ' +
    'qui-et sci-ence sci-en-tist di-et po-em po-et be-yond can-yon back-yard peo-ple ' +
    'an-oth-er fa-ther au-thor py-thon ma-chine hun-dred na-ked wick-ed pine-ap-ple ' +
    'nine-ty safe-ty sat-ur-day se-cret a-pron a-pril dan-de-li-on aisle ' +
    'light-ning pi-an-o on-ion or-ange ze-bra li-brar-y daugh-ter laugh-ter drag-on-fly sep-a-rate dif-fer-ent beau-ti-ful to-geth-er').split(' ').forEach(function (entry) {
    EXCEPTIONS[entry.replace(/-/g, '')] = entry.split('-');
  });

  // Words that do not follow the usual sound rules. Shown whole, not split.
  var HEART_WORDS = new Set(('the a i to of was said are you they do does one two who what ' +
    'were there where could would should have give live come some done gone been your ' +
    'their eye once says our').split(' '));

  // First halves of compound words that end in a silent e ("home-work").
  var SILENT_E_STARTS = ('some home base fire life time shoe note cake store house horse ' +
    'grape space snake lime pine wave whale smoke shore side wide else there where here ' +
    'nine name game face make care safe hide rose bone stone nose love hope use place ' +
    'state plate fore like').split(' ');

  function isVowelLetter(c) {
    return 'aeiou'.indexOf(c) !== -1;
  }

  // Which letters are acting as vowels. "y" counts except at the start of a
  // word; "u" after "q" does not.
  function vowelFlags(w) {
    var flags = [];
    for (var i = 0; i < w.length; i++) {
      var c = w[i];
      if (c === 'y') flags.push(i > 0);
      else if (c === 'u' && i > 0 && w[i - 1] === 'q') flags.push(false);
      else flags.push(isVowelLetter(c));
    }
    return flags;
  }

  function anyBefore(flags, index) {
    for (var i = 0; i < index; i++) if (flags[i]) return true;
    return false;
  }

  // Turn off silent e's and report special endings.
  function markSilent(w, v) {
    var n = w.length;
    var info = { syllabicLe: false, endingAt: -1 };
    if (n > 2 && w[n - 1] === 'e' && !v[n - 2] && anyBefore(v, n - 1)) {
      if (w[n - 2] === 'l' && n >= 4 && !v[n - 3]) info.syllabicLe = true; // ta-ble
      else v[n - 1] = false; // cake
    } else if (n > 3 && w.slice(-2) === 'es' && !v[n - 3] && anyBefore(v, n - 2)) {
      if (/(s|x|z|ch|sh|c|g)$/.test(w.slice(0, n - 2))) info.endingAt = n - 2; // box-es
      else if (w[n - 3] === 'l' && n >= 5 && !v[n - 4]) info.syllabicLe = true; // ta-bles
      else v[n - 2] = false; // cakes
    } else if (n > 3 && w.slice(-2) === 'ed' && anyBefore(v, n - 2)) {
      if (w[n - 3] === 't' || w[n - 3] === 'd') info.endingAt = n - 2; // want-ed
      else v[n - 2] = false; // jumped
    }
    return info;
  }

  // Do two neighbouring vowel letters belong to different syllables?
  function isHiatus(w, v, i) {
    var a = w[i];
    var b = w[i + 1];
    if (a === 'y' && i > 0 && v[i - 1]) return true; // play-er
    if (a === 'i' && 'aou'.indexOf(b) !== -1) {
      if (i === 0) return true;
      var prev = w[i - 1];
      var rest = w.slice(i + 1);
      if (i >= 2 && 'tcsx'.indexOf(prev) !== -1) return false; // sta-tion, spe-cial
      if (i >= 2 && prev === 'h' && w[i - 2] === 's') return false; // fash-ion
      if (prev === 'g' && /^(on|ous)/.test(rest)) return false; // re-gion
      if (i >= 2 && (prev === 'n' || prev === 'l') && /^on/.test(rest)) return false; // on-ion
      if ((prev === 'n' || prev === 'v') && /^or/.test(rest)) return false; // jun-ior
      return true; // li-on, ra-di-o
    }
    if (a === 'u' && b === 'a' && i > 0 && w[i - 1] !== 'g') return true; // u-su-al
    return false;
  }

  function findNuclei(w, v) {
    var nuclei = [];
    var i = 0;
    while (i < w.length) {
      if (!v[i]) { i++; continue; }
      var start = i;
      while (i + 1 < w.length && v[i + 1] && !isHiatus(w, v, i)) i++;
      i++;
      nuclei.push({ start: start, end: i });
    }
    return nuclei;
  }

  function toUnits(s) {
    var units = [];
    var i = 0;
    while (i < s.length) {
      var found = null;
      for (var k = 0; k < UNITS.length; k++) {
        if (s.substr(i, UNITS[k].length) === UNITS[k]) { found = UNITS[k]; break; }
      }
      if (!found) found = s[i];
      units.push(found);
      i += found.length;
    }
    return units;
  }

  // Where to cut the consonants w[a..b) that sit between two vowel sounds.
  function cutBetween(w, a, b, isFirst) {
    var span = w.slice(a, b);
    var units = toUnits(span);
    if (units.length === 1) {
      if (STICKS_LEFT.has(units[0])) return b;
      if (units[0] === 'w' && w[a - 1] === 'o') return b; // flow-er, pow-er
      return a; // ti-ger
    }
    // "be-tween", "re-ply", "de-gree"
    if (isFirst && /^(be|re|de|pre)$/.test(w.slice(0, a)) && ONSETS.has(span) && /[lrw]$/.test(span)) {
      return a;
    }
    for (var k = units.length - 1; k >= 2; k--) {
      var onset = units.slice(-k).join('');
      if (ONSETS.has(onset)) return b - onset.length;
    }
    var last = units[units.length - 1];
    if (last === 'ck' || last === 'x' || last === 'tch') return b;
    return b - last.length; // nap-kin, hap-py
  }

  // "-ed" and "-es" endings that make their own syllable.
  function cutBeforeEnding(w, a, b) {
    var last = w[b - 1];
    if (b - a >= 2 && w[b - 2] === last && 'szlf'.indexOf(last) === -1) return b - 1; // pat-ted
    return b; // want-ed, box-es
  }

  // consonant + "le" endings: "ta-ble", "pick-le"
  function cutBeforeLe(w, a, b) {
    var units = toUnits(w.slice(a, b - 1));
    if (!units.length) return a;
    var last = units[units.length - 1];
    if (last === 'ck') return b - 1;
    return b - 1 - last.length;
  }

  function splitByRules(w) {
    var v = vowelFlags(w);
    var info = markSilent(w, v);
    var nuclei = findNuclei(w, v);
    if (nuclei.length <= 1) return [w];
    var parts = [];
    var from = 0;
    for (var k = 0; k < nuclei.length - 1; k++) {
      var a = nuclei[k].end;
      var b = nuclei[k + 1].start;
      var isLast = k === nuclei.length - 2;
      var cut;
      if (a === b) cut = a;
      else if (isLast && info.endingAt === b) cut = cutBeforeEnding(w, a, b);
      else if (isLast && info.syllabicLe) cut = cutBeforeLe(w, a, b);
      else cut = cutBetween(w, a, b, k === 0);
      parts.push(w.slice(from, cut));
      from = cut;
    }
    parts.push(w.slice(from));
    return parts;
  }

  function hasVowel(s) {
    return vowelFlags(s).some(Boolean);
  }

  function startsLikeAWord(s) {
    var m = /^([^aeiouy]+)[aeiouy]/.exec(s);
    return !!m && (m[1].length === 1 || ONSETS.has(m[1]));
  }

  function splitWord(w) {
    if (EXCEPTIONS[w]) return EXCEPTIONS[w].slice();
    var m, stem;

    // An exception word with an ending: "animals", "discovered", "quietly"
    m = /^(.+?)(s|ed|ly)$/.exec(w);
    if (m && EXCEPTIONS[m[1]]) {
      var base = EXCEPTIONS[m[1]].slice();
      if (m[2] === 'ly' || (m[2] === 'ed' && /[td]$/.test(m[1]))) return base.concat(m[2]);
      base[base.length - 1] += m[2];
      return base;
    }

    // jump-ing, mak-ing (but run-ning and sib-ling go through the rules)
    if (w.length > 4 && w.slice(-3) === 'ing') {
      stem = w.slice(0, -3);
      var last = stem[stem.length - 1];
      var prev = stem[stem.length - 2];
      var doubled = last === prev && !isVowelLetter(last) && 'szlf'.indexOf(last) === -1;
      var consonantL = last === 'l' && prev !== 'l' && !isVowelLetter(prev) && prev !== 'y';
      if (hasVowel(stem) && !doubled && !consonantL) return splitWord(stem).concat('ing');
    }

    // love-ly, care-ful, move-ment
    m = /^(.+[aeiouy][^aeiouy]{1,2}e)(ly|ful|less|ness|ment)$/.exec(w);
    if (m) return splitWord(m[1]).concat(m[2]);

    // care-ful-ly, hope-less-ness
    m = /^(.+(?:ful|less))(ly|ness)$/.exec(w);
    if (m && m[1].length > 4) return splitWord(m[1]).concat(m[2]);

    // home-work, some-times
    for (var i = 0; i < SILENT_E_STARTS.length; i++) {
      var first = SILENT_E_STARTS[i];
      if (w.length >= first.length + 3 && w.indexOf(first) === 0) {
        var rest = w.slice(first.length);
        if (startsLikeAWord(rest)) return [first].concat(splitWord(rest));
      }
    }

    return splitByRules(w);
  }

  // One-syllable words split into the starting sound and the rest: "sh" + "ip".
  function onsetAndRime(w) {
    var v = vowelFlags(w);
    var i = 0;
    while (i < w.length && !v[i]) i++;
    if (i === 0 || i === w.length) return [w];
    return [w.slice(0, i), w.slice(i)];
  }

  // Cut the original word (keeping its capitals) to match lower-case parts.
  function applyTo(original, parts) {
    var out = [];
    var at = 0;
    parts.forEach(function (p) {
      out.push(original.substr(at, p.length));
      at += p.length;
    });
    return out;
  }

  function breakWord(word) {
    var w = String(word).toLowerCase();
    if (!/^[a-z]+$/.test(w) || w.length < 2 || HEART_WORDS.has(w)) {
      return { parts: [String(word)], kind: 'whole' };
    }
    var parts = splitWord(w);
    var kind = 'syllables';
    if (parts.length === 1) {
      parts = onsetAndRime(w);
      kind = parts.length > 1 ? 'sounds' : 'whole';
    }
    return { parts: applyTo(String(word), parts), kind: kind };
  }

  // ---- How to say a part out loud -------------------------------------
  // Text-to-speech reads fragments as if they were words, so some need a
  // respelling to sound right.

  var SYLLABLE_SOUNDS = {
    tion: 'shun', sion: 'zhun', ture: 'cher', cial: 'shul', tial: 'shul',
    cious: 'shus', tious: 'shus', cian: 'shun', sure: 'zher',
    ble: 'bull', ple: 'pull', tle: 'tull', dle: 'dull', gle: 'gull', kle: 'kull',
    cle: 'kull', fle: 'full', zle: 'zull', bles: 'bulls', ples: 'pulls', tles: 'tulls',
    ly: 'lee', ty: 'tee', ny: 'nee', dy: 'dee', ry: 'ree', py: 'pee', my: 'mee',
    ky: 'key', by: 'bee', sy: 'see', zy: 'zee', fy: 'fee', gy: 'ghee', vy: 'vee',
    y: 'ee', a: 'uh', ed: 'ed', es: 'iz', ing: 'ing', ful: 'full'
  };

  var ONSET_SOUNDS = {
    c: 'kuh', qu: 'kwuh', wh: 'wuh', ph: 'fuh', kn: 'nuh', wr: 'ruh', gn: 'nuh',
    x: 'zuh', squ: 'skwuh', sc: 'skuh', scr: 'skruh', cl: 'kluh', cr: 'kruh'
  };

  function soundFor(part, index, result) {
    var p = part.toLowerCase();
    if (result.kind === 'sounds') {
      if (index === 0) return ONSET_SOUNDS[p] || p + 'uh';
      if (p === 'y') return 'eye';
      return p;
    }
    if (result.kind === 'syllables' && SYLLABLE_SOUNDS[p]) {
      if (p === 'a' && index !== 0) return p;
      if (p === 'y' && index === 0) return p;
      return SYLLABLE_SOUNDS[p];
    }
    return p;
  }

  var api = { breakWord: breakWord, soundFor: soundFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WordBreaker = api;
})(typeof window !== 'undefined' ? window : this);
