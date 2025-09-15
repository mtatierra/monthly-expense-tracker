// js/expenseTable.js
import {
  getAllExpenses,
  getExpensesByMonth,
  deleteExpense,
} from "./storage.js";

// Timestamp → Date OR string/number → Date
function toJsDate(d) {
  if (!d) return new Date();
  if (typeof d?.toDate === "function") return d.toDate();
  return new Date(d);
}

// Format as YYYY-MM-DD
function formatYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const fmtPHP = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
});

export async function renderExpenseTable({
  monthISO = null,
  sortDirection = "desc",
} = {}) {
  const tbody = document.getElementById("expense-tbody");
  if (!tbody) return;

  const expenses = monthISO
    ? await getExpensesByMonth(monthISO, sortDirection)
    : await getAllExpenses(sortDirection);

  tbody.innerHTML = "";

  for (const exp of expenses) {
    const dt = toJsDate(exp.date);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatYMD(dt)}</td>
      <td>${exp.description ?? ""}</td>
      <td>${fmtPHP.format(Number(exp.amount) || 0)}</td>
      <td>${exp.category ?? ""}</td>
      <td>${exp.name ?? ""}</td>
      <td>
        <button class="btn red lighten-1 delete-expense" data-id="${exp.id}">
          Delete
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  }

  // Delegate delete button clicks
  tbody.onclick = async (e) => {
    const btn = e.target.closest(".delete-expense");
    if (!btn) return;
    const id = btn.dataset.id;
    try {
      await deleteExpense(id);
      await renderExpenseTable({ monthISO, sortDirection });
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };
}
