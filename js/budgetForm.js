// js/budgetForm.js
import {
  getMonthlyBudgetFromFirestore,
  saveMonthlyBudgetToFirestore,
} from "./storage.js";

const fmtPHP = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
});

function toNumber(v) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

// tiny debounce to avoid saving on every keystroke
function debounce(fn, wait = 500) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

export async function initBudgetForm() {
  const claireInput = document.getElementById("budget-claire");
  const marbsInput = document.getElementById("budget-marbs");
  const totalEl = document.getElementById("budget-total-display");
  const statusEl = document.getElementById("budget-summary-output");

  if (!claireInput || !marbsInput || !totalEl) {
    console.warn("Budget form elements not found.");
    return;
  }

  // 1) Load existing budgets from Firestore and populate
  try {
    const b = await getMonthlyBudgetFromFirestore(); // {claire, marbs, total}
    if (b.claire !== undefined) claireInput.value = b.claire;
    if (b.marbs !== undefined) marbsInput.value = b.marbs;
    totalEl.textContent = fmtPHP.format((b.claire || 0) + (b.marbs || 0));
    // keep Materialize labels floating correctly
    if (window.M?.updateTextFields) M.updateTextFields();
  } catch (e) {
    console.error("Failed to load budgets:", e);
  }

  // helper to recompute and display total
  const updateTotal = () => {
    const claire = toNumber(claireInput.value);
    const marbs = toNumber(marbsInput.value);
    totalEl.textContent = fmtPHP.format(claire + marbs);
  };

  // 2) Auto-save (debounced) whenever inputs change
  const save = debounce(async () => {
    const payload = {
      claire: toNumber(claireInput.value),
      marbs: toNumber(marbsInput.value),
    };
    try {
      statusEl.textContent = "Saving…";
      statusEl.className = "grey-text";
      await saveMonthlyBudgetToFirestore(payload);
      statusEl.textContent = "Saved!";
      statusEl.className = "green-text";
    } catch (e) {
      console.error(e);
      statusEl.textContent = "Save failed";
      statusEl.className = "red-text";
    }
  }, 600);

  // 3) Wire events
  ["input", "change"].forEach((evt) => {
    claireInput.addEventListener(evt, () => {
      updateTotal();
      save();
    });
    marbsInput.addEventListener(evt, () => {
      updateTotal();
      save();
    });
  });
}
