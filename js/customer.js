/* =====================================
   ESTATEFLOW - CUSTOMER MANAGEMENT
===================================== */

import { waitForUser, loadCloudData, saveCloudData, subscribeCloudData } from "./rtdb-store.js";

document.addEventListener("DOMContentLoaded", function () {

  /* =====================================
     1. DOM ELEMENTS
  ===================================== */

  const addCustomerBtn = document.getElementById("addCustomerBtn") || document.querySelector(".add-customer-btn");
  const customerModal = document.getElementById("customerModal");
  const viewCustomerModal = document.getElementById("viewCustomerModal");

  const closeCustomerModalBtn = document.getElementById("closeCustomerModalBtn") || document.querySelector(".close-customer-modal");
  const cancelCustomerBtn = document.getElementById("cancelCustomerBtn") || document.querySelector(".cancel-customer-btn");
  const closeViewCustomerModalBtn = document.getElementById("closeViewCustomerModal");
  const editViewCustomerBtn = document.getElementById("editViewCustomerBtn");
  const removeViewCustomerBtn = document.getElementById("removeViewCustomerBtn");

  const customerForm = document.getElementById("customerForm");
  const customerTableBody = document.getElementById("customerTableBody");

  const customerSearch = document.getElementById("customerSearch");
  const customerTypeFilter = document.getElementById("customerTypeFilter");
  const customerStatusFilter = document.getElementById("customerStatusFilter");

  const noCustomers = document.getElementById("noCustomers");

  const customerName = document.getElementById("customerName");
  const customerPhone = document.getElementById("customerPhone");
  const customerEmail = document.getElementById("customerEmail");
  const customerType = document.getElementById("customerType");
  const interestedProperty = document.getElementById("interestedProperty");
  const customerStatus = document.getElementById("customerStatus");

  const customerModalTitle = document.getElementById("customerModalTitle");
  const saveCustomerBtn = document.getElementById("saveCustomerBtn");

  const totalCustomers = document.getElementById("totalCustomers");
  const totalBuyers = document.getElementById("totalBuyers");
  const totalRenters = document.getElementById("totalRenters");
  const interestedCustomers = document.getElementById("interestedCustomers");

  const viewCustomerName = document.getElementById("viewCustomerName");
  const viewCustomerPhone = document.getElementById("viewCustomerPhone");
  const viewCustomerEmail = document.getElementById("viewCustomerEmail");
  const viewCustomerType = document.getElementById("viewCustomerType");
  const viewCustomerProperty = document.getElementById("viewCustomerProperty");
  const viewCustomerStatus = document.getElementById("viewCustomerStatus");


  /* =====================================
     2. CUSTOMER DATA & STORAGE
  ===================================== */

  const STORAGE_KEY = "estateFlowCustomers";

  function normalizeArray(val) {
    if (Array.isArray(val)) return val.filter(Boolean);
    if (val && typeof val === "object") return Object.values(val).filter(Boolean);
    return [];
  }

  function loadCustomersFromStorage() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return normalizeArray(parsed);
    } catch (error) {
      console.error("Failed to parse customers from localStorage:", error);
      return [];
    }
  }

  let currentUserId = null;
  let customers = loadCustomersFromStorage();
  let editingCustomerId = null;
  let viewingCustomerId = null;

  function saveCustomersToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
    if (currentUserId) {
      saveCloudData(currentUserId, STORAGE_KEY, customers).catch((err) =>
        console.warn("Failed to sync customers to RTDB:", err)
      );
    }
  }


  /* =====================================
     3. HELPERS
  ===================================== */

  function escapeCustomerHTML(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function capitalizeCustomerText(value) {
    if (!value) return "";
    return value.charAt(0).toUpperCase() + value.slice(1);
  }


  /* =====================================
     4. STATISTICS
  ===================================== */

  function updateCustomerStatistics() {
    if (totalCustomers) {
      totalCustomers.textContent = customers.length;
    }

    if (totalBuyers) {
      totalBuyers.textContent = customers.filter(c => c.type === "buyer").length;
    }

    if (totalRenters) {
      totalRenters.textContent = customers.filter(c => c.type === "renter").length;
    }

    if (interestedCustomers) {
      interestedCustomers.textContent = customers.filter(c => c.status === "interested").length;
    }
  }


  /* =====================================
     5. PROPERTY DROPDOWN
  ===================================== */

  function readJSONStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function getCustomerProperties() {
    let properties = [];

    const savedProperties = normalizeArray(readJSONStorage("estateFlowProperties", []));
    properties = properties.concat(savedProperties);

    const removedIds = normalizeArray(readJSONStorage("estateFlowRemovedStaticProperties", [])).map(String);

    const samplePropertyOverrides = readJSONStorage("estateFlowSamplePropertyOverrides", {});
    if (Array.isArray(samplePropertyOverrides)) {
      properties = properties.concat(samplePropertyOverrides.filter(Boolean));
    } else if (samplePropertyOverrides && typeof samplePropertyOverrides === "object") {
      properties = properties.concat(Object.values(samplePropertyOverrides).filter(Boolean));
    }

    properties = properties.filter(property => {
      if (!property) return false;
      return !removedIds.includes(String(property.id));
    });

    const uniqueProperties = [];
    const propertyIds = new Set();

    properties.forEach(property => {
      if (!property || property.id === undefined || property.id === null) return;
      const strId = String(property.id);
      if (!propertyIds.has(strId)) {
        propertyIds.add(strId);
        uniqueProperties.push(property);
      }
    });

    return uniqueProperties;
  }

  function populatePropertyDropdown() {
    if (!interestedProperty) return;

    const currentVal = interestedProperty.value;
    interestedProperty.innerHTML = `<option value="">Select Property</option>`;

    const properties = getCustomerProperties();
    properties.forEach(property => {
      const option = document.createElement("option");
      option.value = String(property.id);
      option.textContent = property.title || property.name || "Untitled Property";
      interestedProperty.appendChild(option);
    });

    if (currentVal) {
      interestedProperty.value = currentVal;
    }
  }


  /* =====================================
     6. DISPLAY CUSTOMERS
  ===================================== */

  function displayCustomers() {
    if (!customerTableBody) return;

    customerTableBody.innerHTML = "";

    const searchValue = (customerSearch?.value || "").toLowerCase().trim();
    const typeValue = customerTypeFilter?.value || "";
    const statusValue = customerStatusFilter?.value || "";

    const filteredCustomers = customers.filter(customer => {
      const matchesSearch =
        (customer.name || "").toLowerCase().includes(searchValue) ||
        (customer.phone || "").toLowerCase().includes(searchValue) ||
        (customer.email || "").toLowerCase().includes(searchValue) ||
        (customer.property || "").toLowerCase().includes(searchValue);

      const matchesType = typeValue === "" || customer.type === typeValue;
      const matchesStatus = statusValue === "" || customer.status === statusValue;

      return matchesSearch && matchesType && matchesStatus;
    });

    if (filteredCustomers.length === 0) {
      if (noCustomers) noCustomers.hidden = false;
      return;
    }

    if (noCustomers) noCustomers.hidden = true;

    filteredCustomers.forEach(customer => {
      const row = document.createElement("tr");

      row.innerHTML = `
        <td>${escapeCustomerHTML(customer.name)}</td>
        <td>
          ${escapeCustomerHTML(customer.phone)}
          ${customer.email ? `<br><small>${escapeCustomerHTML(customer.email)}</small>` : ""}
        </td>
        <td>${escapeCustomerHTML(customer.property || "Not selected")}</td>
        <td>${escapeCustomerHTML(capitalizeCustomerText(customer.type))}</td>
        <td>${escapeCustomerHTML(capitalizeCustomerText(customer.status))}</td>
        <td>
          <button
            type="button"
            class="view-customer-btn"
            data-customer-id="${escapeCustomerHTML(customer.id)}">
            View
          </button>
        </td>
      `;

      customerTableBody.appendChild(row);
    });
  }


  /* =====================================
     7. ADD / EDIT MODAL OPEN & CLOSE
  ===================================== */

  function openAddCustomerModal() {
    if (!customerModal || !customerForm) return;

    editingCustomerId = null;
    customerForm.reset();

    if (customerModalTitle) {
      customerModalTitle.textContent = "Add New Customer";
    }

    if (saveCustomerBtn) {
      saveCustomerBtn.textContent = "Save Customer";
    }

    populatePropertyDropdown();
    customerModal.hidden = false;

    if (customerName) {
      customerName.focus();
    }
  }

  function closeCustomerModal() {
    if (!customerModal) return;

    customerModal.hidden = true;
    if (customerForm) {
      customerForm.reset();
    }
    editingCustomerId = null;
  }

  if (addCustomerBtn) {
    addCustomerBtn.addEventListener("click", openAddCustomerModal);
  }

  if (closeCustomerModalBtn) {
    closeCustomerModalBtn.addEventListener("click", closeCustomerModal);
  }

  if (cancelCustomerBtn) {
    cancelCustomerBtn.addEventListener("click", closeCustomerModal);
  }


  /* =====================================
     8. SAVE (ADD OR EDIT) CUSTOMER
  ===================================== */

  if (customerForm) {
    customerForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const nameVal = (customerName?.value || "").trim();
      const phoneVal = (customerPhone?.value || "").trim();
      const emailVal = (customerEmail?.value || "").trim();
      const typeVal = customerType?.value || "";
      const selectedProperty = interestedProperty?.value || "";
      const statusVal = customerStatus?.value || "interested";

      if (!nameVal || !phoneVal || !typeVal) {
        alert("Please fill in all required customer fields.");
        return;
      }

      const properties = getCustomerProperties();
      const matchedProperty = properties.find(
        item => String(item.id) === String(selectedProperty)
      );

      const customerData = {
        name: nameVal,
        phone: phoneVal,
        email: emailVal,
        type: typeVal,
        property: matchedProperty
          ? (matchedProperty.title || matchedProperty.name || "Untitled Property")
          : "",
        propertyId: selectedProperty,
        status: statusVal
      };

      const wasEditing = editingCustomerId !== null;

      if (wasEditing) {
        customers = customers.map(customer => {
          if (String(customer.id) === String(editingCustomerId)) {
            return {
              ...customer,
              ...customerData
            };
          }
          return customer;
        });
      } else {
        const newCustomer = {
          id: Date.now(),
          ...customerData
        };
        customers.push(newCustomer);
      }

      saveCustomersToStorage();
      displayCustomers();
      updateCustomerStatistics();
      closeCustomerModal();

      alert(
        wasEditing
          ? "Customer updated successfully!"
          : "Customer added successfully!"
      );
    });
  }


  /* =====================================
     9. SEARCH & FILTERS
  ===================================== */

  if (customerSearch) {
    customerSearch.addEventListener("input", displayCustomers);
  }

  if (customerTypeFilter) {
    customerTypeFilter.addEventListener("change", displayCustomers);
  }

  if (customerStatusFilter) {
    customerStatusFilter.addEventListener("change", displayCustomers);
  }


  /* =====================================
     10. VIEW, EDIT & REMOVE CUSTOMER
  ===================================== */

  function viewCustomer(customerId) {
    const customer = customers.find(
      item => String(item.id) === String(customerId)
    );

    if (!customer || !viewCustomerModal) return;

    viewingCustomerId = customer.id;

    if (viewCustomerName) viewCustomerName.textContent = customer.name || "-";
    if (viewCustomerPhone) viewCustomerPhone.textContent = customer.phone || "-";
    if (viewCustomerType) viewCustomerType.textContent = capitalizeCustomerText(customer.type);
    if (viewCustomerProperty) viewCustomerProperty.textContent = customer.property || "Not selected";
    if (viewCustomerStatus) viewCustomerStatus.textContent = capitalizeCustomerText(customer.status);

    if (viewCustomerEmail) {
      if (customer.email) {
        viewCustomerEmail.textContent = customer.email;
        viewCustomerEmail.href = `mailto:${customer.email}`;
      } else {
        viewCustomerEmail.textContent = "No email provided";
        viewCustomerEmail.removeAttribute("href");
      }
    }

    viewCustomerModal.hidden = false;
  }

  function closeViewCustomerModal() {
    if (!viewCustomerModal) return;
    viewCustomerModal.hidden = true;
    viewingCustomerId = null;
  }

  if (customerTableBody) {
    customerTableBody.addEventListener("click", function (event) {
      const button = event.target.closest(".view-customer-btn");
      if (!button) return;

      const customerId = button.dataset.customerId;
      viewCustomer(customerId);
    });
  }

  if (closeViewCustomerModalBtn) {
    closeViewCustomerModalBtn.addEventListener("click", closeViewCustomerModal);
  }

  if (editViewCustomerBtn) {
    editViewCustomerBtn.addEventListener("click", function () {
      const customer = customers.find(
        item => String(item.id) === String(viewingCustomerId)
      );

      if (!customer || !customerModal) return;

      const targetId = customer.id;
      closeViewCustomerModal();

      editingCustomerId = targetId;
      populatePropertyDropdown();

      if (customerName) customerName.value = customer.name || "";
      if (customerPhone) customerPhone.value = customer.phone || "";
      if (customerEmail) customerEmail.value = customer.email || "";
      if (customerType) customerType.value = customer.type || "";
      if (customerStatus) customerStatus.value = customer.status || "interested";
      if (interestedProperty) interestedProperty.value = String(customer.propertyId || "");

      if (customerModalTitle) {
        customerModalTitle.textContent = "Edit Customer";
      }

      if (saveCustomerBtn) {
        saveCustomerBtn.textContent = "Update Customer";
      }

      customerModal.hidden = false;

      if (customerName) {
        customerName.focus();
      }
    });
  }

  if (removeViewCustomerBtn) {
    removeViewCustomerBtn.addEventListener("click", function () {
      const customer = customers.find(
        item => String(item.id) === String(viewingCustomerId)
      );

      if (!customer) return;

      const confirmRemove = confirm(
        `Are you sure you want to remove ${customer.name}?`
      );

      if (!confirmRemove) return;

      customers = customers.filter(
        item => String(item.id) !== String(customer.id)
      );

      saveCustomersToStorage();
      displayCustomers();
      updateCustomerStatistics();
      closeViewCustomerModal();

      alert("Customer removed successfully!");
    });
  }


  /* =====================================
     11. BACKDROP & ESCAPE CLOSING
  ===================================== */

  if (customerModal) {
    customerModal.addEventListener("click", function (event) {
      if (event.target === customerModal) {
        closeCustomerModal();
      }
    });
  }

  if (viewCustomerModal) {
    viewCustomerModal.addEventListener("click", function (event) {
      if (event.target === viewCustomerModal) {
        closeViewCustomerModal();
      }
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (customerModal && !customerModal.hidden) {
        closeCustomerModal();
      }
      if (viewCustomerModal && !viewCustomerModal.hidden) {
        closeViewCustomerModal();
      }
    }
  });


  /* =====================================
     12. INITIALIZE PAGE
  ===================================== */

  populatePropertyDropdown();
  displayCustomers();
  updateCustomerStatistics();

  waitForUser().then(async (user) => {
    if (!user) return;
    currentUserId = user.uid;

    const [cloudCustomers, cloudProps, cloudRemoved, cloudOverrides] = await Promise.all([
      loadCloudData(currentUserId, STORAGE_KEY, null),
      loadCloudData(currentUserId, "estateFlowProperties", null),
      loadCloudData(currentUserId, "estateFlowRemovedStaticProperties", null),
      loadCloudData(currentUserId, "estateFlowSamplePropertyOverrides", null)
    ]);

    if (cloudCustomers !== null) {
      customers = normalizeArray(cloudCustomers);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
    } else if (customers.length > 0) {
      saveCloudData(currentUserId, STORAGE_KEY, customers).catch(() => { });
    }

    if (cloudProps !== null) {
      localStorage.setItem("estateFlowProperties", JSON.stringify(normalizeArray(cloudProps)));
    }
    if (cloudRemoved !== null) {
      localStorage.setItem("estateFlowRemovedStaticProperties", JSON.stringify(normalizeArray(cloudRemoved).map(String)));
    }
    if (cloudOverrides && typeof cloudOverrides === "object") {
      localStorage.setItem("estateFlowSamplePropertyOverrides", JSON.stringify(cloudOverrides));
    }

    populatePropertyDropdown();
    displayCustomers();
    updateCustomerStatistics();

    subscribeCloudData(currentUserId, STORAGE_KEY, (val) => {
      customers = normalizeArray(val);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
      displayCustomers();
      updateCustomerStatistics();
    });

    subscribeCloudData(currentUserId, "estateFlowProperties", (val) => {
      localStorage.setItem("estateFlowProperties", JSON.stringify(normalizeArray(val)));
      populatePropertyDropdown();
    });
  });

});