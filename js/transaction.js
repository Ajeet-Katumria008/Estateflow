/* =====================================
   ESTATEFLOW - TRANSACTIONS MANAGEMENT
===================================== */

import { waitForUser, loadCloudData, saveCloudData, subscribeCloudData } from "./rtdb-store.js";

document.addEventListener("DOMContentLoaded", function () {

  // =====================================
  // ELEMENTS
  // =====================================

  const modal = document.getElementById("transactionModal");
  const form = document.getElementById("transactionForm");

  const addBtn = document.getElementById("addTransactionBtn");
  const emptyAddBtn = document.getElementById("emptyStateAddBtn");

  const closeBtn = document.getElementById("closeTransactionModal");
  const cancelBtn = document.getElementById("cancelTransactionBtn");

  const tableBody = document.getElementById("transactionTableBody");
  const emptyState = document.getElementById("emptyState");

  const searchInput = document.getElementById("transactionSearch");
  const typeFilter = document.getElementById("transactionTypeFilter");
  const statusFilter = document.getElementById("transactionStatusFilter");

  const propertySelect = document.getElementById("transactionProperty");
  const customerSelect = document.getElementById("transactionCustomer");

  const transactionType = document.getElementById("transactionType");
  const transactionAmount = document.getElementById("transactionAmount");
  const transactionDate = document.getElementById("transactionDate");
  const transactionStatus = document.getElementById("transactionStatus");
  const transactionNotes = document.getElementById("transactionDescription");

  const totalTransactions = document.getElementById("totalTransactions");
  const completedTransactions = document.getElementById("completedTransactions");
  const pendingTransactions = document.getElementById("pendingTransactions");
  const totalRevenue = document.getElementById("totalRevenue");


  // =====================================
  // STORAGE & RTDB STATE
  // =====================================

  const STORAGE_KEY = "estateFlowTransactions";
  const PROPERTIES_KEY = "estateFlowProperties";
  const CUSTOMERS_KEY = "estateFlowCustomers";

  function normalizeArray(val) {
    if (Array.isArray(val)) return val.filter(Boolean);
    if (val && typeof val === "object") return Object.values(val).filter(Boolean);
    return [];
  }

  let currentUserId = null;
  let transactions = normalizeArray(
    JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")
  );
  let editingTransactionId = null;

  function saveTransactions() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    if (currentUserId) {
      saveCloudData(currentUserId, STORAGE_KEY, transactions).catch((err) =>
        console.warn("Failed to sync transactions to RTDB:", err)
      );
    }
  }


  // =====================================
  // HELPERS
  // =====================================

  function formatCurrency(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    });
  }

  function generateId() {
    return "TRX-" + Date.now().toString().slice(-6);
  }

  function formatDate(date) {
    if (!date) return "-";
    return new Date(date + "T00:00:00").toLocaleDateString("en-IN");
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }


  // =====================================
  // LOAD PROPERTIES & CUSTOMERS
  // =====================================

  function findData(keys) {
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const list = normalizeArray(JSON.parse(raw));
        if (list.length > 0) return list;
      } catch (error) {
        console.warn("Unable to read:", key);
      }
    }
    return [];
  }

  function getProperties() {
    return findData([
      PROPERTIES_KEY,
      "properties",
      "propertyData",
      "propertyList"
    ]);
  }

  function getCustomers() {
    return findData([
      CUSTOMERS_KEY,
      "customers",
      "customerData",
      "customerList"
    ]);
  }


  // =====================================
  // POPULATE DROPDOWNS
  // =====================================

  function populateProperties() {
    if (!propertySelect) return;

    const prevVal = propertySelect.value;
    propertySelect.innerHTML = '<option value="">Select Property</option>';

    const properties = getProperties();

    properties.forEach(function (property, index) {
      const id =
        property.id ??
        property.propertyId ??
        property._id ??
        index;

      const name =
        property.title ??
        property.name ??
        property.propertyName ??
        `Property ${index + 1}`;

      const option = document.createElement("option");
      option.value = String(id);
      option.textContent = name;
      propertySelect.appendChild(option);
    });

    if (prevVal) {
      propertySelect.value = prevVal;
    }
  }

  function populateCustomers() {
    if (!customerSelect) return;

    const prevVal = customerSelect.value;
    customerSelect.innerHTML = '<option value="">Select Customer</option>';

    const customers = getCustomers();

    customers.forEach(function (customer, index) {
      const name =
        customer.name ??
        customer.fullName ??
        customer.customerName ??
        `Customer ${index + 1}`;

      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      customerSelect.appendChild(option);
    });

    if (prevVal) {
      customerSelect.value = prevVal;
    }
  }


  function openModal() {
    if (!modal || !form) return;

    editingTransactionId = null;
    form.reset();

    modal.hidden = false;
    modal.style.display = "flex";

    populateProperties();
    populateCustomers();

    if (transactionDate) {
      transactionDate.value = new Date().toISOString().split("T")[0];
    }

    const modalTitle = modal.querySelector(".modal-header h2");
    if (modalTitle) {
      modalTitle.textContent = "Add Transaction";
    }
  }

  function closeModal() {
    if (!modal || !form) return;

    modal.hidden = true;
    modal.style.display = "none";

    form.reset();
    editingTransactionId = null;

    const modalTitle = modal.querySelector(".modal-header h2");
    if (modalTitle) {
      modalTitle.textContent = "Add Transaction";
    }
  }


  // =====================================
  // MODAL EVENT LISTENERS
  // =====================================

  if (addBtn) addBtn.addEventListener("click", openModal);
  if (emptyAddBtn) emptyAddBtn.addEventListener("click", openModal);
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (cancelBtn) cancelBtn.addEventListener("click", closeModal);

  if (modal) {
    modal.addEventListener("click", function (event) {
      if (event.target === modal) {
        closeModal();
      }
    });
  }


  // =====================================
  // ADD / EDIT TRANSACTION
  // =====================================

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      if (
        !propertySelect ||
        !customerSelect ||
        !transactionType ||
        !transactionAmount ||
        !transactionDate ||
        !transactionStatus ||
        !transactionNotes
      ) {
        console.error("Transaction form fields are missing!");
        return;
      }

      const amount = Number(transactionAmount.value);

      if (!amount || amount <= 0) {
        alert("Please enter a valid amount.");
        return;
      }

      const properties = getProperties();
      const selectedProperty = properties.find(function (property, index) {
        const id =
          property.id ??
          property.propertyId ??
          property._id ??
          index;
        return String(id) === String(propertySelect.value);
      });

      const propertyName = selectedProperty
        ? selectedProperty.title ||
        selectedProperty.name ||
        selectedProperty.propertyName ||
        "Property"
        : propertySelect.options[propertySelect.selectedIndex]?.text || "Property";

      const customerName = customerSelect.value.trim();

      const existingTransaction = transactions.find(function (transaction) {
        return String(transaction.id) === String(editingTransactionId);
      });

      const transactionData = {
        id: editingTransactionId || generateId(),
        propertyId: propertySelect.value,
        propertyName: propertyName,
        customerId: "",
        customerName: customerName,
        type: transactionType.value,
        amount: amount,
        date: transactionDate.value,
        status: transactionStatus.value,
        notes: transactionNotes.value.trim(),
        createdAt: existingTransaction
          ? existingTransaction.createdAt
          : new Date().toISOString()
      };

      if (editingTransactionId) {
        transactions = transactions.map(function (transaction) {
          return String(transaction.id) === String(editingTransactionId)
            ? transactionData
            : transaction;
        });
        alert("Transaction updated successfully!");
      } else {
        transactions.unshift(transactionData);
        alert("Transaction added successfully!");
      }

      saveTransactions();
      renderTransactions();
      updateStatistics();
      closeModal();
      editingTransactionId = null;
    });
  }


  // =====================================
  // DISPLAY TRANSACTIONS
  // =====================================

  function renderTransactions() {
    if (!tableBody) {
      console.error("Transaction table body not found!");
      return;
    }

    tableBody.innerHTML = "";

    const search = searchInput ? searchInput.value.toLowerCase().trim() : "";
    const selectedType = typeFilter ? typeFilter.value : "";
    const selectedStatus = statusFilter ? statusFilter.value : "";

    const filtered = transactions.filter(function (transaction) {
      const transactionId = String(transaction.id || "").toLowerCase();
      const propertyName = String(transaction.propertyName || "").toLowerCase();
      const customerName = String(transaction.customerName || "").toLowerCase();
      const tType = String(transaction.type || "").toLowerCase();
      const tStatus = String(transaction.status || "").toLowerCase();

      const matchesSearch =
        transactionId.includes(search) ||
        propertyName.includes(search) ||
        customerName.includes(search) ||
        tType.includes(search) ||
        tStatus.includes(search);

      const matchesType =
        selectedType === "" ||
        selectedType === "all" ||
        transaction.type === selectedType;

      const matchesStatus =
        selectedStatus === "" ||
        selectedStatus === "all" ||
        transaction.status === selectedStatus;

      return matchesSearch && matchesType && matchesStatus;
    });

    if (filtered.length === 0) {
      if (emptyState) emptyState.style.display = "block";
      return;
    }

    if (emptyState) emptyState.style.display = "none";

    filtered.forEach(function (transaction) {
      const row = document.createElement("tr");

      row.innerHTML = `
        <td>${escapeHTML(String(transaction.id || "-"))}</td>
        <td>${escapeHTML(String(transaction.propertyName || "-"))}</td>
        <td>${escapeHTML(String(transaction.customerName || "-"))}</td>
        <td>${escapeHTML(String(transaction.type || "-"))}</td>
        <td>${formatCurrency(Number(transaction.amount) || 0)}</td>
        <td>${formatDate(transaction.date)}</td>
        <td>${escapeHTML(String(transaction.status || "-"))}</td>
        <td>
          <button
            type="button"
            class="view-description-btn"
            data-id="${escapeHTML(String(transaction.id || ""))}"
          >
            <i class="fa-solid fa-eye"></i>
            View
          </button>
        </td>
        <td class="transaction-actions">
          <button
            type="button"
            class="edit-transaction-btn"
            data-id="${escapeHTML(String(transaction.id || ""))}"
            title="Edit Transaction"
          >
            <i class="fa-solid fa-pen-to-square"></i>
          </button>
          <button
            type="button"
            class="delete-transaction-btn"
            data-id="${escapeHTML(String(transaction.id || ""))}"
            title="Delete Transaction"
          >
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      `;

      tableBody.appendChild(row);
    });
  }


  // =====================================
  // EDIT / DELETE / VIEW TRANSACTION
  // =====================================

  const descriptionModal = document.getElementById("descriptionModal");
  const descriptionModalText = document.getElementById("descriptionModalText");
  const closeDescriptionModal = document.getElementById("closeDescriptionModal");

  if (tableBody) {
    tableBody.addEventListener("click", function (event) {
      const editButton = event.target.closest(".edit-transaction-btn");
      const deleteButton = event.target.closest(".delete-transaction-btn");
      const viewButton = event.target.closest(".view-description-btn");

      if (editButton) {
        const id = editButton.dataset.id;
        const transaction = transactions.find(function (item) {
          return String(item.id) === String(id);
        });

        if (!transaction) {
          alert("Transaction not found!");
          return;
        }

        editingTransactionId = transaction.id;
        form.reset();

        populateProperties();
        populateCustomers();

        modal.hidden = false;
        modal.style.display = "flex";

        const modalTitle = modal.querySelector(".modal-header h2");
        if (modalTitle) {
          modalTitle.textContent = "Edit Transaction";
        }

        propertySelect.value = String(transaction.propertyId || "");
        customerSelect.value = transaction.customerName || "";
        transactionType.value = transaction.type || "";
        transactionAmount.value = transaction.amount || "";
        transactionDate.value = transaction.date || "";
        transactionStatus.value = transaction.status || "pending";
        transactionNotes.value = transaction.notes || transaction.description || "";
        return;
      }

      if (deleteButton) {
        const id = deleteButton.dataset.id;
        const confirmed = confirm("Are you sure you want to delete this transaction?");
        if (!confirmed) return;

        transactions = transactions.filter(function (transaction) {
          return String(transaction.id) !== String(id);
        });

        saveTransactions();
        renderTransactions();
        updateStatistics();
        return;
      }

      if (viewButton) {
        const id = viewButton.dataset.id;
        const transaction = transactions.find(function (item) {
          return String(item.id) === String(id);
        });
        if (!transaction) return;

        const description =
          transaction.notes ||
          transaction.description ||
          "No description was added for this transaction.";

        if (descriptionModalText) {
          descriptionModalText.textContent = description;
        }

        if (descriptionModal) {
          descriptionModal.hidden = false;
          descriptionModal.style.display = "flex";
        }
      }
    });
  }

  if (closeDescriptionModal && descriptionModal) {
    closeDescriptionModal.addEventListener("click", function () {
      descriptionModal.hidden = true;
      descriptionModal.style.display = "none";
    });
  }

  if (descriptionModal) {
    descriptionModal.addEventListener("click", function (event) {
      if (event.target === descriptionModal) {
        descriptionModal.hidden = true;
        descriptionModal.style.display = "none";
      }
    });
  }


  // =====================================
  // SEARCH, FILTERS & STATISTICS
  // =====================================

  if (searchInput) searchInput.addEventListener("input", renderTransactions);
  if (typeFilter) typeFilter.addEventListener("change", renderTransactions);
  if (statusFilter) statusFilter.addEventListener("change", renderTransactions);

  function updateStatistics() {
    const total = transactions.length;
    const completed = transactions.filter((t) => t.status === "completed").length;
    const pending = transactions.filter((t) => t.status === "pending").length;
    const revenue = transactions.reduce((sum, t) => {
      return t.status === "completed" ? sum + (Number(t.amount) || 0) : sum;
    }, 0);

    if (totalTransactions) totalTransactions.textContent = total;
    if (completedTransactions) completedTransactions.textContent = completed;
    if (pendingTransactions) pendingTransactions.textContent = pending;
    if (totalRevenue) totalRevenue.textContent = formatCurrency(revenue);
  }


  // =====================================
  // INITIALIZE & SYNC WITH RTDB
  // =====================================

  renderTransactions();
  updateStatistics();

  waitForUser().then(async (user) => {
    if (!user) return;
    currentUserId = user.uid;

    const [cloudTrx, cloudProps, cloudCust] = await Promise.all([
      loadCloudData(currentUserId, STORAGE_KEY, null),
      loadCloudData(currentUserId, PROPERTIES_KEY, null),
      loadCloudData(currentUserId, CUSTOMERS_KEY, null)
    ]);

    if (cloudTrx !== null) {
      transactions = normalizeArray(cloudTrx);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } else if (transactions.length > 0) {
      saveCloudData(currentUserId, STORAGE_KEY, transactions).catch(() => { });
    }

    if (cloudProps !== null) {
      localStorage.setItem(PROPERTIES_KEY, JSON.stringify(normalizeArray(cloudProps)));
    }
    if (cloudCust !== null) {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(normalizeArray(cloudCust)));
    }

    renderTransactions();
    updateStatistics();

    subscribeCloudData(currentUserId, STORAGE_KEY, (val) => {
      transactions = normalizeArray(val);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
      renderTransactions();
      updateStatistics();
    });

    subscribeCloudData(currentUserId, PROPERTIES_KEY, (val) => {
      localStorage.setItem(PROPERTIES_KEY, JSON.stringify(normalizeArray(val)));
    });

    subscribeCloudData(currentUserId, CUSTOMERS_KEY, (val) => {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(normalizeArray(val)));
    });
  });

});