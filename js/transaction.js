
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
  // STORAGE
  // =====================================

  const STORAGE_KEY = "estateFlowTransactions";

  let transactions = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || "[]"
  );

  let editingTransactionId = null;


  function saveTransactions() {

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(transactions)
    );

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
  // FIND EXISTING DATA
  // =====================================

  function findData(keys) {

    for (const key of keys) {

      const data = localStorage.getItem(key);

      if (!data) continue;

      try {

        const parsed = JSON.parse(data);

        if (Array.isArray(parsed)) {
          return parsed;
        }

      } catch (error) {

        console.log("Unable to read:", key);

      }

    }

    return [];

  }


  function getProperties() {

    return findData([
      "properties",
      "estateFlowProperties",
      "propertyData",
      "propertyList"
    ]);

  }


  function getCustomers() {

    return findData([
      "customers",
      "estateFlowCustomers",
      "customerData",
      "customerList"
    ]);

  }


  // =====================================
  // POPULATE PROPERTY DROPDOWN
  // =====================================

  function populateProperties() {

    if (!propertySelect) return;

    propertySelect.innerHTML =
      '<option value="">Select Property</option>';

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

      option.value = id;
      option.textContent = name;

      propertySelect.appendChild(option);

    });

  }


  // =====================================
  // POPULATE CUSTOMER DROPDOWN
  // =====================================

  function populateCustomers() {

    if (!customerSelect) return;

    customerSelect.innerHTML =
      '<option value="">Select Customer</option>';

    const customers = getCustomers();

    customers.forEach(function (customer, index) {

      const id =
        customer.id ??
        customer.customerId ??
        customer._id ??
        index;

      const name =
        customer.name ??
        customer.fullName ??
        customer.customerName ??
        `Customer ${index + 1}`;

      const option = document.createElement("option");

      option.value = id;
      option.textContent = name;

      customerSelect.appendChild(option);

    });

  }


  function openModal() {

    if (!modal || !form) return;

    editingTransactionId = null;

    form.reset();

    modal.hidden = false;
    modal.style.display = "flex";

    if (propertySelect) {
      populateProperties();
    }

    if (transactionDate) {
      transactionDate.value =
        new Date().toISOString().split("T")[0];
    }

    const modalTitle = modal.querySelector(".modal-header h2");

    if (modalTitle) {
      modalTitle.textContent = "Add Transaction";
    }

  }
  // =====================================
  // CLOSE MODAL
  // =====================================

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
  // EVENT LISTENERS
  // =====================================

  if (addBtn) {
    addBtn.addEventListener("click", openModal);
  }

  if (emptyAddBtn) {
    emptyAddBtn.addEventListener("click", openModal);
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", closeModal);
  }

  if (cancelBtn) {
    cancelBtn.addEventListener("click", closeModal);
  }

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

        return String(id) === propertySelect.value;

      });

      const propertyName = selectedProperty
        ? selectedProperty.title ||
        selectedProperty.name ||
        selectedProperty.propertyName ||
        "Property"
        : propertySelect.options[propertySelect.selectedIndex]?.text || "Property";

      const customerName = customerSelect.value.trim();

      // Find existing transaction if editing
      const existingTransaction = transactions.find(function (transaction) {
        return transaction.id === editingTransactionId;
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

        // UPDATE EXISTING TRANSACTION
        transactions = transactions.map(function (transaction) {

          return transaction.id === editingTransactionId
            ? transactionData
            : transaction;

        });

        alert("Transaction updated successfully!");

      } else {

        // ADD NEW TRANSACTION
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

    // Get search value
    const search = searchInput
      ? searchInput.value.toLowerCase().trim()
      : "";

    // Get selected filters
    const selectedType = typeFilter
      ? typeFilter.value
      : "";

    const selectedStatus = statusFilter
      ? statusFilter.value
      : "";

    // Filter transactions
    const filtered = transactions.filter(function (transaction) {

      const transactionId = String(transaction.id || "").toLowerCase();

      const propertyName = String(transaction.propertyName || "").toLowerCase();

      const customerName = String(transaction.customerName || "").toLowerCase();

      const transactionType = String(transaction.type || "").toLowerCase();

      const transactionStatus = String(transaction.status || "").toLowerCase();

      // Search matching
      const matchesSearch =
        transactionId.includes(search) ||
        propertyName.includes(search) ||
        customerName.includes(search) ||
        transactionType.includes(search) ||
        transactionStatus.includes(search);

      // Type matching
      const matchesType =
        selectedType === "" ||
        selectedType === "all" ||
        transaction.type === selectedType;

      // Status matching
      const matchesStatus =
        selectedStatus === "" ||
        selectedStatus === "all" ||
        transaction.status === selectedStatus;

      return matchesSearch && matchesType && matchesStatus;

    });


    // Empty state
    if (filtered.length === 0) {

      if (emptyState) {
        emptyState.style.display = "block";
      }

      return;

    }


    // Hide empty state
    if (emptyState) {
      emptyState.style.display = "none";
    }


    // Display transactions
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
  // EDIT / DELETE TRANSACTION
  // =====================================

  if (tableBody) {

    tableBody.addEventListener("click", function (event) {

      const editButton = event.target.closest(".edit-transaction-btn");
      const deleteButton = event.target.closest(".delete-transaction-btn");

      // ================= EDIT =================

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

        // Open modal
        modal.hidden = false;
        modal.style.display = "flex";

        // Change modal title
        const modalTitle = modal.querySelector(".modal-header h2");

        if (modalTitle) {
          modalTitle.textContent = "Edit Transaction";
        }

        // Fill form
        propertySelect.value = transaction.propertyId || "";

        customerSelect.value = transaction.customerName || "";

        transactionType.value = transaction.type || "";

        transactionAmount.value = transaction.amount || "";

        transactionDate.value = transaction.date || "";

        transactionStatus.value = transaction.status || "pending";

        transactionNotes.value =
          transaction.notes || transaction.description || "";

        return;

      }


      // ================= DELETE =================

      if (deleteButton) {

        const id = deleteButton.dataset.id;

        const confirmed = confirm(
          "Are you sure you want to delete this transaction?"
        );

        if (!confirmed) return;

        transactions = transactions.filter(function (transaction) {
          return String(transaction.id) !== String(id);
        });

        saveTransactions();

        renderTransactions();

        updateStatistics();

      }

    });

  }

  // =====================================
  // VIEW TRANSACTION DESCRIPTION
  // =====================================

  const descriptionModal = document.getElementById("descriptionModal");
  const descriptionModalText = document.getElementById("descriptionModalText");
  const closeDescriptionModal = document.getElementById("closeDescriptionModal");

  if (tableBody) {

    tableBody.addEventListener("click", function (event) {

      const viewButton = event.target.closest(".view-description-btn");

      if (!viewButton) return;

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

    });

  }


  // Close popup using close button
  if (closeDescriptionModal) {

    closeDescriptionModal.addEventListener("click", function () {

      descriptionModal.hidden = true;
      descriptionModal.style.display = "none";

    });

  }


  // Close popup by clicking outside
  if (descriptionModal) {

    descriptionModal.addEventListener("click", function (event) {

      if (event.target === descriptionModal) {

        descriptionModal.hidden = true;
        descriptionModal.style.display = "none";

      }

    });

  }

  // =====================================
  // SEARCH
  // =====================================

  if (searchInput) {
    searchInput.addEventListener("input", renderTransactions);
  }


  // =====================================
  // FILTER TYPE
  // =====================================

  if (typeFilter) {
    typeFilter.addEventListener("change", renderTransactions);
  }


  // =====================================
  // FILTER STATUS
  // =====================================

  if (statusFilter) {
    statusFilter.addEventListener("change", renderTransactions);
  }


  // =====================================
  // STATISTICS
  // =====================================

  function updateStatistics() {

    // Total transactions
    const total = transactions.length;

    // Completed transactions
    const completed = transactions.filter(function (transaction) {

      return transaction.status === "completed";

    }).length;

    // Pending transactions
    const pending = transactions.filter(function (transaction) {

      return transaction.status === "pending";

    }).length;

    // Calculate completed transaction revenue
    const revenue = transactions.reduce(function (sum, transaction) {

      if (transaction.status === "completed") {

        return sum + (Number(transaction.amount) || 0);

      }

      return sum;

    }, 0);

    // Update HTML statistics
    if (totalTransactions) {
      totalTransactions.textContent = total;
    }

    if (completedTransactions) {
      completedTransactions.textContent = completed;
    }

    if (pendingTransactions) {
      pendingTransactions.textContent = pending;
    }

    if (totalRevenue) {
      totalRevenue.textContent = formatCurrency(revenue);
    }

  }


  // =====================================
  // INITIALIZE
  // =====================================

  renderTransactions();

  updateStatistics();

});
