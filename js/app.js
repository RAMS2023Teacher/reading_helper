/* Reading Helper: the page itself. Word splitting lives in syllables.js. */
(function () {
  'use strict';

  var SAMPLES = [
    {
      title: 'The Lost Kitten',
      text: 'Sam went to the park with his dad. He saw a little kitten under a bench. ' +
        'The kitten was wet and cold.\n\n' +
        'Sam picked it up and held it in his jacket. "Can we help it?" he asked. ' +
        'Dad smiled and said yes.'
    },
    {
      title: 'The Robot Garden',
      text: 'Maya built a tiny robot from an empty shoebox and seven bottle caps. ' +
        'Every morning the robot rolled outside to water the tomato plants.\n\n' +
        'One Saturday a butterfly landed on its antenna. The robot stopped moving ' +
        'so it would not frighten its new friend.'
    },
    {
      title: 'Volcanoes',
      text: 'A volcano is an opening in the surface of the Earth. Deep underground, ' +
        'rock becomes so hot that it melts into a thick liquid called magma.\n\n' +
        'When pressure builds, the magma pushes upward and erupts. After an eruption, ' +
        'the cooling lava hardens and slowly creates new land.'
    }
  ];

  var NOTES = {
    syllables: 'Tap a part to hear it again.',
    sounds: 'Starting sound, then the rest of the word.',
    whole: 'We read this word all in one go.'
  };

  var STORE_KEY = 'reading-helper';
  var state = { text: '', size: 30, spacing: 1, theme: 'cream', rate: 0.7, guide: false, voice: '' };
  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    Object.keys(state).forEach(function (k) { if (k in saved) state[k] = saved[k]; });
  } catch (e) { /* start fresh */ }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  function $(id) { return document.getElementById(id); }

  // ---- Reading aloud ----------------------------------------------------

  var synth = window.speechSynthesis;
  var voice = null;
  var runId = 0; // goes up whenever speech is interrupted
  var keepAlive = []; // stops Chrome dropping utterances before they finish

  // Devices ship very different voices. Rank the natural-sounding ones first.
  function voiceScore(v) {
    var score = 0;
    if (/natural|neural|enhanced|premium|online/i.test(v.name)) score += 100;
    if (/^Google/i.test(v.name)) score += 60;
    if (/^Chrome OS/i.test(v.name)) score += 30;
    if (/samantha|ava|allison|aria|jenny/i.test(v.name)) score += 20;
    if (/espeak|compact|novelty/i.test(v.name)) score -= 80;
    if (/^en[-_]US/i.test(v.lang)) score += 10;
    return score;
  }

  function englishVoices() {
    if (!synth) return [];
    return synth.getVoices()
      .filter(function (v) { return /^en/i.test(v.lang); })
      .sort(function (x, y) { return voiceScore(y) - voiceScore(x); });
  }

  function pickVoice() {
    var voices = englishVoices();
    voice = voices.filter(function (v) { return v.name === state.voice; })[0] || voices[0] || null;
    var menu = $('voice');
    menu.textContent = '';
    voices.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v.name;
      o.textContent = v.name.replace(/^Microsoft | - English.*$/g, '');
      menu.appendChild(o);
    });
    if (voice) menu.value = voice.name;
    $('voice-tool').hidden = voices.length < 2;
  }
  if (synth) {
    pickVoice();
    synth.addEventListener('voiceschanged', pickVoice);
  }

  function say(text, rate) {
    return new Promise(function (resolve) {
      if (!synth) { resolve(); return; }
      var u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = 'en-US';
      u.rate = rate;
      var finished = false;
      function done() {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        keepAlive.splice(keepAlive.indexOf(u), 1);
        resolve();
      }
      u.onend = done;
      u.onerror = done;
      var timer = setTimeout(done, 4000); // in case the browser never reports the end
      keepAlive.push(u);
      synth.speak(u);
    });
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function stopSpeaking() {
    runId++;
    if (synth) synth.cancel();
    Array.prototype.forEach.call(document.querySelectorAll('.part.speaking'), function (el) {
      el.classList.remove('speaking');
    });
  }

  // ---- The word card ----------------------------------------------------

  var current = null; // { word, result, button }

  function partButtons() {
    return Array.prototype.slice.call($('card-parts').children);
  }

  function light(indexes) {
    partButtons().forEach(function (el, i) {
      el.classList.toggle('speaking', indexes.indexOf(i) !== -1);
    });
  }

  async function speakPart(i) {
    stopSpeaking();
    var mine = runId;
    var result = current.result;
    light([i]);
    await say(WordBreaker.soundFor(result.parts[i], i, result), state.rate);
    if (mine === runId) light([]);
  }

  async function speakWord() {
    stopSpeaking();
    var mine = runId;
    light(current.result.parts.map(function (_, i) { return i; }));
    await say(current.word, state.rate);
    if (mine === runId) light([]);
  }

  async function speakParts() {
    stopSpeaking();
    var mine = runId;
    var result = current.result;
    if (result.parts.length > 1) {
      for (var i = 0; i < result.parts.length; i++) {
        light([i]);
        await say(WordBreaker.soundFor(result.parts[i], i, result), state.rate);
        if (mine !== runId) return;
        await wait(250);
        if (mine !== runId) return;
      }
      light([]);
      await wait(200);
      if (mine !== runId) return;
    }
    light(result.parts.map(function (_, i) { return i; }));
    await say(current.word, state.rate);
    if (mine === runId) light([]);
  }

  function openCard(button) {
    stopSpeaking();
    if (current) current.button.classList.remove('active');
    var word = button.textContent;
    current = { word: word, result: WordBreaker.breakWord(word), button: button };
    button.classList.add('active');

    var holder = $('card-parts');
    holder.textContent = '';
    current.result.parts.forEach(function (part, i) {
      var b = document.createElement('button');
      b.className = 'part';
      b.textContent = part;
      b.addEventListener('click', function () {
        if (current.result.parts.length > 1) speakPart(i); else speakWord();
      });
      holder.appendChild(b);
    });
    $('card-note').textContent = NOTES[current.result.kind];
    $('hear-parts').hidden = current.result.parts.length < 2;
    $('no-speech').hidden = !!synth;
    $('card').hidden = false;
    // keep the tapped word visible above the card
    var cardTop = $('card').getBoundingClientRect().top;
    var box = button.getBoundingClientRect();
    if (box.bottom > cardTop - 12 || box.top < 0) {
      window.scrollBy({ top: box.bottom - cardTop + 80, behavior: 'smooth' });
    }
    speakParts();
  }

  function closeCard() {
    stopSpeaking();
    $('card').hidden = true;
    if (current) {
      current.button.classList.remove('active');
      current.button.focus();
    }
    current = null;
  }

  // ---- The passage ------------------------------------------------------

  var WORD = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;

  function renderPassage() {
    var passage = $('passage');
    passage.textContent = '';
    state.text.split(/\n\s*\n|\n/).forEach(function (para) {
      if (!para.trim()) return;
      var p = document.createElement('p');
      var at = 0;
      var m;
      WORD.lastIndex = 0;
      while ((m = WORD.exec(para))) {
        if (m.index > at) p.appendChild(document.createTextNode(para.slice(at, m.index)));
        var b = document.createElement('button');
        b.className = 'word';
        b.textContent = m[0];
        p.appendChild(b);
        at = m.index + m[0].length;
      }
      if (at < para.length) p.appendChild(document.createTextNode(para.slice(at)));
      passage.appendChild(p);
    });
  }

  function show(screen) {
    var reading = screen === 'reader';
    $('setup').hidden = reading;
    $('reader').hidden = !reading;
    $('change-text').hidden = !reading;
    if (!reading) closeCard();
    refreshGuide();
  }

  // ---- Line guide -------------------------------------------------------
  // Keeps one line of the passage clear and fades the others. Anything that
  // knows where the reader is (keys, mouse, finger, later the webcam) just
  // calls goToLine() or goToLineAt().

  var lines = []; // { top, bottom, first } measured from the top of the passage
  var lineIndex = 0;

  function guideShowing() {
    return state.guide && !$('reader').hidden && lines.length > 0;
  }

  function measureLines() {
    var keep = lines[lineIndex] && lines[lineIndex].first;
    var base = $('passage').getBoundingClientRect().top;
    lines = [];
    lineIndex = 0;
    Array.prototype.forEach.call($('passage').querySelectorAll('.word'), function (w) {
      var r = w.getBoundingClientRect();
      if (!r.height) return;
      var top = r.top - base;
      var bottom = r.bottom - base;
      var last = lines[lines.length - 1];
      if (last && top < last.bottom - r.height / 2) {
        last.top = Math.min(last.top, top);
        last.bottom = Math.max(last.bottom, bottom);
      } else {
        lines.push({ top: top, bottom: bottom, first: w });
      }
      if (w === keep) lineIndex = lines.length - 1;
    });
  }

  function drawGuide() {
    var on = guideShowing();
    $('shade-above').hidden = $('guide-band').hidden = $('shade-below').hidden = !on;
    $('guide-buttons').hidden = !on;
    document.body.classList.toggle('guided', on);
    if (!on) return;
    var line = lines[lineIndex];
    var pad = 4;
    var top = line.top - pad;
    var bottom = line.bottom + pad;
    $('shade-above').style.top = '-8px';
    $('shade-above').style.height = (top + 8) + 'px';
    $('guide-band').style.top = top + 'px';
    $('guide-band').style.height = (bottom - top) + 'px';
    $('shade-below').style.top = bottom + 'px';
    $('shade-below').style.bottom = '-8px';
    $('line-up').disabled = lineIndex === 0;
    $('line-down').disabled = lineIndex === lines.length - 1;
  }

  function refreshGuide() {
    document.body.classList.toggle('guided', state.guide && !$('reader').hidden);
    measureLines();
    drawGuide();
  }

  function goToLine(index, scroll) {
    if (!guideShowing()) return;
    lineIndex = Math.max(0, Math.min(lines.length - 1, index));
    drawGuide();
    if (!scroll) return;
    var base = $('passage').getBoundingClientRect().top;
    var top = base + lines[lineIndex].top;
    var bottom = base + lines[lineIndex].bottom;
    var floor = $('card').hidden ? window.innerHeight : $('card').getBoundingClientRect().top;
    if (top < 90 || bottom > floor - 90) {
      window.scrollBy({ top: (top + bottom) / 2 - floor / 2, behavior: 'smooth' });
    }
  }

  // Move the guide to the line at a height on the screen.
  function goToLineAt(clientY) {
    if (!guideShowing()) return;
    var y = clientY - $('passage').getBoundingClientRect().top;
    var best = 0;
    lines.forEach(function (line, i) {
      var mid = (line.top + line.bottom) / 2;
      var bestMid = (lines[best].top + lines[best].bottom) / 2;
      if (Math.abs(mid - y) < Math.abs(bestMid - y)) best = i;
    });
    goToLine(best, false);
  }

  // ---- Settings ---------------------------------------------------------

  function applySettings() {
    document.body.dataset.theme = state.theme;
    document.body.dataset.spacing = String(state.spacing);
    document.documentElement.style.setProperty('--read-size', state.size + 'px');
    mark('spacing', String(state.spacing));
    mark('themes', state.theme);
    mark('rate', String(state.rate));
    mark('guide', state.guide ? 'on' : 'off');
    $('reader-hint').textContent = state.guide
      ? 'Move the guide with the arrow keys, the mouse, or the ▲ ▼ buttons. Tap a word to hear it.'
      : 'Tap any word to break it apart and hear it.';
    refreshGuide();
  }

  function mark(groupId, value) {
    Array.prototype.forEach.call($(groupId).children, function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.value === value));
    });
  }

  function choice(groupId, onPick) {
    $(groupId).addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      onPick(b.dataset.value);
      applySettings();
      save();
    });
  }

  // ---- Wiring -----------------------------------------------------------

  SAMPLES.forEach(function (sample) {
    var b = document.createElement('button');
    b.className = 'btn';
    b.textContent = sample.title;
    b.addEventListener('click', function () { $('text-input').value = sample.text; });
    $('samples').appendChild(b);
  });

  $('text-input').value = state.text;

  $('start').addEventListener('click', function () {
    var text = $('text-input').value.trim();
    if (!text) { $('text-input').focus(); return; }
    state.text = text;
    save();
    renderPassage();
    show('reader');
  });

  $('change-text').addEventListener('click', function () { show('setup'); });

  $('passage').addEventListener('click', function (e) {
    goToLineAt(e.clientY);
    var b = e.target.closest('.word');
    if (b) openCard(b);
  });
  $('passage').addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse') goToLineAt(e.clientY);
  });
  $('line-up').addEventListener('click', function () { goToLine(lineIndex - 1, true); });
  $('line-down').addEventListener('click', function () { goToLine(lineIndex + 1, true); });
  window.addEventListener('resize', refreshGuide);

  $('card-close').addEventListener('click', closeCard);
  $('hear-parts').addEventListener('click', speakParts);
  $('hear-word').addEventListener('click', speakWord);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current) closeCard();
    if (guideShowing() && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      goToLine(lineIndex + (e.key === 'ArrowDown' ? 1 : -1), true);
    }
  });

  $('smaller').addEventListener('click', function () {
    state.size = Math.max(20, state.size - 4); applySettings(); save();
  });
  $('bigger').addEventListener('click', function () {
    state.size = Math.min(64, state.size + 4); applySettings(); save();
  });
  choice('spacing', function (v) { state.spacing = Number(v); });
  choice('themes', function (v) { state.theme = v; });
  choice('rate', function (v) { state.rate = Number(v); });
  $('voice').addEventListener('change', function () {
    state.voice = $('voice').value;
    save();
    pickVoice();
    stopSpeaking();
    say('This is how I sound.', state.rate);
  });
  choice('guide', function (v) { state.guide = v === 'on'; });

  applySettings();
})();
