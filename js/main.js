// js/main.js
import { saveExpense } from "./storage.js";
import { renderExpenseTable } from "./expenseTable.js";
import { initBudgetForm } from "./budgetForm.js"; // ✅ add this

document.addEventListener("DOMContentLoaded", async () => {
  // ✅ Initialize Materialize selects & labels
  const selects = document.querySelectorAll("select");
  M.FormSelect.init(selects);
  M.updateTextFields();

  // ✅ Initialize budget form on page load
  await initBudgetForm(); // ← put it here

  const monthInput = document.getElementById("month-filter");
  const form = document.getElementById("add-expense-form");
  const statusEl = document.getElementById("form-status-message");

  // Default month = current month (YYYY-MM)
  if (monthInput && !monthInput.value) {
    monthInput.value = new Date().toISOString().slice(0, 7);
  }

  const sortDirection = "desc"; // change to "asc" for oldest-first

  // Initial table render
  await renderExpenseTable({ monthISO: monthInput?.value, sortDirection });

  // Change month filter
  monthInput?.addEventListener("change", async () => {
    await renderExpenseTable({ monthISO: monthInput.value, sortDirection });
  });

  // Add expense submit
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    statusEl.textContent = "";

    const date = document.getElementById("date")?.value;
    const description = document.getElementById("description")?.value?.trim();
    const amount = document.getElementById("amount")?.value;
    const category = document.getElementById("category")?.value;
    const name = document.getElementById("name")?.value;

    if (!date || !description || !amount || !category || !name) {
      statusEl.textContent = "Please complete all fields.";
      statusEl.className = "red-text";
      return;
    }

    try {
      await saveExpense({ date, description, amount, category, name });
      form.reset();
      M.updateTextFields();
      M.FormSelect.init(document.querySelectorAll("select"));
      statusEl.textContent = "Expense added successfully!";
      statusEl.className = "green-text";

      await renderExpenseTable({ monthISO: monthInput.value, sortDirection });
    } catch (err) {
      console.error(err);
      statusEl.textContent = "Failed to add expense. Please try again.";
      statusEl.className = "red-text";
    }
  });
});
