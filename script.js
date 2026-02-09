const systems = {
  trixie: {
    selections: 3,
    bets: [
      { label: "Doubles", size: 2 },
      { label: "Treble", size: 3 }
    ]
  },
  patent: {
    selections: 3,
    bets: [
      { label: "Singles", size: 1 },
      { label: "Doubles", size: 2 },
      { label: "Treble", size: 3 }
    ]
  },
  lucky15: {
    selections: 4,
    bets: [
      { label: "Singles", size: 1 },
      { label: "Doubles", size: 2 },
      { label: "Trebles", size: 3 },
      { label: "Fourfold", size: 4 }
    ]
  },
  yankee: {
    selections: 4,
    bets: [
      { label: "Doubles", size: 2 },
      { label: "Trebles", size: 3 },
      { label: "Fourfold", size: 4 }
    ]
  },
  heinz: {
    selections: 6,
    bets: [
      { label: "Doubles", size: 2 },
      { label: "Trebles", size: 3 },
      { label: "Fourfolds", size: 4 },
      { label: "Fivefolds", size: 5 },
      { label: "Sixfold", size: 6 }
    ]
  },
  canadian: {
    selections: 5,
    bets: [
      { label: "Doubles", size: 2 },
      { label: "Trebles", size: 3 },
      { label: "Fourfolds", size: 4 },
      { label: "Fivefold", size: 5 }
    ]
  },
  lucky31: {
    selections: 5,
    bets: [
      { label: "Singles", size: 1 },
      { label: "Doubles", size: 2 },
      { label: "Trebles", size: 3 },
      { label: "Fourfolds", size: 4 },
      { label: "Fivefold", size: 5 }
    ]
  },
  lucky63: {
    selections: 6,
    bets: [
      { label: "Singles", size: 1 },
      { label: "Doubles", size: 2 },
      { label: "Trebles", size: 3 },
      { label: "Fourfolds", size: 4 },
      { label: "Fivefolds", size: 5 },
      { label: "Sixfold", size: 6 }
    ]
  },
  superHeinz: {
    selections: 7,
    bets: [
      { label: "Doubles", size: 2 },
      { label: "Trebles", size: 3 },
      { label: "Fourfolds", size: 4 },
      { label: "Fivefolds", size: 5 },
      { label: "Sixfolds", size: 6 },
      { label: "Sevenfold", size: 7 }
    ]
  },
  goliath: {
    selections: 8,
    bets: [
      { label: "Doubles", size: 2 },
      { label: "Trebles", size: 3 },
      { label: "Fourfolds", size: 4 },
      { label: "Fivefolds", size: 5 },
      { label: "Sixfolds", size: 6 },
      { label: "Sevenfolds", size: 7 },
      { label: "Eightfold", size: 8 }
    ]
  }
};

// ---------- Utilities ----------
// Generate combinations of indices [0..n-1] taken 'size' at a time
function getIndexCombinations(n, size) {
  const results = [];
  function backtrack(start, combo) {
    if (combo.length === size) {
      results.push([...combo]);
      return;
    }
    for (let i = start; i < n; i++) {
      combo.push(i);
      backtrack(i + 1, combo);
      combo.pop();
    }
  }
  backtrack(0, []);
  return results;
}

function calculatePayoutFromIndices(indexCombo, odds, stake) {
  let product = stake;
  for (const idx of indexCombo) {
    product *= odds[idx];
  }
  return parseFloat(product.toFixed(2));
}

function calculateOddsProduct(indexCombo, odds) {
  let product = 1;
  for (const idx of indexCombo) {
    product *= odds[idx];
  }
  return product;
}

function currency(n) {
  return `${n.toFixed(2)}`;
}

// ---------- Rendering ----------
function renderRow(label, indexCombos, odds, matches, perBetStake, payoutTable, totals) {
  let totalPayout = 0;
  const betsCount = indexCombos.length;
  const totalStakeForRow = perBetStake * betsCount;
  const breakdowns = [];
  indexCombos.forEach((combo) => {
    const oddsProduct = calculateOddsProduct(combo, odds);
    const payout = parseFloat((perBetStake * oddsProduct).toFixed(2));
    totalPayout += payout;
    const matchNames = combo.map((i) => matches[i] || `Selection ${i + 1}`);
    breakdowns.push(`${matchNames.join(" + ")} → ${oddsProduct.toFixed(2)} × ${currency(perBetStake)} = ${currency(payout)}`);
  });

  totals.totalReturn += totalPayout;
  totals.totalBets += betsCount;
  totals.totalStake += totalStakeForRow;

  const row = document.createElement("tr");
  row.innerHTML = `
    <td><button class="combo-btn">${label}</button></td>
    <td>${betsCount}</td>
    <td>${currency(perBetStake)}</td>
    <td>${currency(totalStakeForRow)}</td>
    <td>${currency(totalPayout)}</td>
  `;

  // Expand/collapse breakdown
  row.querySelector(".combo-btn").addEventListener("click", () => {
    const existing = row.nextElementSibling;
    if (existing && existing.classList.contains("breakdown")) {
      existing.remove();
    } else {
      const breakdownRow = document.createElement("tr");
      breakdownRow.classList.add("breakdown");
      breakdownRow.innerHTML = `
        <td colspan="5">
          <ul>${breakdowns.map((b) => `<li>${b}</li>`).join("")}</ul>
        </td>
      `;
      row.insertAdjacentElement("afterend", breakdownRow);
    }
  });

  payoutTable.appendChild(row);
}

// ---------- State Helpers ----------
function readUIRows() {
  const nameInputs = Array.from(document.querySelectorAll("#matchTable input[type='text']"));
  const oddInputs = Array.from(document.querySelectorAll("#matchTable input[type='number']"));

  // Build rows preserving positions
  return nameInputs.map((nameInput, i) => ({
    nameInput,
    oddInput: oddInputs[i],
  }));
}

function collectValidData() {
  const rows = readUIRows();
  const matches = [];
  const odds = [];

  // Clear previous error states
  rows.forEach(({ nameInput, oddInput }) => {
    nameInput.classList.remove("error");
    oddInput.classList.remove("error");
    oddInput.removeAttribute("title");
  });

  // Validate stake
  const stakeInput = document.getElementById("stake");
  let stake = parseFloat(stakeInput.value);
  if (!(stake > 0)) {
    stake = 0;
    stakeInput.classList.add("error");
    stakeInput.title = "Stake must be greater than 0";
  } else {
    stakeInput.classList.remove("error");
    stakeInput.removeAttribute("title");
  }

  // Validate each row; skip rows with invalid/missing odds
  rows.forEach(({ nameInput, oddInput }) => {
    const name = (nameInput.value || "").trim();
    const odd = parseFloat(oddInput.value);

    // Accept odds >= 1.01 (typical decimal odds lower bound)
    if (Number.isFinite(odd) && odd >= 1.01) {
      matches.push(name || `Selection ${matches.length + 1}`);
      odds.push(odd);
    } else {
      if (oddInput.value !== "") {
        oddInput.classList.add("error");
        oddInput.title = "Enter odds ≥ 1.01";
      }
    }
  });

  return { matches, odds, stake };
}

function saveState() {
  const rows = readUIRows();
  const data = {
    systemType: document.getElementById("systemType").value,
    stake: document.getElementById("stake").value,
    stakeMode: document.querySelector('input[name="stakeMode"]:checked')?.value || 'perBet',
    rows: rows.map(({ nameInput, oddInput }) => ({
      name: nameInput.value || "",
      odd: oddInput.value || "",
    })),
  };
  try {
    localStorage.setItem("systemBetCalcState", JSON.stringify(data));
  } catch {}
}

function loadState() {
  let data = null;
  try {
    data = JSON.parse(localStorage.getItem("systemBetCalcState"));
  } catch {}
  if (!data) return;

  // Restore systemType and stake
  const systemSelect = document.getElementById("systemType");
  if (data.systemType && systemSelect.querySelector(`option[value="${data.systemType}"]`)) {
    systemSelect.value = data.systemType;
  }
  if (typeof data.stake !== "undefined") {
    document.getElementById("stake").value = data.stake;
  }
  if (data.stakeMode) {
    const modeEl = document.querySelector(`input[name="stakeMode"][value="${data.stakeMode}"]`);
    if (modeEl) modeEl.checked = true;
  }

  // Restore rows
  const tbody = document.querySelector("#matchTable tbody");
  tbody.innerHTML = "";
  if (Array.isArray(data.rows)) {
    data.rows.forEach((r) => addMatchRow(r.name, r.odd));
  }
}

// ---------- Core Calculation ----------
function updatePayout() {
  const { matches, odds, stake } = collectValidData();
  const systemType = document.getElementById("systemType").value;
  const system = systems[systemType];
  const payoutTable = document.querySelector("#payoutTable tbody");
  payoutTable.innerHTML = "";

  // Build rows (label + index combinations) first
  const rows = [];
  if (system && odds.length === system.selections) {
    system.bets.forEach((bet) => {
      rows.push({ label: bet.label, indexCombos: getIndexCombinations(odds.length, bet.size) });
    });
  } else {
    if (odds.length >= 1 && (!system || system.bets.some((b) => b.size === 1))) {
      rows.push({ label: "Singles", indexCombos: getIndexCombinations(odds.length, 1) });
    }
    if (odds.length >= 2) rows.push({ label: "Doubles", indexCombos: getIndexCombinations(odds.length, 2) });
    if (odds.length >= 3) rows.push({ label: "Trebles", indexCombos: getIndexCombinations(odds.length, 3) });
    if (odds.length >= 4) rows.push({ label: "Fourfold", indexCombos: getIndexCombinations(odds.length, 4) });
  }

  // Determine stake mode and per-bet stake
  const stakeMode = document.querySelector('input[name="stakeMode"]:checked')?.value || 'perBet';
  const totalBetsAll = rows.reduce((acc, r) => acc + r.indexCombos.length, 0);
  const perBetStake = stakeMode === 'totalBudget' ? (totalBetsAll > 0 ? stake / totalBetsAll : 0) : stake;

  const totals = { totalReturn: 0, totalBets: 0, totalStake: 0 };
  rows.forEach((r) => {
    renderRow(r.label, r.indexCombos, odds, matches, perBetStake, payoutTable, totals);
  });

  document.querySelector(".total").textContent = `Total Return: ${currency(totals.totalReturn)}`;
  const totalStakeEl = document.querySelector(".total-stake");
  if (totalStakeEl) totalStakeEl.textContent = `Total Stake: ${currency(totals.totalStake)}`;
  document.querySelector(".bet-count").textContent = `Total Bets: ${totals.totalBets}`;
}

// ---------- UI actions ----------
function addMatchRow(name = "", odd = "") {
  const table = document.querySelector("#matchTable tbody");
  const row = document.createElement("tr");
  row.innerHTML = `
    <td><input type="text" placeholder="Match name" value="${String(name).replace(/"/g, '&quot;')}" /></td>
    <td><input type="number" step="0.01" placeholder="Odds" value="${String(odd).replace(/"/g, '&quot;')}" /></td>
    <td><button class="delete">🗑️</button></td>
  `;
  table.appendChild(row);
}

document.addEventListener("DOMContentLoaded", () => {
  // Add match row (button)
  document.getElementById("addMatch")?.addEventListener("click", () => {
    addMatchRow();
    saveState();
  });

  // Delete match row (delegate)
  document.querySelector("#matchTable")?.addEventListener("click", (e) => {
    const target = e.target;
    if (target && target.classList && target.classList.contains("delete")) {
      target.closest("tr")?.remove();
      saveState();
      updatePayout();
    }
  });

  // Reset button
  document.getElementById("reset")?.addEventListener("click", () => {
    document.querySelector("#matchTable tbody").innerHTML = "";
    document.getElementById("stake").value = 1;
    document.querySelector("#payoutTable tbody").innerHTML = "";
    document.querySelector(".total").textContent = "Total: $0.00";
    document.querySelector(".bet-count").textContent = "Total Bets: 0";
    try { localStorage.removeItem("systemBetCalcState"); } catch {}
  });

  // Update payouts when odds, stake, or system type change + persist
  // Use input and change to catch number field changes on some browsers
  document.addEventListener("input", (e) => {
    if (e.target.closest("#matchTable") || e.target.id === "stake" || e.target.id === "systemType") {
      saveState();
      updatePayout();
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target.closest("#matchTable") || e.target.id === "stake" || e.target.id === "systemType") {
      saveState();
      updatePayout();
    }
  });

  // Explicit listener for system selector to guarantee recalculation
  const systemSelectEl = document.getElementById("systemType");
  if (systemSelectEl) {
    systemSelectEl.addEventListener("change", () => {
      saveState();
      updatePayout();
    });
  }

  // Stake mode radios
  document.querySelectorAll('input[name="stakeMode"]').forEach((el) => {
    el.addEventListener('change', () => {
      saveState();
      updatePayout();
    });
  });

  // ---------- Boot ----------
  loadState();
  updatePayout();
});
