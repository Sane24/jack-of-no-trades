/* Shared data and UI for the Jack of No Trades prototypes. Plain script, no build step. */
(function () {
  'use strict';

  // ---------- seeded random (mulberry32) ----------
  function rng(seed) {
    let a = seed >>> 0;
    const f = function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = (n) => Math.floor(f() * n);
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    f.chance = (p) => f() < p;
    f.shuffle = (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(f() * (i + 1));
        const t = arr[i];
        arr[i] = arr[j];
        arr[j] = t;
      }
      return arr;
    };
    return f;
  }
  function seedFromUrl() {
    const q = new URLSearchParams(location.search).get('seed');
    const n = q ? parseInt(q, 10) : NaN;
    return Number.isFinite(n) ? n : Math.floor(Math.random() * 1e6);
  }

  // ---------- type and core ----------
  const AXES = [
    { a: 'E', b: 'I', name: 'Out or in', la: 'fills up around people', lb: 'fills up alone' },
    { a: 'S', b: 'N', name: 'Facts or hunches', la: 'trusts what is there', lb: 'trusts what could be' },
    { a: 'T', b: 'F', name: 'Head or heart', la: 'decides by logic', lb: 'decides by people' },
    { a: 'J', b: 'P', name: 'Plan or play', la: 'likes it settled', lb: 'likes it open' },
  ];

  const CORES = [
    null,
    { n: 1, roman: 'I', vice: 'Wrath', want: 'to be good and right', fear: 'being wrong or corrupt', move: 'Lash out' },
    { n: 2, roman: 'II', vice: 'Pride', want: 'to be loved and needed', fear: 'being unwanted', move: 'Prove it' },
    { n: 3, roman: 'III', vice: 'Vanity', want: 'to be admired', fear: 'being worthless', move: 'Save face' },
    { n: 4, roman: 'IV', vice: 'Envy', want: 'to be truly seen', fear: 'having no self', move: 'Covet' },
    { n: 5, roman: 'V', vice: 'Avarice', want: 'to know and be capable', fear: 'being helpless', move: 'Hoard' },
    { n: 6, roman: 'VI', vice: 'Fear', want: 'safety and support', fear: 'being left alone', move: 'Panic' },
    { n: 7, roman: 'VII', vice: 'Gluttony', want: 'freedom and joy', fear: 'being trapped in pain', move: 'Binge' },
    { n: 8, roman: 'VIII', vice: 'Excess', want: 'control, strength', fear: 'being controlled', move: 'Escalate' },
    { n: 9, roman: 'IX', vice: 'Sloth', want: 'peace', fear: 'conflict and loss', move: 'Shut down' },
  ];

  const TRADES = {
    INTJ: 'The Clockmaker',
    INTP: 'The Cartographer',
    ENTJ: 'The Admiral',
    ENTP: 'The Barrister',
    INFJ: 'The Oracle',
    INFP: 'The Poet',
    ENFJ: 'The Preacher',
    ENFP: 'The Showman',
    ISTJ: 'The Notary',
    ISFJ: 'The Governess',
    ESTJ: 'The Magistrate',
    ESFJ: 'The Innkeeper',
    ISTP: 'The Locksmith',
    ISFP: 'The Painter',
    ESTP: 'The Prizefighter',
    ESFP: 'The Busker',
  };

  const SITTERS = [
    { id: 'penhallow', name: 'Mrs. Adelaide Penhallow', short: 'Mrs. Penhallow' },
    { id: 'vane', name: 'Corporal Vane', short: 'Vane' },
    { id: 'ashgrove', name: 'Dr. Ashgrove', short: 'Dr. Ashgrove' },
    { id: 'marchetti', name: 'Lulu Marchetti', short: 'Lulu' },
    { id: 'ostrander', name: 'Brother Ostrander', short: 'Br. Ostrander' },
    { id: 'quill', name: 'Mister Quill', short: 'Quill' },
    { id: 'fenn', name: 'Miss Odile Fenn', short: 'Miss Fenn' },
    { id: 'harrow', name: 'Captain Harrow', short: 'Capt. Harrow' },
    { id: 'wren', name: 'Mr. Tobias Wren', short: 'Mr. Wren' },
  ];

  // suits: 0 spades (Swords, NT), 1 hearts (Cups, NF), 2 diamonds (Coins, SJ), 3 clubs (Wands, SP)
  const SUIT_GLYPH = ['♠', '♥', '♦', '♣'];
  const SUIT_NAME = ['Swords', 'Cups', 'Coins', 'Wands'];
  const TEMPER_SUIT = { NT: 0, NF: 1, SJ: 2, SP: 3 };
  function temperOf(letters) {
    if (letters[1] === 'N') return letters[2] === 'T' ? 'NT' : 'NF';
    return letters[3] === 'J' ? 'SJ' : 'SP';
  }

  // things a sitter might say; core lines hint at what drives them
  const TALK = {
    1: ['Somebody has to keep this table honest.', 'Rules are rules. Even here.', 'Sloppy play offends me.'],
    2: ['Have you eaten? You look tired, dear.', 'I only sit down so you have company.', 'Tell me if you need anything.'],
    3: ['I won a tournament in Vienna, you know.', 'Smile. People are watching.', 'I never lose twice to the same player.'],
    4: ['Nobody here sees the game like I do.', 'Everyone else gets the easy cards.', 'I play the way I play. Nobody taught me.'],
    5: ["I'll just watch for now. You learn more that way.", "Don't mind me. I'm taking notes.", 'Every chip counts. I count them.'],
    6: ['Is everyone sure this game is allowed?', "I'll stay in if you will.", 'Who is holding the bank tonight?'],
    7: ['Is there music? There should be music.', 'One more hand. Then another one.', 'Boring hands are a crime.'],
    8: ['Nobody tells me when to fold.', 'Big or nothing. Small is for cowards.', 'This is my table now.'],
    9: ['Whatever everyone wants is fine.', "Let's keep it friendly, yes?", 'No need to make a fuss.'],
    generic: ['Cold in here tonight.', 'Your deal, I think.', 'Good cards are wasted on me.', 'The candles are low.'],
  };
  const TILT_LINE = {
    1: 'That is not right. That is not how it should go.',
    2: 'After everything I did for this table?',
    3: 'I let you have that one. Watch this.',
    4: 'Must be nice. Always the lucky one.',
    5: "Fine. I'm keeping what I have.",
    6: 'No, no. Too rich for me.',
    7: 'Boring! Deal me in on everything.',
    8: 'Nobody pushes me around.',
    9: 'Fine. Whatever you want.',
  };

  function rollSitters(r, n) {
    const pool = r.shuffle(SITTERS.slice()).slice(0, n);
    const cores = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n);
    return pool.map((s, i) => ({
      id: s.id,
      name: s.name,
      short: s.short,
      letters: AXES.map((ax) => (r.chance(0.5) ? ax.a : ax.b)),
      core: cores[i],
    }));
  }
  const code = (letters) => letters.map((l) => l || '?').join('');
  const coreLabel = (v) => (v ? `${CORES[v].roman} ${CORES[v].vice}` : '?');
  const tradeOf = (letters) => TRADES[code(letters)] || '';

  // ---------- "why" questions: the same act, different reasons ----------
  const WHY = {
    allin: {
      q: 'You pushed everything in. Why?',
      o: [
        [8, 'To take the hand away from them.'],
        [7, 'For the rush. It felt alive.'],
        [3, 'So they would see what I could do.'],
        [5, 'I had worked out the odds.'],
      ],
    },
    bluff: {
      q: 'You bet big with nothing, and they believed you. Why bluff?',
      o: [
        [7, 'It was fun to see if it would work.'],
        [8, 'They were pushing me. I pushed back.'],
        [3, 'Winning is winning. It looked good.'],
        [4, 'I wanted to play it my own way, not by the book.'],
      ],
    },
    bigfold: {
      q: 'You let a big pot go. Why?',
      o: [
        [6, "It wasn't safe. Better small and sure."],
        [9, "I didn't want the fight."],
        [5, 'I knew enough to know I was beaten.'],
        [1, 'Chasing it would have been a mistake.'],
      ],
    },
    call: {
      q: "You called a big bet you probably shouldn't have. Why?",
      o: [
        [8, 'Nobody bluffs me off a hand.'],
        [4, 'I had a feeling about them.'],
        [5, 'I needed to see what they had.'],
        [3, 'Folding would have looked weak.'],
      ],
    },
    needle: {
      q: 'You needled them. Why?',
      o: [
        [1, 'They had it coming. Someone should say it.'],
        [8, 'To rattle them. Make them play my game.'],
        [7, 'It livened up the table.'],
        [4, "To see what's under the mask."],
      ],
    },
    warm: {
      q: 'You were kind to them. Why?',
      o: [
        [2, 'They looked like they needed it.'],
        [9, 'It keeps things calm.'],
        [6, "It's safer to have friends at the table."],
        [1, "It's simply how you treat people."],
      ],
    },
    lock: {
      q: 'You named who they are. Why bother?',
      o: [
        [5, 'I wanted to understand how they work.'],
        [4, 'I know what it is like to be misread.'],
        [2, 'People like being understood. It helps them.'],
        [6, 'Knowing them makes them less dangerous.'],
      ],
    },
    bighand: {
      q: 'You held your cards back for one big hand. Why?',
      o: [
        [3, 'A big hand lands better. People remember it.'],
        [7, 'Bigger is more fun.'],
        [5, 'It was the most efficient play.'],
        [8, 'One hit, hard, and done.'],
      ],
    },
    sit: {
      q: 'You stayed at that table to the end. What kept you there?',
      o: [
        [7, 'It was fun. I wanted more.'],
        [3, 'I wanted to win, plainly.'],
        [9, 'It was easy company.'],
        [2, "I didn't want to leave them alone."],
      ],
    },
  };

  // ---------- small UI helpers ----------
  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const clamp = (x, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, x));
  const times = (n) => (n === 1 ? 'once' : `${n} times`);

  function modal(html) {
    closeModal();
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `<div class="modal">${html}</div>`;
    document.body.appendChild(back);
    return back.firstChild;
  }
  function closeModal() {
    document.querySelectorAll('.modal-back').forEach((m) => m.remove());
  }

  const RANK = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  const rankTxt = (r) => RANK[r] || String(r);
  const cardTxt = (c) => rankTxt(c.r) + SUIT_GLYPH[c.s];
  function cardHtml(c, extra) {
    if (!c) return `<span class="pcard empty ${extra || ''}"></span>`;
    if (c === 'back') return `<span class="pcard back ${extra || ''}"></span>`;
    const red = c.s === 1 || c.s === 2 ? 'red' : '';
    return `<span class="pcard ${red} ${extra || ''}"><span class="r">${rankTxt(c.r)}</span><span class="s">${SUIT_GLYPH[c.s]}</span></span>`;
  }
  function tilesHtml(letters, known) {
    return `<span class="tiles">${letters
      .map((l, i) => (known[i] ? `<span class="tile known">${l}</span>` : '<span class="tile">?</span>'))
      .join('')}</span>`;
  }

  // Lock picker. guess = { letters: [x4 or null], core: n or null }
  function pickerHtml(guess) {
    const axes = AXES.map(
      (ax, i) =>
        `<div class="pk-axis"><span class="label">${ax.name}</span>` +
        [ax.a, ax.b]
          .map(
            (l) =>
              `<button type="button" class="pk ${guess.letters[i] === l ? 'sel' : ''}" data-pk-axis="${i}" data-pk-l="${l}">${l}</button>`,
          )
          .join('') +
        '</div>',
    ).join('');
    const cores = CORES.slice(1)
      .map(
        (c) =>
          `<button type="button" class="pkc ${guess.core === c.n ? 'sel' : ''}" data-pk-core="${c.n}"><b>${c.roman}</b>${c.vice}<small>${c.move} · wants ${c.want}</small></button>`,
      )
      .join('');
    return `<div class="picker"><div class="pk-axes">${axes}</div><div class="label">Core</div><div class="pk-cores">${cores}</div></div>`;
  }
  // returns true if the click changed the guess
  function pickerClick(target, guess) {
    const a = target.closest('[data-pk-axis]');
    if (a) {
      const i = +a.dataset.pkAxis;
      guess.letters[i] = guess.letters[i] === a.dataset.pkL ? null : a.dataset.pkL;
      return true;
    }
    const c = target.closest('[data-pk-core]');
    if (c) {
      const v = +c.dataset.pkCore;
      guess.core = guess.core === v ? null : v;
      return true;
    }
    return false;
  }
  const guessDone = (g) => g.letters.every(Boolean) && !!g.core;

  // ask the mirror's "why" about one moment; onDone(core or 0, text)
  function askWhy(kind, context, onDone) {
    const w = WHY[kind] || WHY.sit;
    const opts = w.o
      .map((o, i) => `<button type="button" class="btn" data-why="${i}">${esc(o[1])}</button>`)
      .join('');
    const m = modal(
      `<div class="label">The mirror asks</div><h2>${esc(w.q)}</h2>` +
        (context ? `<p class="dim">${esc(context)}</p>` : '') +
        `<div class="why-opts">${opts}<button type="button" class="btn small" data-why="-1">None of these. Skip.</button></div>`,
    );
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-why]');
      if (!b) return;
      const i = +b.dataset.why;
      closeModal();
      if (i < 0) onDone(0, '');
      else onDone(w.o[i][0], w.o[i][1]);
    });
  }

  // ---------- the mirror ----------
  // read = { proto, axes: [{ lean: -1..1 (plus = first letter), note }], cores: votes[10], coreNotes: [], caveat }
  function showMirror(el, read) {
    const letters = read.axes.map((x, i) => (x.lean > 0.04 ? AXES[i].a : x.lean < -0.04 ? AXES[i].b : null));
    const conf = read.axes.map((x) => Math.round(50 + Math.min(1, Math.abs(x.lean)) * 50));
    const total = read.cores.reduce((a, b) => a + b, 0);
    const ranked = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => read.cores[v] > 0).sort((a, b) => read.cores[b] - read.cores[a]);
    const topCore = ranked[0] || null;
    const mirrorGuess = { letters: letters.slice(), core: topCore };
    const state = { stage: 'read', guess: { letters: letters.slice(), core: topCore }, final: null };

    function glass(face) {
      return `<div class="mirror-glass"><img src="../tarot/m00.jpg" alt="The Fool, 1909 tarot" /><div class="crack"></div><div class="face">${esc(face || '')}</div></div>`;
    }
    function coreRows() {
      if (!total) return '<p class="dim">It cannot tell what drives you yet.</p>';
      return (
        '<div class="mirror-cores">' +
        ranked
          .slice(0, 3)
          .map((v) => {
            const pct = Math.round((read.cores[v] / total) * 100);
            return `<div class="mirror-core"><span>${CORES[v].roman} ${CORES[v].vice}</span><div class="meter gold"><i style="width:${pct}%"></i></div><span class="mono">${pct}%</span></div>`;
          })
          .join('') +
        '</div>'
      );
    }
    function render() {
      if (state.stage === 'read') {
        const full = letters.every(Boolean);
        const sure = total >= 3 && topCore && read.cores[topCore] / total >= 0.5;
        el.innerHTML = `<div class="mirror">${glass(full ? code(letters) : '')}<div>
          <div class="label">The mirror clears a little</div>
          <h1>It thinks you are</h1>
          <div class="mirror-code">${letters
            .map(
              (l, i) =>
                `<div class="mirror-letter"><b class="${l ? '' : 'unk'}">${l || '?'}</b><div class="meter"><i style="width:${l ? conf[i] : 0}%"></i></div><small>${l ? conf[i] + '% sure' : 'no read'}</small></div>`,
            )
            .join('')}</div>
          ${full ? `<h3 class="gilt">${esc(tradeOf(letters))}</h3>` : '<p class="dim">Some letters are still dark.</p>'}
          <div class="label" style="margin-top:16px">And underneath</div>
          ${
            topCore
              ? `<p style="font-size:22px;margin:4px 0 0">${CORES[topCore].roman} ${CORES[topCore].vice}. You seem to want ${CORES[topCore].want}. <span class="dim">(${sure ? 'fairly sure' : 'a guess'})</span></p>`
              : ''
          }
          ${coreRows()}
          <details open><summary class="label" style="cursor:pointer">What it saw</summary><ul>${read.axes
            .map((x) => `<li>${esc(x.note)}</li>`)
            .join('')}${(read.coreNotes || []).map((n) => `<li>${esc(n)}</li>`).join('')}</ul></details>
          ${read.caveat ? `<p class="dim" style="font-style:italic">${esc(read.caveat)}</p>` : ''}
          <div class="row" style="margin-top:8px">
            <button type="button" class="btn primary" data-m="accept" ${full && topCore ? '' : 'disabled'}>That's me</button>
            <button type="button" class="btn" data-m="choose">${full && topCore ? 'Not quite. I choose.' : 'Fill in the rest myself'}</button>
            <button type="button" class="btn" data-m="notyet">Not yet</button>
          </div>
          <p class="credit">Tarot art by Pamela Colman Smith, 1909, public domain.</p>
        </div></div>`;
      } else if (state.stage === 'choose') {
        el.innerHTML = `<div class="mirror">${glass(code(state.guess.letters))}<div>
          <div class="label">Your own answer</div><h1>Who are you?</h1>
          <p class="dim">The mirror's guess is filled in. Change what is wrong.</p>
          ${pickerHtml(state.guess)}
          <div class="row" style="margin-top:14px">
            <button type="button" class="btn primary" data-m="mine" ${guessDone(state.guess) ? '' : 'disabled'}>This is me</button>
            <button type="button" class="btn" data-m="back">Back</button>
          </div></div></div>`;
      } else {
        const f = state.final;
        const mg = `${code(mirrorGuess.letters)} · ${coreLabel(mirrorGuess.core)}`;
        let text;
        if (f.kind === 'notyet') {
          text = `Not yet. You stay Jack of No Trades a while longer. The mirror keeps its guess to itself: ${mg}.`;
        } else {
          const agree =
            f.guess.letters.filter((l, i) => l === mirrorGuess.letters[i]).length +
            (f.guess.core === mirrorGuess.core ? 1 : 0);
          text =
            (f.kind === 'accept' ? 'You take the mirror at its word. ' : 'You choose for yourself. ') +
            `You leave tonight as <b class="gilt">${code(f.guess.letters)} · ${coreLabel(f.guess.core)}</b>, ${esc(tradeOf(f.guess.letters))}.` +
            (f.kind === 'mine' ? ` <span class="dim">The mirror had said ${mg}. You agreed on ${agree} of 5.</span>` : '');
        }
        el.innerHTML = `<div class="mirror">${glass(f.kind === 'notyet' ? '' : code(f.guess.letters))}<div>
          <div class="label">The night ends</div><h1>${f.kind === 'notyet' ? 'Jack of No Trades' : 'A face in the glass'}</h1>
          <p class="final">${text}</p>
          <p class="dim">Playtest: did the read feel like you? Did you want to be told, or to choose?</p>
          <div class="row"><button type="button" class="btn primary" data-m="again">Play again</button><a class="btn" href="./index.html" style="text-decoration:none">All prototypes</a></div>
          <p class="credit">Tarot art by Pamela Colman Smith, 1909, public domain.</p>
        </div></div>`;
      }
    }
    function finish(kind, guess) {
      state.final = { kind, guess: guess ? { letters: guess.letters.slice(), core: guess.core } : null };
      saveResult(read.proto, {
        mirror: `${code(mirrorGuess.letters)} ${coreLabel(mirrorGuess.core)}`,
        chosen: kind === 'notyet' ? 'Not yet' : `${code(guess.letters)} ${coreLabel(guess.core)}`,
        how: kind,
      });
      state.stage = 'done';
      render();
    }
    el.onclick = (e) => {
      if (state.stage === 'choose' && pickerClick(e.target, state.guess)) return render();
      const b = e.target.closest('[data-m]');
      if (!b) return;
      const a = b.dataset.m;
      if (a === 'accept') finish('accept', mirrorGuess);
      else if (a === 'choose') {
        state.stage = 'choose';
        render();
      } else if (a === 'back') {
        state.stage = 'read';
        render();
      } else if (a === 'mine') finish('mine', state.guess);
      else if (a === 'notyet') finish('notyet', null);
      else if (a === 'again') location.href = location.pathname;
    };
    render();
    window.scrollTo(0, 0);
  }

  function saveResult(proto, r) {
    try {
      const all = JSON.parse(localStorage.getItem('jnt.proto.results') || '[]');
      all.push({ proto, at: new Date().toISOString(), ...r });
      localStorage.setItem('jnt.proto.results', JSON.stringify(all.slice(-30)));
    } catch {
      /* storage is optional */
    }
  }

  window.JNT = {
    rng,
    seedFromUrl,
    AXES,
    CORES,
    TRADES,
    SITTERS,
    SUIT_GLYPH,
    SUIT_NAME,
    TEMPER_SUIT,
    temperOf,
    TALK,
    TILT_LINE,
    WHY,
    rollSitters,
    code,
    coreLabel,
    tradeOf,
    esc,
    clamp,
    times,
    modal,
    closeModal,
    rankTxt,
    cardTxt,
    cardHtml,
    tilesHtml,
    pickerHtml,
    pickerClick,
    guessDone,
    askWhy,
    showMirror,
  };
})();
