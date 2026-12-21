const STORAGE_KEY = "efootball_arena_pro_v1";

const defaultState = {
  players: [
    { id: "p1", name: "CARLOxM10", strength: 3161 },
    { id: "p2", name: "Marwan Pro", strength: 3140 },
    { id: "p3", name: "Youssef", strength: 3125 },
    { id: "p4", name: "Salah", strength: 3110 }
  ],
  matches: [
    { id: 1, homeId: "p1", awayId: "p2", homeScore: 3, awayScore: 1, date: "الآن" }
  ],
  pulls: [],
  tactics: [
    {
      id: 1,
      opponent: "ماتش ودي سريع",
      result: "win",
      reason: "مرتدات سريعة",
      note: "استغلال المساحات خلف الأظهرة فرق جداً في الشوط الثاني."
    }
  ]
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultState, ...JSON.parse(raw) } : structuredClone(defaultState);
  } catch (_) {
    return structuredClone(defaultState);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

let state = loadState();

// التنقل بين التبويبات
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

function updateTopStats() {
  document.getElementById("statPlayers").textContent = state.players.length;
  document.getElementById("statMatches").textContent = state.matches.length;
  document.getElementById("statPulls").textContent = state.pulls.length;
  document.getElementById("statNotes").textContent = state.tactics.length;
}

// 1. البطولة والترتيب
const matchHomeSelect = document.getElementById("matchHomeSelect");
const matchAwaySelect = document.getElementById("matchAwaySelect");
const standingsBody = document.getElementById("standingsBody");
const matchesList = document.getElementById("matchesList");

function renderTournament() {
  const optionsHtml = state.players
    .map((p) => `<option value="${p.id}">${p.name}</option>`)
    .join("");
  matchHomeSelect.innerHTML = optionsHtml;
  matchAwaySelect.innerHTML = optionsHtml;
  if (state.players.length > 1) matchAwaySelect.selectedIndex = 1;

  const table = state.players.map((p) => ({
    ...p,
    played: 0, won: 0, draw: 0, lost: 0, gf: 0, ga: 0, pts: 0
  }));

  state.matches.forEach((m) => {
    const h = table.find((x) => x.id === m.homeId);
    const a = table.find((x) => x.id === m.awayId);
    if (!h || !a) return;
    h.played++; a.played++;
    h.gf += m.homeScore; h.ga += m.awayScore;
    a.gf += m.awayScore; a.ga += m.homeScore;
    if (m.homeScore > m.awayScore) { h.won++; h.pts += 3; a.lost++; }
    else if (m.homeScore < m.awayScore) { a.won++; a.pts += 3; h.lost++; }
    else { h.draw++; a.draw++; h.pts += 1; a.pts += 1; }
  });

  table.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);

  standingsBody.innerHTML = table.map((p, i) => `
    <tr>
      <td>${i === 0 ? "🥇" : i + 1}</td>
      <td><strong>${p.name}</strong></td>
      <td>${p.played}</td>
      <td>${p.won}</td>
      <td>${p.draw}</td>
      <td>${p.lost}</td>
      <td>${p.gf - p.ga >= 0 ? "+" : ""}${p.gf - p.ga}</td>
      <td><strong style="color:#38bdf8">${p.pts}</strong></td>
    </tr>
  `).join("");

  if (!state.matches.length) {
    matchesList.innerHTML = `<div class="list-item">لا توجد مباريات مسجلة بعد.</div>`;
  } else {
    matchesList.innerHTML = state.matches.slice(0, 12).map((m) => {
      const h = state.players.find((p) => p.id === m.homeId)?.name || "لاعب";
      const a = state.players.find((p) => p.id === m.awayId)?.name || "لاعب";
      return `
        <div class="list-item">
          <span><strong>${h}</strong> ضد <strong>${a}</strong></span>
          <strong style="color:#fde68a">${m.homeScore} - ${m.awayScore}</strong>
        </div>
      `;
    }).join("");
  }
}

document.getElementById("addPlayerForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("playerNameInput").value.trim();
  const strength = Number(document.getElementById("playerStrengthInput").value) || 3100;
  if (!name) return;
  state.players.push({ id: "p_" + Date.now(), name, strength });
  e.target.reset();
  document.getElementById("playerStrengthInput").value = 3150;
  saveState();
  renderAll();
});

document.getElementById("addMatchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const homeId = matchHomeSelect.value;
  const awayId = matchAwaySelect.value;
  const homeScore = Number(document.getElementById("matchHomeScore").value);
  const awayScore = Number(document.getElementById("matchAwayScore").value);
  if (!homeId || !awayId || homeId === awayId) return;
  state.matches.unshift({ id: Date.now(), homeId, awayId, homeScore, awayScore, date: new Date().toLocaleDateString("ar-EG") });
  e.target.reset();
  saveState();
  renderAll();
});

document.getElementById("resetTournamentBtn").addEventListener("click", () => {
  state = structuredClone(defaultState);
  saveState();
  renderAll();
});

// 2. تقييم التشكيلة
const styleLabels = {
  qc: "Quick Counter",
  lbc: "Long Ball Counter",
  poss: "Possession Game",
  ow: "Out Wide"
};

function renderRating() {
  const name = document.getElementById("teamName").value.trim() || "My Squad";
  const strength = Number(document.getElementById("teamStrength").value) || 3100;
  const style = document.getElementById("managerStyle").value;
  const att = Number(document.getElementById("squadAttack").value) || 88;
  const mid = Number(document.getElementById("squadMid").value) || 88;
  const def = Number(document.getElementById("squadDef").value) || 88;
  const gk = Number(document.getElementById("squadGk").value) || 88;

  const strengthBonus = Math.min(100, Math.max(70, Math.round((strength - 2600) / 6.5)));
  const overall = Math.min(99, Math.round(att * 0.25 + mid * 0.22 + def * 0.22 + gk * 0.13 + strengthBonus * 0.18));

  document.getElementById("ratingOverallScore").textContent = overall;
  document.getElementById("ratingTeamTitle").textContent = name;
  document.getElementById("ratingStyleText").textContent = styleLabels[style];
  document.getElementById("ratingStrengthText").textContent = `قوة الفريق: ${strength}`;
  document.getElementById("ratingTierTag").textContent = overall >= 93 ? "LEGEND" : overall >= 89 ? "ELITE" : "PRO";

  const bars = [
    ["الهجوم", att],
    ["الوسط", mid],
    ["الدفاع", def],
    ["الحراسة", gk]
  ];
  document.getElementById("ratingBars").innerHTML = bars.map(([label, val]) => `
    <div class="bar-row">
      <div class="bar-row-top"><span>${label}</span><strong>${val}</strong></div>
      <div class="bar-track"><div class="bar-fill" style="width:${val}%"></div></div>
    </div>
  `).join("");

  const minLine = bars.reduce((a, b) => (b[1] < a[1] ? b : a));
  document.getElementById("ratingAdviceBox").textContent =
    `تقييمك متوازن! أضعف خط حالياً هو «${minLine[0]}» (${minLine[1]}). تقويته هيرفع ثبات التشكيلة مع أسلوب ${styleLabels[style]}.`;
}

document.getElementById("ratingForm").addEventListener("submit", (e) => {
  e.preventDefault();
  renderRating();
});

// 3. محاكي البكجات
const packPool = [
  { name: "Epic Legend ST", rarity: "epic", label: "Epic ⭐" },
  { name: "Epic Goalkeeper", rarity: "epic", label: "Epic ⭐" },
  { name: "Featured Winger", rarity: "featured", label: "Featured" },
  { name: "Featured CMF", rarity: "featured", label: "Featured" },
  { name: "Standard Defender", rarity: "standard", label: "Standard" },
  { name: "Standard Midfielder", rarity: "standard", label: "Standard" }
];

function drawOnePack() {
  const r = Math.random();
  let pick;
  if (r < 0.08) pick = packPool[Math.floor(Math.random() * 2)];
  else if (r < 0.35) pick = packPool[2 + Math.floor(Math.random() * 2)];
  else pick = packPool[4 + Math.floor(Math.random() * 2)];
  state.pulls.unshift({ ...pick, time: new Date().toLocaleTimeString("ar-EG") });
  return pick;
}

function renderPacks() {
  const historyEl = document.getElementById("packHistoryList");
  if (!state.pulls.length) {
    historyEl.innerHTML = `<div class="list-item">لسه ما عملتش أي سحبة.</div>`;
    return;
  }
  historyEl.innerHTML = state.pulls.slice(0, 15).map((p) => `
    <div class="list-item">
      <span class="rarity-${p.rarity}">${p.name}</span>
      <small>${p.label} • ${p.time}</small>
    </div>
  `).join("");
}

function performPull(count) {
  const results = [];
  for (let i = 0; i < count; i++) results.push(drawOnePack());
  document.getElementById("packPullStage").innerHTML = results
    .map((p) => `<div class="rarity-${p.rarity}">${p.label}: ${p.name}</div>`)
    .join("");
  saveState();
  renderAll();
}

document.getElementById("pullOneBtn").addEventListener("click", () => performPull(1));
document.getElementById("pullFiveBtn").addEventListener("click", () => performPull(5));
document.getElementById("clearPacksBtn").addEventListener("click", () => {
  state.pulls = [];
  saveState();
  renderAll();
});

// 4. محلل الماتشات
function renderTactics() {
  const counts = {};
  state.tactics.forEach((t) => { counts[t.reason] = (counts[t.reason] || 0) + 1; });
  let topReason = "—";
  let max = 0;
  Object.entries(counts).forEach(([k, v]) => { if (v > max) { max = v; topReason = k; } });

  document.getElementById("tacticSummary").textContent =
    state.tactics.length
      ? `أكتر عامل متكرر في ملاحظاتك: «${topReason}» (${max} مرات).`
      : "سجّل ملاحظاتك بعد الماتشات عشان نطلع لك أهم عامل مؤثر.";

  const listEl = document.getElementById("tacticsList");
  if (!state.tactics.length) {
    listEl.innerHTML = `<div class="list-item">لا توجد ملاحظات مسجلة بعد.</div>`;
    return;
  }
  const mapRes = { win: "فوز ✅", draw: "تعادل ➖", loss: "خسارة ❌" };
  listEl.innerHTML = state.tactics.slice(0, 12).map((t) => `
    <div class="list-item" style="flex-direction:column; align-items:flex-start;">
      <div style="width:100%; display:flex; justify-content:space-between;">
        <strong>${t.opponent}</strong>
        <span>${mapRes[t.result]}</span>
      </div>
      <small style="color:#7dd3fc;">السبب: ${t.reason}</small>
      <small style="color:#cbd5e1;">${t.note || "بدون ملاحظات إضافية."}</small>
    </div>
  `).join("");
}

document.getElementById("tacticForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const opponent = document.getElementById("tacticOpponent").value.trim();
  const result = document.getElementById("tacticResult").value;
  const reason = document.getElementById("tacticReason").value;
  const note = document.getElementById("tacticNote").value.trim();
  if (!opponent) return;
  state.tactics.unshift({ id: Date.now(), opponent, result, reason, note });
  e.target.reset();
  saveState();
  renderAll();
});

document.getElementById("clearTacticsBtn").addEventListener("click", () => {
  state.tactics = [];
  saveState();
  renderAll();
});

function renderAll() {
  updateTopStats();
  renderTournament();
  renderRating();
  renderPacks();
  renderTactics();
}

renderAll();
