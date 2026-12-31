/* Skoolgrades recommendations case study — interactions.
   Everything here is deterministic: no randomness, no network calls, no storage.
   The ranking function mirrors diversify() in the production unified feed
   (read-only review); only the penalty value is illustrative. */
(function () {
  "use strict";
  function ago(t){var d={"30":"Today","29":"Yesterday","28":"2 days ago","27":"3 days ago"}[t.slice(8,10)]||"Earlier";return d+" "+t.slice(11);}
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === "class") n.className = attrs[k]; else n.setAttribute(k, attrs[k]); }
    if (html != null) n.innerHTML = html;
    return n;
  }

  /* ---------------- Ranking (exported for tests) ---------------- */
  // Production sort: score desc, then `at` desc as a string compare.
  function scoreSort(rows) {
    return rows.slice().sort(function (a, b) {
      return (b.score - a.score) || String(b.at || "").localeCompare(String(a.at || ""));
    });
  }
  // Mirror of diversify(): rows must already be in scoreSort order.
  function diversify(rows, decay) {
    var seen = {};
    var pool = rows.slice();
    var out = [];
    var minScore = pool.reduce(function (m, r) { return Math.min(m, r.score); }, 0);
    var base = function (r) { return r.score - minScore; };
    var keyOf = function (r) { return r.card_type || r.kind || "other"; };
    while (pool.length) {
      var bestIdx = 0, bestVal = -Infinity;
      for (var i = 0; i < pool.length; i++) {
        var t = keyOf(pool[i]);
        var damped = base(pool[i]) * Math.pow(decay, seen[t] || 0);
        if (damped > bestVal) { bestVal = damped; bestIdx = i; }
        if (base(pool[i]) <= bestVal) break;
      }
      var picked = pool.splice(bestIdx, 1)[0];
      var tp = keyOf(picked);
      seen[tp] = (seen[tp] || 0) + 1;
      out.push(picked);
    }
    return out;
  }
  function metricsFor(list, n, objectivesOf, allObjectives) {
    var top = list.slice(0, n);
    var avg = top.reduce(function (s, r) { return s + r.score; }, 0) / top.length;
    var types = {}, objs = {};
    top.forEach(function (r) { types[r.card_type] = 1; objs[objectivesOf(r)] = 1; });
    var longest = 0, run = 0, prev = null;
    top.forEach(function (r) { run = (r.card_type === prev) ? run + 1 : 1; prev = r.card_type; if (run > longest) longest = run; });
    return { avg: avg, distinct: Object.keys(types).length, longest: longest, coverage: Object.keys(objs).length, coverageOf: allObjectives };
  }
  window.SGRank = { scoreSort: scoreSort, diversify: diversify, metricsFor: metricsFor };

  /* ---------------- Synthetic data (Chapter 4) ---------------- */
  var TYPES = {
    renewal:   { label: "Check in before renewal", color: "var(--t6)", hex: "#3D5A6C", objective: "Revenue retention" },
    dm_quiet:  { label: "Message a quiet member",  color: "var(--t1)", hex: "#1F35C7", objective: "Activation" },
    first_post:{ label: "Reply to a first post",    color: "var(--t3)", hex: "#9A470C", objective: "Early participation" },
    welcome:   { label: "Welcome a newcomer",       color: "var(--t2)", hex: "#106B49", objective: "Early participation" },
    join_conv: { label: "Join a conversation",      color: "var(--t4)", hex: "#7B3FC4", objective: "Growth and visibility" },
    post_idea: { label: "Publish a post idea",      color: "var(--t5)", hex: "#B0245E", objective: "Growth and visibility" }
  };
  var OBJECTIVES = 4;
  // Fixed synthetic cards. `at` is an ISO timestamp; ties on score fall back to newer first.
  var CARDS = [
    { id: "c01", card_type: "renewal",    score: 0.97,   at: "2026-12-30T09:00", title: "Paying member renews in 3 days, quiet for 3 weeks" },
    { id: "c02", card_type: "dm_quiet",   score: 0.91,   at: "2026-12-30T08:00", title: "Long-time member, active in 4 other communities" },
    { id: "c03", card_type: "dm_quiet",   score: 0.90,   at: "2026-12-29T18:00", title: "Member who stopped commenting after a busy month" },
    { id: "c04", card_type: "dm_quiet",   score: 0.90,   at: "2026-12-30T07:00", title: "Member asking questions elsewhere on your topic" },
    { id: "c05", card_type: "dm_quiet",   score: 0.89,   at: "2026-12-30T06:00", title: "Early member whose posting has tailed off" },
    { id: "c06", card_type: "dm_quiet",   score: 0.88,   at: "2026-12-30T05:00", title: "Member active in a related community" },
    { id: "c07", card_type: "dm_quiet",   score: 0.87,   at: "2026-12-30T04:00", title: "Member who liked posts but never replied" },
    { id: "c08", card_type: "dm_quiet",   score: 0.86,   at: "2026-12-30T03:00", title: "Member quiet since the last live call" },
    { id: "c09", card_type: "first_post", score: 0.84,   at: "2026-12-30T10:00", title: "First post, a question, no replies after 20 hours" },
    { id: "c10", card_type: "dm_quiet",   score: 0.83,   at: "2026-12-30T02:00", title: "Member who joined a challenge and went silent" },
    { id: "c11", card_type: "welcome",    score: 0.78,   at: "2026-12-30T11:00", title: "Six people joined this week" },
    { id: "c12", card_type: "join_conv",  score: 0.70,   at: "2026-12-29T12:00", title: "Thread elsewhere where 5 of your members are talking" },
    { id: "c13", card_type: "post_idea",  score: 0.62,   at: "2026-12-29T10:00", title: "Topic your members ask about elsewhere" },
    { id: "c14", card_type: "welcome",    score: 0.55,   at: "2026-12-28T11:00", title: "Newcomer who introduced themselves" },
    { id: "c15", card_type: "join_conv",  score: 0.41,   at: "2026-12-28T09:00", title: "Live event in your niche this week" },
    { id: "c16", card_type: "post_idea",  score: -0.002, at: "2026-12-27T09:00", title: "Older idea, scored just below zero" }
  ];
  var TOP_N = 8;
  var DEFAULT_DECAY = 0.85;
  var objectiveOf = function (r) { return TYPES[r.card_type].objective; };
  window.SGRank.CARDS = CARDS; window.SGRank.TYPES = TYPES; window.SGRank.TOP_N = TOP_N;

  function fmt(x, d) { return (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d); }

  function renderList(ol, list, withDamped, decay) {
    ol.innerHTML = "";
    var counts = {};
    var minScore = list.reduce(function (m, r) { return Math.min(m, r.score); }, 0);
    list.forEach(function (r, i) {
      var t = TYPES[r.card_type];
      var n = counts[r.card_type] || 0;
      counts[r.card_type] = n + 1;
      var runCls = (i > 0 && list[i - 1].card_type === r.card_type && i < TOP_N) ? " run" : "";
      var li = el("li", { class: (i >= TOP_N ? "cut" : "") + runCls });
      var damped = (r.score - minScore) * Math.pow(decay, n);
      li.innerHTML = '<span class="pos">' + (i + 1) + '</span><span class="sw" style="background:' + t.color + '" aria-hidden="true"></span>' +
        '<span><span class="tt" style="color:' + t.color + '">' + t.label + '</span>' + r.title + '</span>' +
        '<span class="sc">' + fmt(r.score, 3) + (withDamped ? '<em>order ' + fmt(damped, 3) + '</em>' : '') + '</span>';
      li.setAttribute("aria-label", "Position " + (i + 1) + ": " + t.label + ", " + r.title + ", score " + fmt(r.score, 3) + (i >= TOP_N ? ", below the fold" : ""));
      ol.appendChild(li);
      if (i === TOP_N - 1) { var f = el("li", { class: "foldline", "aria-hidden": "true" }, "Top " + TOP_N + " shown · rest below"); f.style.display = "block"; ol.appendChild(f); }
    });
  }

  function initDemo() {
    if (!$("demo")) return;
    var state = { mode: "div", decay: DEFAULT_DECAY };
    var sorted = scoreSort(CARDS);
    // type key
    var key = $("typekey");
    Object.keys(TYPES).forEach(function (k) { key.appendChild(el("span", null, '<i style="background:' + TYPES[k].color + '"></i>' + TYPES[k].label + ' · ' + TYPES[k].objective)); });
    // data table
    var tb = $("demoTable");
    var rows = '<thead><tr><th>Card</th><th>Action type</th><th>Objective</th><th class="n">Score</th><th>Created</th></tr></thead><tbody>';
    sorted.forEach(function (r) { rows += "<tr><td>" + r.title + "</td><td>" + TYPES[r.card_type].label + "</td><td>" + TYPES[r.card_type].objective + '</td><td class="n">' + fmt(r.score, 3) + "</td><td>" + ago(r.at) + "</td></tr>"; });
    tb.insertAdjacentHTML("beforeend", rows + "</tbody>");

    function render() {
      var decay = state.mode === "pure" ? 1 : state.decay;
      var div = diversify(sorted, decay);
      renderList($("listPure"), sorted, false, 1);
      renderList($("listDiv"), div, state.mode !== "pure", decay);
      $("divTitle").textContent = state.mode === "pure" ? "Score only · what the owner sees" : "Diversity-aware · what the owner sees";
      var mp = metricsFor(sorted, TOP_N, objectiveOf, OBJECTIVES), md = metricsFor(div, TOP_N, objectiveOf, OBJECTIVES);
      var m = $("metrics");
      m.innerHTML =
        '<div class="metric"><b>' + fmt(md.avg, 3) + '</b><span>Average original score, top ' + TOP_N + '</span><small>score only: ' + fmt(mp.avg, 3) + '</small></div>' +
        '<div class="metric"><b>' + md.distinct + ' of 6</b><span>Distinct action types</span><small>score only: ' + mp.distinct + '</small></div>' +
        '<div class="metric"><b>' + md.longest + '</b><span>Longest same-type run</span><small>score only: ' + mp.longest + '</small></div>' +
        '<div class="metric"><b>' + md.coverage + ' of ' + OBJECTIVES + '</b><span>Objectives covered</span><small>score only: ' + mp.coverage + '</small></div>';
      $("mPure").setAttribute("aria-pressed", String(state.mode === "pure"));
      $("mDiv").setAttribute("aria-pressed", String(state.mode !== "pure"));
      $("decay").disabled = state.mode === "pure";
      $("decay").value = String(state.decay);
      $("decayOut").textContent = fmt(state.decay, 2);
    }
    $("mPure").addEventListener("click", function () { state.mode = "pure"; render(); });
    $("mDiv").addEventListener("click", function () { state.mode = "div"; render(); });
    $("decay").addEventListener("input", function (e) { state.decay = Number(e.target.value); render(); });
    $("demoReset").addEventListener("click", function () { state.mode = "div"; state.decay = DEFAULT_DECAY; render(); });
    render();
  }

  /* ---------------- Architecture (Chapter 2) ---------------- */
  var STAGES = [
    { name: "Observations", who: "both", whoLabel: "Rules + AI",
      what: "Membership, posts, comments and reactions in the owner's community, plus the public footprint of the same members in other communities the owner can see. The owner's browser extension collects it. Skool has no public API.",
      ai: "A small language model summarizes the topics each member engages with across communities. That summary is evidence for later stages, not a decision.",
      travel: "A member has been in this community for months with no posts or comments. Elsewhere, she comments several times a week in three communities about tools for client work." },
    { name: "Candidate generation", who: "rule", whoLabel: "Rules",
      what: "Each action type has its own generator with its own query: a quiet member to message, a first post to answer, a conversation to join, a newcomer to welcome. Generators read cohorts that are defined once and shared across the product.",
      ai: "None. Selection is SQL over stored data.",
      travel: "The generator for members who are active elsewhere but quiet here picks her up, along with eleven other members of the same cohort." },
    { name: "Eligibility", who: "rule", whoLabel: "Rules",
      what: "Gates decide who may be carded: a minimum tenure, evidence of topical fit, no competing community holding the owner's members, nobody already on an open card, a cooldown after any recent card about the same person, and a reason that can be shown. No reason, no card.",
      ai: "None. Gates are rules, so a wrong exclusion can be found and fixed.",
      travel: "She passes: her topics match the community, she runs no rival group, and no card has mentioned her recently." },
    { name: "Scoring", who: "rule", whoLabel: "Rules",
      what: "A base priority for the action type, adjusted by candidate evidence, then normalized so that cards from different engines share one scale.",
      ai: "A model's verdict on whether a post invites a reply can be one input for post cards. It is cached and shared, so it costs nothing per view.",
      travel: "Her card is scored. Messaging cards score high in general, which matters in Chapter 4." },
    { name: "Constraints", who: "rule", whoLabel: "Rules",
      what: "Per-type caps, a guaranteed minimum for essential types, a cap on open cards per plan, and minimum group sizes for bulk cards. Overflow is marked superseded, not deleted.",
      ai: "None.",
      travel: "Her card fits under the cap for its type and stays open." },
    { name: "Diversification", who: "rule", whoLabel: "Rules",
      what: "A soft repetition penalty on a copy of the score reorders the feed so that action types are spread out, before the list is cut to its display length.",
      ai: "None.",
      travel: "Three other messaging cards outrank hers, so she moves down a few places and a first-post reply moves up past her." },
    { name: "Delivery", who: "both", whoLabel: "Rules + AI",
      what: "The web feed, a panel and badge inside Skool through the extension (the badge count is the length of the panel's own list, so they can't disagree), and email for first-post alerts.",
      ai: "When the owner opens the card, a model drafts a short message in the owner's voice. The owner edits and sends it, or doesn't.",
      travel: "The owner sees her card with three reasons and a draft that mentions one of her topics." },
    { name: "Outcome measurement", who: "rule", whoLabel: "Rules",
      what: "Done, dismiss and reopen are recorded for each card and row, along with lifecycle status. The first-post beta also records whether the author posts again, by test arm.",
      ai: "None.",
      travel: "The owner marks it done. Whether she ever replies in the community isn't linked back to the card. That gap is Chapter 7." }
  ];

  function initArch() {
    if (!$("stages")) return;
    var g = $("archnodes");
    var ns = "http://www.w3.org/2000/svg";
    var x0 = 17, w = 120, gap = 18, y = 62, h = 90;
    STAGES.forEach(function (s, i) {
      var x = x0 + i * (w + gap);
      var grp = document.createElementNS(ns, "g");
      grp.setAttribute("class", "st"); grp.setAttribute("id", "an" + i);
      var r = document.createElementNS(ns, "rect");
      r.setAttribute("x", x); r.setAttribute("y", y); r.setAttribute("width", w); r.setAttribute("height", h); r.setAttribute("rx", 12);
      r.setAttribute("fill", "#FFFDF7"); r.setAttribute("stroke", "#11151B"); r.setAttribute("stroke-width", "1.5");
      grp.appendChild(r);
      var words = s.name.split(" ");
      words.forEach(function (wd, j) {
        var t = document.createElementNS(ns, "text");
        t.setAttribute("x", x + w / 2); t.setAttribute("y", y + 40 + j * 20 - (words.length - 1) * 10);
        t.setAttribute("text-anchor", "middle"); t.setAttribute("font-size", wd.length > 12 ? "14.5" : "16"); t.setAttribute("font-weight", "700"); t.setAttribute("fill", "#11151B");
        t.textContent = wd; grp.appendChild(t);
      });
      var n = document.createElementNS(ns, "text");
      n.setAttribute("class", "lab"); n.setAttribute("x", x + w / 2); n.setAttribute("y", y - 14); n.setAttribute("text-anchor", "middle"); n.setAttribute("font-size", "15"); n.setAttribute("font-weight", "700");
      n.setAttribute("fill", s.who === "both" ? "#7B3FC4" : "#106B49");
      n.textContent = (i + 1) + " · " + (s.who === "both" ? "RULES + AI" : "RULES");
      grp.appendChild(n);
      g.appendChild(grp);
      if (i < STAGES.length - 1) {
        var p = document.createElementNS(ns, "path");
        p.setAttribute("d", "M" + (x + w + 2) + " " + (y + h / 2) + " h" + (gap - 6));
        p.setAttribute("stroke", "#11151B"); p.setAttribute("stroke-width", "2"); p.setAttribute("marker-end", "url(#ah)");
        g.appendChild(p);
      }
    });

    var list = $("stages"), cur = 0;
    STAGES.forEach(function (s, i) {
      var li = el("li");
      var b = el("button", { type: "button", id: "sb" + i });
      b.innerHTML = '<span class="num">' + (i + 1) + '</span><span>' + s.name + '</span><span class="who ' + (s.who === "both" ? "ai" : "rule") + '">' + s.whoLabel + '</span>';
      b.addEventListener("click", function () { show(i); });
      li.appendChild(b); list.appendChild(li);
    });
    function show(i) {
      cur = Math.max(0, Math.min(STAGES.length - 1, i));
      var s = STAGES[cur];
      STAGES.forEach(function (_, j) {
        var b = $("sb" + j);
        if (j === cur) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
        b.classList.toggle("passed", j < cur);
        var nd = $("an" + j); nd.setAttribute("class", "st" + (j === cur ? " cur" : (j < cur ? " done" : "")));
      });
      $("archPanel").innerHTML = '<p class="step" style="margin:0">Stage ' + (cur + 1) + ' of ' + STAGES.length + '</p><h3>' + s.name + '</h3>' +
        '<p class="k">What happens</p><p>' + s.what + '</p>' +
        '<p class="k">Role of AI</p><p>' + s.ai + '</p>' +
        '<div class="travel"><b>Following one illustrative recommendation</b>' + s.travel + '</div>';
      $("archPrev").disabled = cur === 0; $("archNext").disabled = cur === STAGES.length - 1;
    }
    $("archPrev").addEventListener("click", function () { show(cur - 1); });
    $("archNext").addEventListener("click", function () { show(cur + 1); });
    $("archReset").addEventListener("click", function () { show(0); });
    show(0);
  }

  /* ---------------- Three members (Chapter 3) ---------------- */
  var MEMBERS = [
    { id: "rosa", name: "Rosa", initial: "R", color: "#1F35C7", joined: "5 months ago", here: [0,0,0,0,0,0,0,0], elsewhere: [6,8,5,9,7,8,10,9],
      where: "3 other communities", topics: "Proposals, client onboarding, AI tools for client work", owns: "No community of her own",
      verdict: "yes", verdictLabel: "Recommend a personal invite",
      reasoning: "She is active and engaged right now, about subjects this community exists for. She just isn't doing it here. A specific, personal message has something real to point to.",
      evidence: "Repeated engagement elsewhere in the last eight weeks; topics that match this community; tenure here; no rival community.",
      uncertainty: "We only see activity in communities the owner's session can read. She may be happy to read without posting, and a nudge could feel like pressure. The card shows its reasons so the owner can judge." },
    { id: "theo", name: "Theo", initial: "T", color: "#5E6672", joined: "6 months ago", here: [0,0,0,0,0,0,0,0], elsewhere: [1,0,0,0,0,0,0,0],
      where: "No visible activity", topics: "No recent topics", owns: "No community of his own",
      verdict: "wait", verdictLabel: "Don't card him for this",
      reasoning: "His silence isn't specific to this community. He has gone quiet everywhere on Skool. A message saying you've noticed him elsewhere would have nothing true to say.",
      evidence: "Almost no activity anywhere in eight weeks. Nothing to make a message specific.",
      uncertainty: "Quiet on Skool isn't the same as gone. He may be busy, on a break or reading without reacting. A general check-in could be right. It just isn't this recommendation, and the engine makes nothing rather than inventing a reason." },
    { id: "nadia", name: "Nadia", initial: "N", color: "#9A470C", joined: "4 months ago", here: [0,0,0,0,0,0,0,0], elsewhere: [10,12,11,9,13,12,11,14],
      where: "2 communities, one of them hers", topics: "The same subject as this community", owns: "Runs a similar community that already includes many of your members",
      verdict: "no", verdictLabel: "Excluded by the competition guard",
      reasoning: "On activity alone she is the strongest candidate. She is also a competitor. A warm automated suggestion to invite her in could hand her a stage in front of members she is already drawing away.",
      evidence: "High activity, matching topics, and a community of her own that shares many of your members.",
      uncertainty: "She might be a great collaborator. That is a partnership decision for the owner to make on purpose, not a nudge the system should prompt. The guard looks cheap: in the documented check, excluding such candidates didn't change the number of communities with nothing to show." }
  ];
  function spark(vals, cls) {
    var max = 14;
    return '<div class="spark ' + cls + '" aria-hidden="true">' + vals.map(function (v) { return '<i style="height:' + Math.max(2, Math.round(v / max * 30)) + 'px"></i>'; }).join("") + "</div>";
  }
  function initMembers() {
    if (!$("members")) return;
    var wrap = $("members"), reveal = $("memberReveal"), reset = $("memberReset");
    MEMBERS.forEach(function (m) {
      var c = el("article", { class: "mem", id: "mem-" + m.id, "aria-labelledby": "mh-" + m.id });
      c.innerHTML = '<div class="av" style="background:' + m.color + '" aria-hidden="true">' + m.initial + '</div>' +
        '<h3 id="mh-' + m.id + '">' + m.name + '</h3><p class="sub">Joined ' + m.joined + '</p>' +
        '<p class="sparklab">In your community · 8 weeks</p>' + spark(m.here, "here") +
        '<p class="sparklab">Elsewhere on Skool · 8 weeks</p>' + spark(m.elsewhere, "else") +
        '<dl><dt>Here</dt><dd>0 posts, 0 comments in 30 days</dd><dt>Elsewhere</dt><dd>' + m.where + '</dd><dt>Topics</dt><dd>' + m.topics + '</dd><dt>Owns</dt><dd>' + m.owns + '</dd></dl>' +
        '<p class="sr">Weekly activity elsewhere: ' + m.elsewhere.join(", ") + '.</p>';
      var b = el("button", { class: "btn sm", type: "button" }, "Message " + m.name);
      b.addEventListener("click", function () { choose(m.id); });
      c.appendChild(b); wrap.appendChild(c);
    });
    function choose(id) {
      MEMBERS.forEach(function (m) { $("mem-" + m.id).classList.toggle("chosen", m.id === id); });
      var picked = MEMBERS.filter(function (m) { return m.id === id; })[0];
      var html = '<div class="callout"><p><b>You chose ' + picked.name + '.</b> ' +
        (picked.verdict === "yes" ? "That matches what the engine recommends." : picked.verdict === "wait" ? "The engine wouldn't make this card. Here's why, and why it isn't a mistake to want to." : "The engine deliberately excludes her. Here's why.") +
        ' All three are explained below.</p></div><div class="reveal">';
      MEMBERS.forEach(function (m) {
        html += '<div class="rv"><p class="verdict ' + m.verdict + '">' + m.verdictLabel + '</p><h4>' + m.name + (m.id === id ? " · your pick" : "") + '</h4>' +
          '<p class="k">Reasoning</p><p>' + m.reasoning + '</p><p class="k">Evidence</p><p>' + m.evidence + '</p><p class="k">Uncertainty</p><p>' + m.uncertainty + '</p></div>';
      });
      reveal.innerHTML = html + "</div>";
      reset.hidden = false;
    }
    reset.addEventListener("click", function () {
      MEMBERS.forEach(function (m) { $("mem-" + m.id).classList.remove("chosen"); });
      reveal.innerHTML = ""; reset.hidden = true;
      var first = wrap.querySelector("button"); if (first) first.focus();
    });
  }

  /* ---------------- Untapped pool (Chapter 5) ---------------- */
  function initPool() {
    if (!$("pool")) return;
    var pool = $("pool"), log = $("weeklog");
    var ADMITTED = [1, 4, 7, 10]; // illustrative positions only
    var week = 0;
    function draw() {
      pool.innerHTML = "";
      for (var i = 0; i < 12; i++) {
        var inGate = ADMITTED.indexOf(i) !== -1;
        var isCard = week > 0 && inGate && ADMITTED[(week - 1) % 4] === i;
        var s = el("span", { class: (inGate ? "in" : "") + (isCard ? " card" : ""), "aria-hidden": "true" }, inGate ? "✓" : "·");
        pool.appendChild(s);
      }
      if (week === 0) log.textContent = "Week 0. Four of twelve candidates are eligible. Eight can never be shown.";
      else {
        var cycle = Math.floor((week - 1) / 4) + 1;
        log.textContent = "Week " + week + ". The card shows eligible candidate " + (((week - 1) % 4) + 1) + " of 4" + (week > 4 ? " again (round " + cycle + ")" : "") + ". Candidates shown so far: " + Math.min(week, 4) + " of 12.";
      }
    }
    $("weekBtn").addEventListener("click", function () { week += 1; draw(); });
    $("weekReset").addEventListener("click", function () { week = 0; draw(); });
    draw();
  }

  /* ---------------- Aggregate vs within (Chapter 6) ---------------- */
  function initAgg() {
    if (!$("aggView")) return;
    var v = $("aggView");
    function agg() {
      v.innerHTML = '<div class="cmp"><div><div class="bars" role="img" aria-label="Posted again: 43.6 percent with an owner reply within 48 hours, 33.9 percent without">' +
        '<div class="b"><span>Owner replied ≤48h</span><div class="track"><div class="fill" style="width:43.6%"></div></div><span class="v">43.6%</span></div>' +
        '<div class="b"><span>No owner reply</span><div class="track"><div class="fill alt" style="width:33.9%"></div></div><span class="v">33.9%</span></div></div></div>' +
        '<div><p class="gap-big">9.7 pts</p><p class="gap-lab">Pooled gap: 43.6% − 33.9% <span class="chip C" title="Calculated" role="img" aria-label="Evidence: calculated">C</span></p><p style="font-size:16px">On its own, this looks like a strong case for owner replies.</p></div></div>';
      $("aggBtn").setAttribute("aria-pressed", "true"); $("withinBtn").setAttribute("aria-pressed", "false");
    }
    function within() {
      var g = ""; for (var i = 0; i < 20; i++) g += '<i class="' + (i < 9 ? "pos" : "") + '"></i>';
      v.innerHTML = '<div class="cmp"><div><p class="gap-big">≈ 1 pt</p><p class="gap-lab">Average gap when replied and unreplied posts are compared inside the same community</p>' +
        '<p style="font-size:16px">Most of the 9.7 points came from <i>which communities</i> reply, not from the reply.</p></div>' +
        '<div><div class="grid20" role="img" aria-label="9 of 20 communities showed a positive difference">' + g + '</div><p class="gap-lab">9 of 20 communities showed a positive difference. Blue marks the count only. The individual communities and their values aren\'t shown, and the order is arbitrary.</p></div></div>';
      $("aggBtn").setAttribute("aria-pressed", "false"); $("withinBtn").setAttribute("aria-pressed", "true");
    }
    $("aggBtn").addEventListener("click", agg);
    $("withinBtn").addEventListener("click", within);
    agg();
  }

  function init() { initArch(); initMembers(); initDemo(); initPool(); initAgg(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
