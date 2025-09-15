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
  orderBy, // ✅ add this
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const EXPENSES_COLLECTION = "expenses";
const BUDGETS_COLLECTION = "budgets";

// ✅ Ensure Firestore gets a proper Date/Timestamp
function normalizeToDate(input) {
  if (!input) return new Date();
  if (input instanceof Date) return input;
  if (typeof input === "number") return new Date(input);
  // accept ISO or YYYY-MM-DD strings
  return new Date(input);
}

//
// 🔹 EXPENSE FUNCTIONS
//

// Save a new expense (normalize date)
export async function saveExpense(expense) {
  try {
    const payload = {
      ...expense,
      date: normalizeToDate(expense.date), // ✅ important for ordering
    };
    await addDoc(collection(db, EXPENSES_COLLECTION), payload);
    console.log("Expense saved to Firestore");
  } catch (e) {
    console.error("Error saving expense:", e);
  }
}

// Get all expenses (✅ sorted by date: newest first)
export async function getAllExpenses() {
  const q = query(
    collection(db, EXPENSES_COLLECTION),
    orderBy("date", "asc") // ✅ sorting happens in Firestore
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}

// Update an existing expense by Firestore ID
export async function updateExpense(id, updatedExpense) {
  try {
    const expenseRef = doc(db, EXPENSES_COLLECTION, id);
    const payload = {
      ...updatedExpense,
      ...(updatedExpense.date
        ? { date: normalizeToDate(updatedExpense.date) }
        : {}),
    };
    await updateDoc(expenseRef, payload);
    console.log("Expense updated in Firestore");
  } catch (e) {
    console.error("Error updating expense:", e);
  }
}

// Delete an expense by Firestore ID
export async function deleteExpense(id) {
  try {
    const expenseRef = doc(db, EXPENSES_COLLECTION, id);
    await deleteDoc(expenseRef);
    console.log("Expense deleted from Firestore");
  } catch (e) {
    console.error("Error deleting expense:", e);
  }
}

// Get expenses filtered by user name (✅ and sorted by date)
export async function getExpensesByUser(userName) {
  try {
    const q = query(
      collection(db, EXPENSES_COLLECTION),
      where("name", "==", userName),
      orderBy("date", "desc") // ✅ combine filter + sort
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (e) {
    console.error("Error fetching user-specific expenses:", e);
    return [];
  }
}

//
// 🔹 BUDGET FUNCTIONS
//

export async function saveMonthlyBudgetToFirestore(budgets) {
  const budgetPromises = Object.entries(budgets).map(([name, amount]) =>
    setDoc(doc(db, BUDGETS_COLLECTION, name), { name, amount })
  );
  try {
    await Promise.all(budgetPromises);
    console.log("Budgets saved to Firestore");
  } catch (e) {
    console.error("Error saving budgets:", e);
  }
}

export async function getMonthlyBudgetFromFirestore() {
  const snapshot = await getDocs(collection(db, "budgets"));
  const data = {};
  snapshot.forEach((doc) => {
    const budget = doc.data();
    const amount = parseFloat(budget.amount);
    data[budget.name] = isNaN(amount) ? 0 : amount;
  });
  data.total = (data.claire || 0) + (data.marbs || 0);
  console.log("Final budget object:", data);
  return data;
}
