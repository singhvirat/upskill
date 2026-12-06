/* ================= Course engine (shared) ================= */
const root = document.getElementById("root");
if (COURSE.accent) {
  const r = document.documentElement.style;
  r.setProperty("--course-accent", COURSE.accent[0]); r.setProperty("--course-accent-soft", COURSE.accent[1]);
  r.setProperty("--course-accent-dark", COURSE.accent[2]); r.setProperty("--course-accent-soft-dark", COURSE.accent[3]);
}

/* ---------- state ---------- */
let S;
try { S = JSON.parse(document.getElementById("state").textContent); } catch (e) { S = {}; }
const DEFAULTS = { v: 2, quiz: {}, solved: {}, done: {}, tasks: {}, review: {}, exam: {}, updatedAt: 0 };
S = Object.assign({}, DEFAULTS, COURSE.stateDefaults || {}, S);
["quiz", "solved", "done", "tasks", "review", "exam"].forEach(function (k) { if (!S[k] || typeof S[k] !== "object") S[k] = {}; });
const LS_KEY = COURSE.key + "-state";
const VIEW_KEY = COURSE.key + "-view";
function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
function ssGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
function ssSet(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) {} }
try {
  const local = JSON.parse(lsGet(LS_KEY) || "null");
  if (local && local.updatedAt > S.updatedAt) S = Object.assign(S, local);
} catch (e) {}

let view = { tab: "course", route: "home" };
try { const sv = JSON.parse(ssGet(VIEW_KEY) || lsGet(VIEW_KEY) || "null"); if (sv) view = Object.assign(view, sv); } catch (e) {}
readHash();
function readHash() {
  const h = location.hash || "";
  let m;
  if ((m = /^#lesson-([a-z0-9-]+)$/.exec(h))) { view.tab = "course"; view.route = m[1]; }
  else if ((m = /^#tab-([a-z0-9-]+)$/.exec(h))) { view.tab = m[1]; }
  else if (h === "#home") { view.tab = "course"; view.route = "home"; }
}
const ui = {};

/* ---------- helpers ---------- */
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function codeHtml(src) {
  return esc(src).split("\n").map(function (line) {
    if (/^\s*(--|\/\/|#)\s/.test(line) || /^\s*(--|\/\/)$/.test(line)) return '<span class="cm">' + line + "</span>";
    const m = /^(.*?)(\s+(?:--|\/\/)\s.*)$/.exec(line);
    if (m && !/['"][^'"]*$/.test(m[1])) return m[1] + '<span class="cm">' + m[2] + "</span>";
    return line;
  }).join("\n");
}
function codeBlock(src, lang) {
  return '<div class="code"><span class="lang">' + esc(lang || "") + '</span><button class="copy" type="button" data-act="copy">Copy</button><pre><code>' + codeHtml(src) + "</code></pre></div>";
}
function today() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function seedShuffle(arr, seedStr) {
  let seed = 0; for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { seed = (seed * 1103515245 + 12345) >>> 0; const j = seed % (i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; }
  // never start already solved
  if (a.every(function (v, i) { return v === arr[i]; }) && a.length > 1) { const t = a[0]; a[0] = a[1]; a[1] = t; }
  return a;
}
function allLessons() { return COURSE.units.reduce(function (a, u) { return a.concat(u.lessons.map(function (l) { l.unit = u; return l; })); }, []); }
const LESSONS = allLessons();
logActivity(Object.keys(S.done).map(function (k) { return S.done[k]; }).concat(S.exam && S.exam.date ? [S.exam.date] : []));
/* Vary answer positions: stable per block id. Exams always; lesson quizzes/scenarios when the course opts in.
   Answers already stored under the old order are converted once, so progress and XP stay correct. */
function permFor(n, id) {
  let sd = 0; for (let i = 0; i < id.length; i++) sd = (sd * 31 + id.charCodeAt(i)) >>> 0;
  const a = []; for (let i = 0; i < n; i++) a.push(i);
  for (let i = n - 1; i > 0; i--) { sd = (sd * 1103515245 + 12345) >>> 0; const j = Math.floor((sd / 4294967296) * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
if (COURSE.exam) COURSE.exam.questions.forEach(function (q, qi) {
  const p = permFor(q.options.length, "exam-" + COURSE.key + "-" + qi), o = q.options;
  q.options = p.map(function (i) { return o[i]; }); q.answer = p.indexOf(q.answer);
});
if (COURSE.shuffleQuizzes) {
  const migrate = !S.quizOrder;
  LESSONS.forEach(function (l) { l.blocks.forEach(function (b) {
    if (b.t === "quiz") {
      const p = permFor(b.options.length, b.id), o = b.options;
      b.options = p.map(function (i) { return o[i]; }); b.answer = p.indexOf(b.answer);
      if (migrate && S.quiz[b.id] !== undefined) S.quiz[b.id] = p.indexOf(S.quiz[b.id]);
    } else if (b.t === "scenario") {
      const p = permFor(b.choices.length, b.id), c = b.choices;
      b.choices = p.map(function (i) { return c[i]; });
    }
  }); });
  if (migrate) { S.quizOrder = 1; lsSet(LS_KEY, JSON.stringify(S)); }
}
function findLesson(id) { return LESSONS.find(function (l) { return l.id === id; }); }
function gameBlocks(l) { return l.blocks.filter(function (b) { return b.id && b.t !== "quiz" && b.t !== "task"; }); }
function quizBlocks(l) { return l.blocks.filter(function (b) { return b.t === "quiz"; }); }

/* ---------- XP & levels ---------- */
function xpTotal() {
  let x = 0;
  LESSONS.forEach(function (l) {
    l.blocks.forEach(function (b) {
      if (b.t === "quiz" && S.quiz[b.id] === b.answer) x += 10;
      else if (b.t === "task" && S.tasks[b.id]) x += 5;
      else if (b.id && S.solved[b.id]) x += 20;
    });
    if (S.done[l.id]) x += 30;
  });
  Object.keys(S.review).forEach(function (k) { x += 2 * Math.min(5, S.review[k].hits || 0); });
  if (COURSE.exam && S.exam.best >= (COURSE.exam.pass || 80)) x += 50;
  if (COURSE.xpExtra) x += COURSE.xpExtra(S);
  return x;
}
function levelInfo(x) {
  const L = COURSE.levels;
  let i = 0;
  while (i + 1 < L.length && x >= L[i + 1].xp) i++;
  const cur = L[i], next = L[i + 1];
  return { n: i + 1, name: cur.name, cur: cur.xp, next: next ? next.xp : null, nextName: next ? next.name : null };
}

/* ---------- saving ---------- */
let artifactApi = null, saveMode = "local", saveTimer = null, saveStatus = "idle";
function persistView() { const v = JSON.stringify({ tab: view.tab, route: view.route, scrollY: view.scrollY }); ssSet(VIEW_KEY, v); lsSet(VIEW_KEY, v); }
function buildDocument() {
  const json = JSON.stringify(S).replace(/</g, "\\u003c");
  return "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n" + COURSE.head +
    "\n<style id=\"css\">" + document.getElementById("css").textContent + "</style>\n</head>\n<body>\n<div id=\"root\"></div>\n" +
    "<script id=\"state\" type=\"application/json\">" + json + "<\/script>\n" +
    "<script id=\"app\">" + document.getElementById("app").textContent + "<\/script>\n</body>\n</html>\n";
}
/* Shared study activity across all courses (same browser + address): { "YYYY-MM-DD": actions }. Feeds the home page streak. */
function logActivity(seedDays) {
  try {
    const act = JSON.parse(lsGet("upskill-activity") || "{}");
    if (seedDays) seedDays.forEach(function (d) { if (/^\d{4}-\d{2}-\d{2}$/.test(d) && !act[d]) act[d] = 1; });
    else act[today()] = (act[today()] || 0) + 1;
    const keys = Object.keys(act).sort(); while (keys.length > 400) delete act[keys.shift()];
    lsSet("upskill-activity", JSON.stringify(act));
  } catch (e) {}
}
function changed() {
  S.updatedAt = Date.now();
  logActivity();
  lsSet(LS_KEY, JSON.stringify(S));
  if (saveMode !== "page") { renderSave(); return; }
  saveStatus = "pending"; renderSave();
  schedule();
}
function schedule() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 4000); }
function bump() { if (saveStatus === "pending") schedule(); }
document.addEventListener("pointerdown", bump, true);
document.addEventListener("keydown", bump, true);
function flush() {
  if (!artifactApi) return;
  saveStatus = "saving"; renderSave();
  view.scrollY = window.scrollY; persistView();
  Promise.resolve().then(function () { return artifactApi.publish(buildDocument()); })
    .then(function () { saveStatus = "saved"; renderSave(); })
    .catch(function (err) {
      const code = String(err && (err.code || err.name || err.message) || "");
      if (/not_granted|not_writer/.test(code)) saveMode = "local";
      saveStatus = "error"; renderSave();
    });
}
function renderSave() {
  const el = document.getElementById("save");
  if (!el) return;
  let cls = "save", txt;
  if (saveMode === "page") {
    if (saveStatus === "pending" || saveStatus === "saving") { cls += " busy"; txt = "Saving your progress…"; }
    else if (saveStatus === "error") txt = "Couldn't save to the page; kept in this browser";
    else { cls += " ok"; txt = "Progress saved to this page"; }
  } else txt = "Progress saves in this browser";
  el.className = cls;
  el.innerHTML = '<span class="dot"></span>' + esc(txt);
}

/* ---------- block renderers ---------- */
const R = {};
R.story = function (b) {
  return '<section class="card story"><span class="tag">' + esc(b.tag || "Story time") + "</span>" + (b.title ? "<h3>" + esc(b.title) + "</h3>" : "") +
    '<div class="prose">' + b.text.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div></section>";
};
R.text = function (b) {
  return '<section class="card">' + (b.title ? "<h3>" + esc(b.title) + "</h3>" : "") + '<div class="prose">' + b.text.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>" +
    (b.code ? codeBlock(b.code, b.lang) : "") + (b.after ? '<div class="prose">' + b.after.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>" : "") + "</section>";
};
R.points = function (b) {
  return '<section class="card points"><h3>' + esc(b.title || "Remember this") + "</h3><ul>" + b.items.map(function (i) { return "<li>" + i + "</li>"; }).join("") + "</ul></section>";
};
R.tip = function (b) { return '<section class="card tip"><p><b>' + esc(b.label || "Pro tip") + ":</b> " + b.text + "</p></section>"; };
R.code = function (b) { return '<section class="card">' + (b.title ? "<h3>" + esc(b.title) + "</h3>" : "") + (b.before ? "<p>" + b.before + "</p>" : "") + codeBlock(b.code, b.lang) + (b.note ? "<p class=\"muted\">" + b.note + "</p>" : "") + "</section>"; };
R.table = function (b) {
  return '<section class="card">' + (b.title ? "<h3>" + esc(b.title) + "</h3>" : "") + '<div class="scroll-x"><table class="tt"><thead><tr>' + b.head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") +
    "</tr></thead><tbody>" + b.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div></section>";
};
R.task = function (b) {
  const on = !!S.tasks[b.id];
  return '<section class="card"><span class="eyebrow">Try it for real · +5 XP</span><label class="task"><input type="checkbox" data-act="task" data-id="' + b.id + '" id="task-' + b.id + '"' + (on ? " checked" : "") + "><span>" + b.text + "</span></label></section>";
};
function gameShell(b, kind, inner) {
  const solved = !!S.solved[b.id];
  return '<section class="card game' + (solved ? " solved" : "") + '" id="g-' + b.id + '"><div class="gh"><span class="kind">' + esc(kind) + '</span><span class="pill' + (solved ? " good" : " gold") + '">' + (solved ? "Solved · +20 XP" : "+20 XP") + "</span></div>" +
    (b.title ? "<h3>" + esc(b.title) + "</h3>" : "") + (b.prompt ? "<p>" + b.prompt + "</p>" : "") + inner + "</section>";
}
R.quiz = function (b) {
  const chosen = S.quiz[b.id];
  const answered = chosen !== undefined;
  let h = '<section class="card game' + (answered && chosen === b.answer ? " solved" : "") + '" id="g-' + b.id + '"><div class="gh"><span class="kind">Quick quiz</span><span class="pill' + (answered ? (chosen === b.answer ? " good" : "") : " gold") + '">' +
    (answered ? (chosen === b.answer ? "Correct · +10 XP" : "Answered") : "+10 XP · first try counts") + "</span></div><h3>" + b.q + '</h3><div class="opts">';
  b.options.forEach(function (o, i) {
    let cls = "opt";
    if (answered) { if (i === b.answer) cls += " right"; else if (i === chosen) cls += " wrong"; }
    h += '<button type="button" class="' + cls + '" data-act="quiz" data-id="' + b.id + '" data-i="' + i + '"' + (answered ? " disabled" : "") + '><span class="k">' + "ABCDEF"[i] + "</span><span>" + o + "</span></button>";
  });
  h += "</div>";
  if (answered) h += '<div class="fb ' + (chosen === b.answer ? "good" : "bad") + '"><p><b>' + (chosen === b.answer ? pick(["Nice!", "Exactly.", "Spot on.", "You got it."], b.id) : "Not quite.") + "</b> " + b.explain + "</p></div>";
  return h + "</section>";
};
function pick(arr, seed) { let n = 0; for (let i = 0; i < seed.length; i++) n += seed.charCodeAt(i); return arr[n % arr.length]; }

R.sort = function (b) {
  const st = ui[b.id] = ui[b.id] || { place: {}, checked: false };
  const solved = !!S.solved[b.id];
  let inner = '<div class="sortboard" style="--cols:' + b.buckets.length + '">';
  b.buckets.forEach(function (name, bi) {
    inner += '<div class="bucket"><h4>' + esc(name) + "</h4>";
    b.items.forEach(function (it, ii) {
      const placed = solved ? it[1] : st.place[ii];
      if (placed !== bi) return;
      let cls = "chipitem";
      if (solved || st.checked) cls += (it[1] === bi ? " right" : " wrong");
      inner += '<div class="' + cls + '"><span>' + it[0] + "</span>" + (!solved ? '<button type="button" class="mini" data-act="sort-undo" data-id="' + b.id + '" data-i="' + ii + '">↩</button>' : "") + "</div>";
    });
    inner += "</div>";
  });
  inner += "</div>";
  if (!solved) {
    const left = b.items.map(function (it, ii) { return ii; }).filter(function (ii) { return st.place[ii] === undefined; });
    const order = seedShuffle(left, b.id);
    if (order.length) {
      inner += '<div class="pool"><span class="muted">Where does each one go?</span>';
      order.forEach(function (ii) {
        inner += '<div class="chipitem"><span>' + b.items[ii][0] + '</span><span class="row">' + b.buckets.map(function (name, bi) {
          return '<button type="button" class="mini" data-act="sort-put" data-id="' + b.id + '" data-i="' + ii + '" data-b="' + bi + '">→ ' + esc(b.short ? b.short[bi] : name) + "</button>";
        }).join("") + "</span></div>";
      });
      inner += "</div>";
    } else if (!st.checked) {
      inner += '<div class="row"><button type="button" class="btn primary" data-act="sort-check" data-id="' + b.id + '">Check my answers</button></div>';
    }
    if (st.checked) {
      const wrong = b.items.filter(function (it, ii) { return st.place[ii] !== it[1]; });
      inner += '<div class="fb bad"><p><b>' + wrong.length + " to fix.</b> " + wrong.map(function (it) { return it[2] ? it[2] : ""; }).filter(Boolean).join(" ") + '</p></div><div class="row"><button type="button" class="btn" data-act="sort-retry" data-id="' + b.id + '">Move the red ones and check again</button></div>';
    }
  } else {
    inner += '<div class="fb good"><p><b>All sorted!</b> ' + (b.explain || "") + "</p></div>";
  }
  return gameShell(b, b.kind || "Sort it out", inner);
};

R.order = function (b) {
  const solved = !!S.solved[b.id];
  const st = ui[b.id] = ui[b.id] || { seq: seedShuffle(b.steps.map(function (s, i) { return i; }), b.id), checked: false, ok: false };
  const seq = solved ? b.steps.map(function (s, i) { return i; }) : st.seq;
  let inner = '<div class="orderlist">';
  seq.forEach(function (si, pos) {
    let cls = "chipitem";
    if (solved) cls += " right"; else if (st.checked) cls += (si === pos ? " right" : " wrong");
    inner += '<div class="' + cls + '"><span class="txt">' + b.steps[si] + "</span>" + (!solved ? '<span class="row"><button type="button" class="mini" data-act="ord-up" data-id="' + b.id + '" data-p="' + pos + '" aria-label="Move up">↑</button><button type="button" class="mini" data-act="ord-down" data-id="' + b.id + '" data-p="' + pos + '" aria-label="Move down">↓</button></span>' : "") + "</div>";
  });
  inner += "</div>";
  if (!solved) {
    inner += '<div class="row"><button type="button" class="btn primary" data-act="ord-check" data-id="' + b.id + '">Check the order</button></div>';
    if (st.checked) inner += '<div class="fb bad"><p><b>Close, but not yet.</b> Green ones are in the right place. ' + (b.hint || "") + "</p></div>";
  } else inner += '<div class="fb good"><p><b>Perfect order!</b> ' + (b.explain || "") + "</p></div>";
  return gameShell(b, b.kind || "Put in order", inner);
};

R.match = function (b) {
  const solved = !!S.solved[b.id];
  const st = ui[b.id] = ui[b.id] || { sel: null, done: {}, wrong: null, right: seedShuffle(b.pairs.map(function (p, i) { return i; }), b.id + "r") };
  let inner = '<div class="matchgrid"><div class="col">';
  b.pairs.forEach(function (p, i) {
    const d = solved || st.done[i];
    inner += '<button type="button" class="mbtn' + (d ? " paired" : st.sel === i ? " sel" : "") + '" data-act="m-left" data-id="' + b.id + '" data-i="' + i + '"' + (d ? " disabled" : "") + ">" + p[0] + "</button>";
  });
  inner += '</div><div class="col">';
  st.right.forEach(function (ri) {
    const d = solved || st.done[ri];
    inner += '<button type="button" class="mbtn' + (d ? " paired" : st.wrong === ri ? " shake" : "") + '" data-act="m-right" data-id="' + b.id + '" data-i="' + ri + '"' + (d ? " disabled" : "") + ">" + b.pairs[ri][1] + "</button>";
  });
  inner += "</div></div>";
  if (solved) inner += '<div class="fb good"><p><b>All matched!</b> ' + (b.explain || "") + "</p></div>";
  else inner += '<p class="muted">' + (st.wrong !== null ? "Not that one. Try another." : st.sel !== null ? "Now pick its partner on the right." : "Pick an item on the left, then its partner on the right.") + "</p>";
  return gameShell(b, b.kind || "Match the pairs", inner);
};

R.scenario = function (b) {
  const solved = !!S.solved[b.id];
  const st = ui[b.id] = ui[b.id] || { tried: {} };
  let inner = '<div class="opts">';
  b.choices.forEach(function (c, i) {
    let cls = "opt";
    if (st.tried[i] || (solved && c[1])) cls += c[1] ? " right" : " wrong";
    inner += '<button type="button" class="' + cls + '" data-act="scn" data-id="' + b.id + '" data-i="' + i + '"' + (solved ? " disabled" : "") + '><span class="k">' + "ABCDEF"[i] + "</span><span>" + c[0] + "</span></button>";
  });
  inner += "</div>";
  const last = st.last;
  if (solved) {
    const good = b.choices.find(function (c) { return c[1]; });
    inner += '<div class="fb good"><p><b>Good call.</b> ' + good[2] + "</p></div>";
  } else if (last !== undefined) {
    inner += '<div class="fb bad"><p><b>Hmm, think again.</b> ' + b.choices[last][2] + "</p></div>";
  }
  return gameShell(b, b.kind || "What would you do?", inner);
};

R.terminal = function (b) {
  const solved = !!S.solved[b.id];
  const st = ui[b.id] = ui[b.id] || { n: solved ? b.steps.length : 1 };
  const n = Math.min(st.n, b.steps.length);
  let inner = '<div class="term" aria-live="polite">';
  b.steps.slice(0, n).forEach(function (s) {
    const k = Object.keys(s)[0];
    inner += '<div class="ln ' + (k === "you" ? "you" : k === "cl" ? "cl" : k === "tool" ? "tool" : "note") + '">' + esc(s[k]) + "</div>";
  });
  inner += "</div>";
  inner += '<div class="row">' + (n < b.steps.length ? '<button type="button" class="btn primary" data-act="term-next" data-id="' + b.id + '">Next step ▸</button><button type="button" class="btn" data-act="term-all" data-id="' + b.id + '">Show all</button>' : '<button type="button" class="btn" data-act="term-reset" data-id="' + b.id + '">Replay</button>') +
    '<span class="muted">Step ' + n + " of " + b.steps.length + "</span></div>";
  return gameShell(b, b.kind || "Watch a session", inner);
};

R.w = function (b) { return COURSE.widgets[b.w].render(b, ctx); };
R.spot = function (b) {
  const st = ui[b.id] = ui[b.id] || { picked: {}, checked: false };
  const solved = !!S.solved[b.id];
  let inner = '<div class="code" style="padding:8px"><div style="display:flex;flex-direction:column;gap:2px">';
  b.lines.forEach(function (l, i) {
    const on = solved ? l[1] : st.picked[i];
    const good = (st.checked || solved) && l[1] && on;
    inner += '<button type="button" data-act="gspot" data-id="' + b.id + '" data-i="' + i + '"' + (solved ? " disabled" : "") + ' style="text-align:left;width:100%;white-space:pre-wrap;font:12.5px/1.5 var(--font-mono);color:var(--code-ink);padding:3px 6px;border-radius:5px;cursor:pointer;background:' + (good ? "#1c3326" : on ? "#3a2420" : "transparent") + ";border:1px solid " + (good ? "#3f8a5a" : on ? "#a6493e" : "transparent") + '">' + esc(l[0] || " ") + "</button>";
  });
  inner += "</div></div>";
  const real = b.lines.filter(function (l) { return l[1]; });
  if (solved) inner += '<div class="fb good"><p><b>Sharp review!</b> ' + real.map(function (l) { return l[2]; }).join(" ") + "</p></div>";
  else {
    inner += '<div class="row"><button type="button" class="btn primary" data-act="gspot-check" data-id="' + b.id + '">Check my review</button><span class="muted">' + Object.keys(st.picked).filter(function (k) { return st.picked[k]; }).length + " flagged · " + real.length + " real problems hidden</span></div>";
    if (st.checked) {
      const missed = b.lines.filter(function (l, i) { return l[1] && !st.picked[i]; }).length, extra = b.lines.filter(function (l, i) { return !l[1] && st.picked[i]; }).length;
      inner += '<div class="fb bad"><p>' + (missed ? "<b>" + missed + " still hiding.</b> " : "") + (extra ? "<b>" + extra + " flagged line" + (extra > 1 ? "s are" : " is") + " fine.</b> " : "") + (b.hint || "") + "</p></div>";
    }
  }
  return gameShell(b, b.kind || "Spot the problems", inner);
};


function renderBlock(b) { const f = R[b.t]; return f ? f(b) : ""; }

/* ---------- views ---------- */
function nextLesson() { return LESSONS.find(function (l) { return !S.done[l.id]; }); }
function render() {
  const x = xpTotal(), lv = levelInfo(x);
  const pct = lv.next ? Math.round(100 * (x - lv.cur) / (lv.next - lv.cur)) : 100;
  const home = /^https?:/.test(location.protocol) ? '<a href="../" class="home-back" style="font-size:13px;text-decoration:none">← All courses</a>' : "";
  try {
    const nx = nextLesson();
    lsSet("upskill-summary-" + COURSE.key, JSON.stringify({ title: COURSE.title, lessons: LESSONS.length, done: LESSONS.filter(function (l) { return S.done[l.id]; }).length, xp: x, level: lv.name, exam: S.exam.best, hasExam: !!COURSE.exam, examPass: COURSE.exam ? (COURSE.exam.pass || 80) : null, nextId: nx ? nx.id : null, nextTitle: nx ? nx.title : null, due: dueCards().length, updatedAt: S.updatedAt }));
  } catch (e) {}
  let h = '<div class="wrap"><header class="top"><div class="brand">' + home + '<h1>' + esc(COURSE.title) + "</h1><p>" + esc(COURSE.tagline) + '</p></div>' +
    '<div class="row" style="gap:14px"><div class="xpbox" title="Level ' + lv.n + '"><div class="lvl">' + lv.n + '</div><div class="xpinfo"><b>' + esc(lv.name) + "</b><div class=\"bar\"><i style=\"width:" + pct + '%"></i></div><small>' + x + " XP" + (lv.next ? " · " + (lv.next - x) + " XP to " + esc(lv.nextName) : " · max level!") + '</small></div></div><div id="save" class="save"></div></div></header>';
  h += '<nav class="tabs" role="tablist">' + [{ id: "course", label: "Course" }, { id: "review", label: "Review" + (dueCards().length ? " (" + dueCards().length + ")" : "") }].concat(COURSE.exam ? [{ id: "exam", label: "Final exam" }] : []).concat(COURSE.tabs || []).map(function (t) {
    return '<button type="button" role="tab" data-act="tab" data-tab="' + t.id + '" aria-selected="' + (view.tab === t.id) + '">' + esc(t.label) + "</button>";
  }).join("") + "</nav>";
  if (view.tab === "course") h += view.route === "home" || !findLesson(view.route) ? renderHome() : renderLesson(findLesson(view.route));
  else if (view.tab === "review") h += renderReview();
  else if (view.tab === "exam" && COURSE.exam) h += renderExam();
  else { const t = (COURSE.tabs || []).find(function (t) { return t.id === view.tab; }); h += t ? t.render(ctx) : ""; }
  h += "</div>";
  root.innerHTML = h;
  renderSave();
  if (COURSE.afterRender) COURSE.afterRender(ctx);
}
function renderRail(cur) {
  let h = '<aside class="rail" aria-label="Lessons"><button type="button" class="lk home-link" data-act="go" data-to="home" aria-current="' + (!cur) + '"><span class="st" style="border:0">⌂</span><span class="t">Course home</span></button>';
  COURSE.units.forEach(function (u) {
    const d = u.lessons.filter(function (l) { return S.done[l.id]; }).length;
    h += '<div class="unit-label"><span>' + esc(u.title) + "</span><span>" + d + "/" + u.lessons.length + "</span></div>";
    u.lessons.forEach(function (l) {
      h += '<button type="button" class="lk' + (S.done[l.id] ? " done" : "") + '" data-act="go" data-to="' + l.id + '" aria-current="' + (cur && cur.id === l.id) + '"><span class="st">' + (S.done[l.id] ? "✓" : "") + '</span><span class="t">' + esc(l.title) + "<small>" + esc(l.sub || "") + "</small></span></button>";
    });
  });
  return h + "</aside>";
}
function renderHome() {
  const nl = nextLesson();
  const doneN = LESSONS.filter(function (l) { return S.done[l.id]; }).length;
  let h = '<div class="layout">' + renderRail(null) + '<main class="stage">';
  h += '<section class="card"><div class="hero"><div><span class="eyebrow">' + esc(COURSE.heroEyebrow || "Welcome aboard") + "</span><h2>" + esc(COURSE.heroTitle) + "</h2><p>" + COURSE.heroText + '</p><div class="row" style="margin-top:14px">' +
    (nl ? '<button type="button" class="btn primary big" data-act="go" data-to="' + nl.id + '">' + (doneN ? "Continue: " : "Start: ") + esc(nl.title) + " →</button>" : '<span class="pill good">Course complete! 🎉</span>') +
    '</div></div><div class="prose"><p><b>' + doneN + " of " + LESSONS.length + ' lessons done</b></p><div class="bar"><i style="width:' + Math.round(100 * doneN / LESSONS.length) + '%"></i></div>' +
    '<p class="muted">Each lesson: a short story, a mini-game or playground, a quick quiz, and one small task to try at work. About 10–15 minutes.</p></div></div></section>';
  h += '<section class="units">';
  COURSE.units.forEach(function (u) {
    const d = u.lessons.filter(function (l) { return S.done[l.id]; }).length;
    const first = u.lessons.find(function (l) { return !S.done[l.id]; }) || u.lessons[0];
    h += '<button type="button" class="card unit" data-act="go" data-to="' + first.id + '"><span class="eyebrow">' + esc(u.title) + "</span><h3>" + esc(u.name) + "</h3><p>" + esc(u.blurb) + '</p><div class="bar"><i style="width:' + Math.round(100 * d / u.lessons.length) + '%"></i></div><small class="muted">' + d + " of " + u.lessons.length + " lessons</small></button>";
  });
  h += "</section>";
  h += '<section class="card"><h3>Badges</h3><div class="badges">' + COURSE.units.map(function (u) {
    const on = u.lessons.every(function (l) { return S.done[l.id]; });
    return '<span class="badge' + (on ? " on" : "") + '"><i>' + (on ? "★" : "·") + "</i>" + esc(u.badge) + "</span>";
  }).join("") + "</div></section>";
  if (COURSE.homeExtra) h += COURSE.homeExtra(ctx);
  h += renderBackup();
  return h + "</main></div>";
}
function renderLesson(l) {
  const idx = LESSONS.indexOf(l);
  const quizzes = quizBlocks(l), games = gameBlocks(l);
  const maxXp = quizzes.length * 10 + games.length * 20 + l.blocks.filter(function (b) { return b.t === "task"; }).length * 5 + 30;
  let h = '<div class="layout">' + renderRail(l) + '<main class="stage">';
  h += '<section class="card lesson-head"><span class="eyebrow">' + esc(l.unit.title) + " · Lesson " + (idx + 1) + " of " + LESSONS.length + "</span><h2>" + esc(l.title) + "</h2>" + (l.goal ? '<p class="muted" style="margin:6px 0 0">' + l.goal + "</p>" : "") +
    '<div class="meta"><span class="pill">~' + (l.minutes || 12) + ' min</span><span class="pill gold">up to ' + maxXp + " XP</span>" + (S.done[l.id] ? '<span class="pill good">Completed ✓</span>' : "") + "</div></section>";
  l.blocks.forEach(function (b) { h += renderBlock(b); });
  const unanswered = quizzes.filter(function (b) { return S.quiz[b.id] === undefined; }).length;
  if (S.done[l.id]) {
    h += '<section class="card finish"><h3>Lesson complete ✓</h3><p class="muted">Finished on ' + esc(S.done[l.id]) + ". Come back any time to replay the games.</p>" + (LESSONS[idx + 1] ? '<button type="button" class="btn primary big" data-act="go" data-to="' + LESSONS[idx + 1].id + '">Next: ' + esc(LESSONS[idx + 1].title) + " →</button>" : "") + "</section>";
  } else {
    h += '<section class="card finish"><h3>Finished the lesson?</h3><p class="muted">' + (unanswered ? "Answer the " + unanswered + " remaining quiz question" + (unanswered > 1 ? "s" : "") + " to finish." : "Great work. Claim your XP and move on.") + '</p><button type="button" class="btn primary big" data-act="finish" data-id="' + l.id + '"' + (unanswered ? " disabled" : "") + ">Finish lesson · +30 XP</button></section>";
  }
  if (COURSE.deep) h += COURSE.deep(l, ctx);
  h += '<div class="lnav">' + (LESSONS[idx - 1] ? '<button type="button" class="btn" data-act="go" data-to="' + LESSONS[idx - 1].id + '">← ' + esc(LESSONS[idx - 1].title) + "</button>" : "<span></span>") +
    (LESSONS[idx + 1] ? '<button type="button" class="btn" data-act="go" data-to="' + LESSONS[idx + 1].id + '">' + esc(LESSONS[idx + 1].title) + " →</button>" : "<span></span>") + "</div>";
  return h + "</main></div>";
}

function keepScroll(fn) { const y = window.scrollY; fn(); window.scrollTo(0, y); }
function rerender() { keepScroll(render); }

function celebrate(title, sub) {
  const ov = document.createElement("div");
  ov.className = "celebrate";
  ov.innerHTML = '<div class="box" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="big">+30 XP</div><h3>' + esc(title) + '</h3><p class="muted" style="margin:0">' + esc(sub) + '</p><button type="button" class="btn primary big" id="cel-ok">Keep going</button></div>';
  document.body.appendChild(ov);
  const colors = ["var(--accent)", "var(--gold)", "var(--good)", "var(--bad)"];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[i % 4];
    c.style.animationDuration = (1.6 + Math.random() * 1.8) + "s";
    c.style.animationDelay = (Math.random() * .5) + "s";
    document.body.appendChild(c);
    setTimeout(function () { c.remove(); }, 4200);
  }
  const close = function () { ov.remove(); };
  ov.addEventListener("click", function (e) { if (e.target === ov || e.target.id === "cel-ok") close(); });
  const okb = ov.querySelector("#cel-ok"); if (okb) okb.focus();
}

/* ---------- events ---------- */
const ctx = { S: S, ui: ui, esc: esc, codeBlock: codeBlock, changed: changed, render: render, rerender: rerender, view: view, solve: solve, today: today };
function solve(id) { if (!S.solved[id]) { S.solved[id] = true; changed(); } }
function findBlock(id) {
  for (let i = 0; i < LESSONS.length; i++) { const b = LESSONS[i].blocks.find(function (x) { return x.id === id; }); if (b) return b; }
  return null;
}
function go(to) {
  view.tab = "course"; view.route = to; persistView();
  try { history.replaceState(null, "", to === "home" ? "#home" : "#lesson-" + to); } catch (e) {}
  render(); window.scrollTo(0, 0);
}
root.addEventListener("click", function (ev) {
  const t = ev.target.closest("[data-act]");
  if (!t || t.disabled) return;
  const act = t.dataset.act, id = t.dataset.id, b = id ? findBlock(id) : null;
  const st = id ? ui[id] : null;
  switch (act) {
    case "copy": {
      const txt = t.parentElement.querySelector("pre").innerText;
      try { navigator.clipboard.writeText(txt).then(function () { t.textContent = "Copied"; setTimeout(function () { t.textContent = "Copy"; }, 1200); }, function () { t.textContent = "Select & copy"; }); } catch (e) { t.textContent = "Select & copy"; }
      return;
    }
    case "tab": view.tab = t.dataset.tab; persistView(); try { history.replaceState(null, "", view.tab === "course" ? "#home" : "#tab-" + view.tab); } catch (e) {} render(); return;
    case "go": go(t.dataset.to); return;
    case "quiz": if (S.quiz[id] === undefined) { S.quiz[id] = Number(t.dataset.i); changed(); rerender(); } return;
    case "sort-put": st.place[t.dataset.i] = Number(t.dataset.b); st.checked = false; rerender(); return;
    case "sort-undo": delete st.place[t.dataset.i]; st.checked = false; rerender(); return;
    case "sort-check": {
      const ok = b.items.every(function (it, ii) { return st.place[ii] === it[1]; });
      if (ok) solve(id); else st.checked = true;
      rerender(); return;
    }
    case "sort-retry": b.items.forEach(function (it, ii) { if (st.place[ii] !== it[1]) delete st.place[ii]; }); st.checked = false; rerender(); return;
    case "ord-up": case "ord-down": {
      const p = Number(t.dataset.p), q = act === "ord-up" ? p - 1 : p + 1;
      if (q < 0 || q >= st.seq.length) return;
      const tmp = st.seq[p]; st.seq[p] = st.seq[q]; st.seq[q] = tmp; st.checked = false; rerender(); return;
    }
    case "ord-check": {
      const ok = st.seq.every(function (v, i) { return v === i; });
      if (ok) solve(id); else st.checked = true;
      rerender(); return;
    }
    case "m-left": st.sel = Number(t.dataset.i); st.wrong = null; rerender(); return;
    case "m-right": {
      const ri = Number(t.dataset.i);
      if (st.sel === null) { st.wrong = null; rerender(); return; }
      if (ri === st.sel) { st.done[ri] = true; st.sel = null; st.wrong = null; if (Object.keys(st.done).length === b.pairs.length) solve(id); }
      else st.wrong = ri;
      rerender(); return;
    }
    case "scn": { const i = Number(t.dataset.i); st.tried[i] = true; st.last = i; if (b.choices[i][1]) solve(id); rerender(); return; }
    case "term-next": st.n++; if (st.n >= b.steps.length) solve(id); rerender(); return;
    case "term-all": st.n = b.steps.length; solve(id); rerender(); return;
    case "term-reset": st.n = 1; rerender(); return;
    case "finish": {
      const l = findLesson(id);
      if (!S.done[id]) { S.done[id] = today(); changed(); }
      render();
      celebrate("Lesson complete: " + l.title, pick(COURSE.cheers, id));
      return;
    }
    default:
      if (EXTRA_ACTS[act]) { EXTRA_ACTS[act](t, ev); return; }
      if (COURSE.acts && COURSE.acts[act]) COURSE.acts[act](t, ctx, ev);
  }
});
root.addEventListener("change", function (ev) {
  const t = ev.target;
  if (t.id === "backup-file") { readBackup(t); return; }
  if (t.dataset && t.dataset.act === "task") {
    if (t.checked) S.tasks[t.dataset.id] = true; else delete S.tasks[t.dataset.id];
    changed(); rerender(); return;
  }
  if (t.dataset && t.dataset.act && COURSE.acts && COURSE.acts[t.dataset.act + ":change"]) COURSE.acts[t.dataset.act + ":change"](t, ctx, ev);
});
root.addEventListener("input", function (ev) {
  const t = ev.target;
  if (t.dataset && t.dataset.act && COURSE.acts && COURSE.acts[t.dataset.act + ":input"]) COURSE.acts[t.dataset.act + ":input"](t, ctx, ev);
});
root.addEventListener("keydown", function (ev) {
  const t = ev.target;
  if (t.dataset && t.dataset.act && COURSE.acts && COURSE.acts[t.dataset.act + ":key"]) COURSE.acts[t.dataset.act + ":key"](t, ctx, ev);
});
root.addEventListener("focusout", function (ev) {
  const t = ev.target;
  if (t.dataset && t.dataset.act && COURSE.acts && COURSE.acts[t.dataset.act + ":blur"]) COURSE.acts[t.dataset.act + ":blur"](t, ctx, ev);
});
root.addEventListener("submit", function (ev) {
  const f = ev.target;
  if (COURSE.acts && COURSE.acts["submit:" + f.id]) { ev.preventDefault(); COURSE.acts["submit:" + f.id](f, ctx, ev); }
});
window.addEventListener("hashchange", function () { readHash(); persistView(); render(); });

/* ================= Review (spaced repetition), Final exam, Backup ================= */
const BOX_DAYS = [0, 1, 3, 7, 16, 35];
function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function allQuizzes() { return LESSONS.reduce(function (a, l) { return a.concat(quizBlocks(l).map(function (q) { q.lesson = l; return q; })); }, []); }
function dueCards() {
  const t = today();
  return allQuizzes().filter(function (q) {
    if (S.quiz[q.id] === undefined) return false;
    const r = S.review[q.id];
    if (!r) return S.quiz[q.id] !== q.answer;
    return r.due <= t;
  });
}
function startReview(mode) {
  let pool;
  if (mode === "due") pool = dueCards();
  else pool = allQuizzes().filter(function (q) { return S.quiz[q.id] !== undefined; });
  pool = seedShuffle(pool, String(Date.now())).slice(0, 10);
  ui.rv = { mode: mode, queue: pool.map(function (q) { return q.id; }), i: 0, pick: null, right: 0 };
}
function renderReview() {
  const rv = ui.rv;
  const answered = allQuizzes().filter(function (q) { return S.quiz[q.id] !== undefined; }).length;
  const due = dueCards().length;
  const learned = Object.keys(S.review).filter(function (k) { return S.review[k].box >= 3; }).length;
  let h = '<div class="layout">' + renderRail(null) + '<main class="stage">';
  if (!rv || rv.i >= rv.queue.length) {
    if (rv && rv.queue.length) h += '<section class="card finish"><h3>Review done: ' + rv.right + " of " + rv.queue.length + ' right</h3><p class="muted">Cards you missed come back tomorrow. Cards you knew come back later and later: 1, 3, 7, 16, then 35 days.</p></section>';
    h += '<section class="card"><span class="eyebrow">Review · spaced repetition</span><h2>Make it stick</h2><p>Questions you got wrong come back until you know them. Each time you answer one right, it waits longer before it returns. This is the most reliable way to remember what you learn.</p>' +
      '<div class="row"><span class="pill gold">' + due + " due today</span><span class=\"pill\">" + answered + ' answered</span><span class="pill good">' + learned + " well learned</span></div>" +
      '<div class="row"><button type="button" class="btn primary big" data-act="rv-start" data-mode="due"' + (due ? "" : " disabled") + ">Review " + Math.min(10, due) + " due card" + (due === 1 ? "" : "s") + '</button><button type="button" class="btn big" data-act="rv-start" data-mode="mix"' + (answered ? "" : " disabled") + ">Practise 10 random questions</button></div>" +
      (answered ? "" : '<p class="muted">Answer some lesson quizzes first; they become your review cards.</p>') + "</section>";
    return h + "</main></div>";
  }
  const q = findBlock(rv.queue[rv.i]);
  const picked = rv.pick !== null;
  h += '<section class="card game"><div class="gh"><span class="kind">Card ' + (rv.i + 1) + " of " + rv.queue.length + '</span><span class="pill">' + esc(q.lesson.title) + "</span></div><h3>" + q.q + '</h3><div class="opts">';
  q.options.forEach(function (o, i) {
    let cls = "opt";
    if (picked) { if (i === q.answer) cls += " right"; else if (i === rv.pick) cls += " wrong"; }
    h += '<button type="button" class="' + cls + '" data-act="rv-pick" data-i="' + i + '"' + (picked ? " disabled" : "") + '><span class="k">' + "ABCDEF"[i] + "</span><span>" + o + "</span></button>";
  });
  h += "</div>";
  if (picked) h += '<div class="fb ' + (rv.pick === q.answer ? "good" : "bad") + '"><p><b>' + (rv.pick === q.answer ? "Correct." : "Not this time.") + "</b> " + q.explain + '</p></div><div class="row"><button type="button" class="btn primary" data-act="rv-next">' + (rv.i + 1 < rv.queue.length ? "Next card →" : "Finish review") + "</button></div>";
  return h + "</section></main></div>";
}
function examQuestions() { return COURSE.exam.questions; }
function renderExam() {
  const E = COURSE.exam, ex = ui.ex = ui.ex || { answers: {}, submitted: false };
  const pass = E.pass || 80, n = examQuestions().length;
  let h = '<div class="layout">' + renderRail(null) + '<main class="stage">';
  if (!ex.started) {
    const best = S.exam.best;
    h += '<section class="card"><span class="eyebrow">Final exam</span><h2>' + esc(E.title) + "</h2><p>" + n + " questions across the whole course. Pass mark: " + pass + "%. Take it as many times as you like; your best score counts. Passing earns +50 XP and your certificate.</p>" +
      (best !== undefined ? '<p><span class="pill ' + (best >= pass ? "good" : "gold") + '">Best score: ' + best + "%" + (best >= pass ? " · Passed" : "") + "</span></p>" : "") +
      '<div class="row"><button type="button" class="btn primary big" data-act="ex-start">' + (best !== undefined ? "Retake the exam" : "Start the exam") + "</button>" + (best >= pass ? '<button type="button" class="btn big" data-act="ex-cert">View certificate</button>' : "") + "</div></section>";
    if (ex.cert) h += renderCert();
    return h + "</main></div>";
  }
  const done = Object.keys(ex.answers).length;
  examQuestions().forEach(function (q, qi) {
    const a = ex.answers[qi];
    h += '<section class="card game"><div class="gh"><span class="kind">Question ' + (qi + 1) + " of " + n + "</span>" + (q.topic ? '<span class="pill">' + esc(q.topic) + "</span>" : "") + "</div><h3>" + q.q + '</h3><div class="opts">';
    q.options.forEach(function (o, i) {
      let cls = "opt";
      if (ex.submitted) { if (i === q.answer) cls += " right"; else if (i === a) cls += " wrong"; }
      else if (a === i) cls += " right";
      h += '<button type="button" class="' + cls + '" data-act="ex-pick" data-q="' + qi + '" data-i="' + i + '"' + (ex.submitted ? " disabled" : "") + '><span class="k">' + "ABCDEF"[i] + "</span><span>" + o + "</span></button>";
    });
    h += "</div>" + (ex.submitted ? '<div class="fb ' + (a === q.answer ? "good" : "bad") + '"><p>' + q.explain + "</p></div>" : "") + "</section>";
  });
  if (!ex.submitted) h += '<section class="card finish"><p class="muted">' + done + " of " + n + ' answered</p><button type="button" class="btn primary big" data-act="ex-submit"' + (done < n ? " disabled" : "") + ">Submit my answers</button></section>";
  else {
    const score = ex.score;
    h += '<section class="card finish"><h3>Your score: ' + score + "%</h3><p class=\"muted\">" + (score >= pass ? "You passed! Every question you missed is above with its explanation." : "Not yet: you need " + pass + "%. Read the explanations above, review the lessons for the topics you missed, and try again.") + '</p><div class="row"><button type="button" class="btn" data-act="ex-reset">Back to exam page</button>' + (score >= pass ? '<button type="button" class="btn primary" data-act="ex-cert">View certificate</button>' : "") + "</div></section>";
  }
  return h + "</main></div>";
}
function renderCert() {
  const name = S.certName || "";
  return '<section class="card cert" style="text-align:center;border:3px double var(--gold);padding:34px 24px;gap:10px"><span class="eyebrow" style="color:var(--gold)">Certificate of completion</span><h2 style="font-size:30px">' + esc(COURSE.title) + '</h2><p class="muted" style="margin:0 auto">This certifies that</p>' +
    '<input type="text" id="cert-name" data-act="certname" value="' + esc(name) + '" placeholder="Type your name" aria-label="Your name" style="text-align:center;font:600 24px var(--font-display);border:0;border-bottom:1px solid var(--line);background:transparent;max-width:420px;margin:0 auto;width:100%">' +
    '<p style="margin:0 auto;max-width:60ch">passed the final exam with a best score of <b>' + S.exam.best + "%</b> on " + esc(S.exam.date || today()) + ", and has completed <b>" + LESSONS.filter(function (l) { return S.done[l.id]; }).length + " of " + LESSONS.length + '</b> lessons.</p><div class="row" style="justify-content:center"><button type="button" class="btn" data-act="print">Print or save as PDF</button></div></section>';
}
function renderBackup() {
  return '<section class="card"><h3>Back up your progress</h3><p class="muted" style="margin:0">Progress is stored in this browser. Download a backup file now and then (keep it in your upskill folder), and restore it if you switch browsers or clear your data.</p><div class="row"><button type="button" class="btn" data-act="bk-export">Download backup</button><label class="btn" for="backup-file" style="cursor:pointer">Restore from file…</label><input type="file" id="backup-file" accept=".json,application/json" style="display:none"></div>' +
    (ui.bk ? ui.bk : "") + "</section>";
}
function readBackup(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = function () {
    try {
      const data = JSON.parse(String(r.result));
      if (data.course !== COURSE.key || !data.state) throw new Error("This backup is for a different course.");
      ui.pendingRestore = data.state;
      const n = Object.keys(data.state.done || {}).length;
      ui.bk = '<div class="fb info"><p>Backup from ' + esc(String(data.exportedAt || "").slice(0, 10)) + " with <b>" + n + ' lessons done</b>. Replace your current progress with it?</p><div class="row"><button type="button" class="btn primary" data-act="bk-restore">Replace my progress</button><button type="button" class="btn" data-act="bk-cancel">Cancel</button></div></div>';
    } catch (e) { ui.bk = '<div class="fb bad"><p>' + esc(e.message || "That file isn’t a valid backup.") + "</p></div>"; }
    rerender();
  };
  r.readAsText(f);
}
const EXTRA_ACTS = {
  "gspot": function (t) { const st = ui[t.dataset.id]; st.picked[t.dataset.i] = !st.picked[t.dataset.i]; st.checked = false; rerender(); },
  "gspot-check": function (t) {
    const b = findBlock(t.dataset.id), st = ui[t.dataset.id];
    if (b.lines.every(function (l, i) { return !!st.picked[i] === l[1]; })) solve(t.dataset.id); else st.checked = true;
    rerender();
  },
  "rv-start": function (t) { startReview(t.dataset.mode); rerender(); },
  "rv-pick": function (t) {
    const rv = ui.rv; if (rv.pick !== null) return;
    rv.pick = Number(t.dataset.i);
    const q = findBlock(rv.queue[rv.i]), ok = rv.pick === q.answer;
    const r = S.review[q.id] || { box: 0, hits: 0 };
    if (ok) { rv.right++; r.hits = (r.hits || 0) + 1; r.box = Math.min(5, (r.box || 0) + 1); r.due = addDays(BOX_DAYS[r.box]); }
    else { r.box = 0; r.due = addDays(1); }
    S.review[q.id] = r;
    changed(); rerender();
  },
  "rv-next": function () { ui.rv.i++; ui.rv.pick = null; render(); window.scrollTo(0, 0); },
  "ex-start": function () { ui.ex = { answers: {}, submitted: false, started: true }; render(); window.scrollTo(0, 0); },
  "ex-pick": function (t) { ui.ex.answers[t.dataset.q] = Number(t.dataset.i); rerender(); },
  "ex-submit": function () {
    const qs = examQuestions(), ex = ui.ex;
    const right = qs.filter(function (q, i) { return ex.answers[i] === q.answer; }).length;
    ex.score = Math.round(100 * right / qs.length); ex.submitted = true;
    if (S.exam.best === undefined || ex.score > S.exam.best) { S.exam.best = ex.score; S.exam.date = today(); }
    S.exam.last = ex.score; changed();
    render(); window.scrollTo(0, document.body.scrollHeight);
    if (ex.score >= (COURSE.exam.pass || 80)) celebrateExam(ex.score);
  },
  "ex-reset": function () { ui.ex = { answers: {}, submitted: false }; render(); window.scrollTo(0, 0); },
  "ex-cert": function () { ui.ex = { answers: {}, submitted: false, cert: true }; render(); setTimeout(function () { const c = document.getElementById("cert-name"); if (c) c.scrollIntoView({ block: "center" }); }, 30); },
  "print": function () { try { window.print(); } catch (e) {} },
  "bk-export": function () {
    const data = JSON.stringify({ course: COURSE.key, title: COURSE.title, exportedAt: new Date().toISOString(), state: S }, null, 2);
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      a.download = COURSE.key + "-progress-" + today() + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      ui.bk = '<div class="fb good"><p>Backup downloaded. Move it into your upskill folder to keep it safe.</p></div>';
    } catch (e) { ui.bk = '<div class="fb bad"><p>Your browser blocked the download.</p></div>'; }
    rerender();
  },
  "bk-restore": function () {
    const st = ui.pendingRestore; if (!st) return;
    Object.keys(S).forEach(function (k) { delete S[k]; });
    Object.assign(S, DEFAULTS, COURSE.stateDefaults || {}, st);
    ["quiz", "solved", "done", "tasks", "review", "exam"].forEach(function (k) { if (!S[k] || typeof S[k] !== "object") S[k] = {}; });
    ui.pendingRestore = null; ui.bk = '<div class="fb good"><p>Progress restored.</p></div>';
    changed(); render();
  },
  "bk-cancel": function () { ui.pendingRestore = null; ui.bk = ""; rerender(); }
};
COURSE.acts = COURSE.acts || {};
COURSE.acts["certname:input"] = function (t) { S.certName = t.value; };
COURSE.acts["certname:blur"] = function () { changed(); };
function celebrateExam(score) {
  const ov = document.createElement("div");
  ov.className = "celebrate";
  ov.innerHTML = '<div class="box" role="dialog" aria-modal="true" aria-label="Exam passed"><div class="big">' + score + '%</div><h3>You passed the final exam!</h3><p class="muted" style="margin:0">+50 XP and a certificate with your name on it.</p><button type="button" class="btn primary big" id="cel-ok">See my certificate</button></div>';
  document.body.appendChild(ov);
  ov.addEventListener("click", function (e) { if (e.target === ov || e.target.id === "cel-ok") { ov.remove(); if (e.target.id === "cel-ok") EXTRA_ACTS["ex-cert"](); } });
}

/* ---------- boot ---------- */
render();
if (typeof view.scrollY === "number") { const y = view.scrollY; view.scrollY = undefined; persistView(); setTimeout(function () { window.scrollTo(0, y); }, 60); }
if (window.claude && typeof window.claude.use === "function") {
  window.claude.use("artifact").then(function (api) {
    if (!api) return;
    artifactApi = api; saveMode = "page"; renderSave();
  }).catch(function () {});
}

