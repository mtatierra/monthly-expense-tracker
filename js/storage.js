// js/storage.js
import { db } from "./firebaseInit.js";
import {
  collection,
  addDoc,
  getDocs,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const EXPENSES_COLLECTION = "expenses";
const BUDGETS_COLLECTION = "budgets";

// Ensure Firestore gets a proper Date/Timestamp for the `date` field
function normalizeToDate(input) {
  if (!input) return new Date();
  if (typeof input?.toDate === "function") return input.toDate(); // Timestamp → Date
  if (input instanceof Date) return input;
  if (typeof input === "number") return new Date(input);
  return new Date(input); // handles "YYYY-MM-DD" or ISO
}

/* =========================
 *  EXPENSES
 * ========================= */

// Create
export async function saveExpense(expense) {
  try {
    const payload = {
      ...expense,
      amount: Number(expense.amount) || 0,
      date: normalizeToDate(expense.date),
    };
    await addDoc(collection(db, EXPENSES_COLLECTION), payload);
    console.log("Expense saved to Firestore");
  } catch (e) {
    console.error("Error saving expense:", e);
    throw e;
  }
}

// Read all (sorted)
export async function getAllExpenses(sortDirection = "asc") {
  const q = query(
    collection(db, EXPENSES_COLLECTION),
    orderBy("date", sortDirection) // "asc" | "desc"
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Read by month (YYYY-MM) using date range filter
export async function getExpensesByMonth(monthISO, sortDirection = "desc") {
  if (!monthISO) return getAllExpenses(sortDirection);

  const [y, m] = monthISO.split("-").map(Number);
  // Use UTC to avoid timezone edge cases
  const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(y, m, 1, 0, 0, 0)); // first day of next month

  const q = query(
    collection(db, EXPENSES_COLLECTION),
    where("date", ">=", start),
    where("date", "<", end),
    orderBy("date", sortDirection)
  );

  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Update
export async function updateExpense(id, updatedExpense) {
  try {
    const ref = doc(db, EXPENSES_COLLECTION, id);
    const payload = {
      ...updatedExpense,
      ...(updatedExpense.date
        ? { date: normalizeToDate(updatedExpense.date) }
        : {}),
      ...(updatedExpense.amount !== undefined
        ? { amount: Number(updatedExpense.amount) || 0 }
        : {}),
    };
    await updateDoc(ref, payload);
    console.log("Expense updated");
  } catch (e) {
    console.error("Error updating expense:", e);
    throw e;
  }
}

// Delete
export async function deleteExpense(id) {
  try {
    await deleteDoc(doc(db, EXPENSES_COLLECTION, id));
    console.log("Expense deleted");
  } catch (e) {
    console.error("Error deleting expense:", e);
    throw e;
  }
}

// Optional: filtered by user (also sorted)
export async function getExpensesByUser(userName, sortDirection = "desc") {
  try {
    const q = query(
      collection(db, EXPENSES_COLLECTION),
      where("name", "==", userName),
      orderBy("date", sortDirection)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.error("Error fetching by user:", e);
    return [];
  }
}

/* =========================
 *  BUDGETS
 * ========================= */

export async function saveMonthlyBudgetToFirestore(budgets) {
  const ops = Object.entries(budgets).map(([name, amount]) =>
    setDoc(doc(db, BUDGETS_COLLECTION, name), { name, amount })
  );
  await Promise.all(ops);
}

export async function getMonthlyBudgetFromFirestore() {
  const snapshot = await getDocs(collection(db, BUDGETS_COLLECTION));
  const data = {};
  snapshot.forEach((d) => {
    const b = d.data();
    const amt = parseFloat(b.amount);
    data[b.name] = isNaN(amt) ? 0 : amt;
  });
  data.total = (data.claire || 0) + (data.marbs || 0);
  return data;
}
