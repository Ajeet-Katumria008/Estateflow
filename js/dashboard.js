
/* =========================================================
   ESTATEFLOW DASHBOARD JAVASCRIPT
   ========================================================= */

import { auth } from "./firebase.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";


/* =========================
   DOM ELEMENTS
========================= */

const logoutButton = document.getElementById("logoutButton");

const profileName = document.getElementById("profileName");

const welcomeMessage = document.getElementById("welcomeMessage");

const totalProperties = document.getElementById("totalProperties");

const availableProperties = document.getElementById("availableProperties");

const soldProperties = document.getElementById("soldProperties");

const rentedProperties = document.getElementById("rentedProperties");

const propertySearch = document.getElementById("propertySearch");

const propertyTypeFilter = document.getElementById("propertyTypeFilter");

const propertyStatusFilter = document.getElementById("propertyStatusFilter");

const propertyList = document.querySelector(".property-list");

const addPropertyButton = document.getElementById("addPropertyButton");

const propertyModal = document.getElementById("propertyModal");

const closeModalButton = document.querySelector(".close-modal");

const modalHeading = document.getElementById("modalHeading");

const modalTitle = document.getElementById("modalTitle");

const modalLocation = document.getElementById("modalLocation");

const modalPrice = document.getElementById("modalPrice");

const modalStatus = document.getElementById("modalStatus");

const modalGallery = document.getElementById("modalGallery");

const modalVideoSection = document.getElementById("modalVideoSection");

const modalVideos = document.getElementById("modalVideos");

const themeToggle = document.getElementById("themeToggle");


/* =========================
   AUTHENTICATION
========================= */

onAuthStateChanged(auth, (user) => {

  if (user) {

    const name =
      user.displayName ||
      user.email?.split("@")[0] ||
      "Owner";

    if (profileName) {
      profileName.textContent = name;
    }

    if (welcomeMessage) {
      welcomeMessage.textContent =
        `Welcome back, ${name}! Here's your property overview.`;
    }

  } else {

    if (profileName) {
      profileName.textContent = "Owner";
    }

    if (welcomeMessage) {
      welcomeMessage.textContent =
        "Welcome back! Here's your property overview.";
    }

  }

});


/* =========================
   LOGOUT
========================= */

if (logoutButton) {

  logoutButton.addEventListener("click", async () => {

    try {

      await signOut(auth);

      window.location.href = "login.html";

    } catch (error) {

      console.error("Logout error:", error);

      alert("Unable to logout. Please try again.");

    }

  });

}


/* =========================
   PROPERTY CARD HELPERS
========================= */

function getPropertyCards() {

  return document.querySelectorAll(".property-card");

}


function getPropertyStatus(card) {

  return (
    card.dataset.status ||
    card.querySelector(".property-status")?.textContent.trim().toLowerCase() ||
    ""
  ).toLowerCase();

}


function getPropertyType(card) {

  return (
    card.dataset.type ||
    card.querySelector(".property-type")?.textContent.trim().toLowerCase() ||
    ""
  ).toLowerCase();

}


/* =========================
   PROPERTY STATISTICS
========================= */

function updateStatistics() {

  const cards = getPropertyCards();

  let total = 0;

  let available = 0;

  let sold = 0;

  let rented = 0;


  cards.forEach((card) => {

    total++;

    const status = getPropertyStatus(card);

    if (status === "available") {
      available++;
    }

    else if (status === "sold") {
      sold++;
    }

    else if (status === "rented") {
      rented++;
    }

  });


  if (totalProperties) {
    totalProperties.textContent = total;
  }

  if (availableProperties) {
    availableProperties.textContent = available;
  }

  if (soldProperties) {
    soldProperties.textContent = sold;
  }

  if (rentedProperties) {
    rentedProperties.textContent = rented;
  }

}


/* =========================
   SEARCH & FILTER
========================= */

function filterProperties() {

  const searchText =
    propertySearch?.value.trim().toLowerCase() || "";

  const selectedType =
    propertyTypeFilter?.value.toLowerCase() || "";

  const selectedStatus =
    propertyStatusFilter?.value.toLowerCase() || "";


  const cards = getPropertyCards();

  let visibleCount = 0;


  cards.forEach((card) => {

    const title =
      card.querySelector(".property-details h3")
        ?.textContent.toLowerCase() || "";

    const location =
      card.querySelector(".property-location")
        ?.textContent.toLowerCase() || "";

    const price =
      card.querySelector(".property-price")
        ?.textContent.toLowerCase() || "";

    const type = getPropertyType(card);

    const status = getPropertyStatus(card);


    const matchesSearch =
      title.includes(searchText) ||
      location.includes(searchText) ||
      price.includes(searchText) ||
      type.includes(searchText) ||
      status.includes(searchText);


    const matchesType =
      !selectedType || type === selectedType;


    const matchesStatus =
      !selectedStatus || status === selectedStatus;


    const shouldShow =
      matchesSearch &&
      matchesType &&
      matchesStatus;


    card.style.display = shouldShow ? "" : "none";


    if (shouldShow) {
      visibleCount++;
    }

  });


  updateEmptyMessage(visibleCount);

}


/* =========================
   EMPTY SEARCH MESSAGE
========================= */

function updateEmptyMessage(visibleCount) {

  let emptyMessage =
    document.querySelector(".no-properties-message");


  if (visibleCount === 0) {

    if (!emptyMessage) {

      emptyMessage = document.createElement("div");

      emptyMessage.className = "no-properties-message";

      emptyMessage.innerHTML = `
                <i class="fa-solid fa-house-circle-xmark"></i>
                <h3>No properties found</h3>
                <p>Try changing your search or filters.</p>
            `;

      propertyList.appendChild(emptyMessage);

    }

  } else {

    if (emptyMessage) {
      emptyMessage.remove();
    }

  }

}


/* =========================
   PROPERTY DETAILS MODAL
========================= */

function openPropertyModal(card) {

  if (!propertyModal) {
    return;
  }


  const title =
    card.querySelector(".property-details h3")
      ?.textContent.trim() || "Property";


  const location =
    card.querySelector(".property-location")
      ?.textContent.trim() || "Location not available";


  const price =
    card.querySelector(".property-price")
      ?.textContent.trim() || "Price not available";


  const status =
    getPropertyStatus(card);


  const mainImage =
    card.querySelector(".property-main-image");


  const galleryImages =
    card.querySelectorAll(".property-gallery img");


  const propertyVideos =
    card.querySelectorAll(".property-gallery video");


  /* SET DETAILS */

  if (modalHeading) {
    modalHeading.textContent = "Property Details";
  }

  if (modalTitle) {
    modalTitle.textContent = title;
  }

  if (modalLocation) {
    modalLocation.textContent = location;
  }

  if (modalPrice) {
    modalPrice.textContent = price;
  }

  if (modalStatus) {

    modalStatus.textContent =
      status.charAt(0).toUpperCase() + status.slice(1);

    modalStatus.className = "";

    modalStatus.classList.add(status);

  }


  /* CLEAR PREVIOUS GALLERY */

  if (modalGallery) {
    modalGallery.innerHTML = "";
  }


  /* MAIN IMAGE */

  if (mainImage && modalGallery) {

    const image = document.createElement("img");

    image.src = mainImage.src;

    image.alt = mainImage.alt || title;

    modalGallery.appendChild(image);

  }


  /* GALLERY IMAGES */

  galleryImages.forEach((galleryImage) => {

    const image = document.createElement("img");

    image.src = galleryImage.src;

    image.alt = galleryImage.alt || title;

    modalGallery.appendChild(image);

  });


  /* VIDEOS */

  if (modalVideos) {

    modalVideos.innerHTML = "";

  }


  if (propertyVideos.length > 0) {

    propertyVideos.forEach((videoElement) => {

      const video = document.createElement("video");

      video.src = videoElement.src;

      video.controls = true;

      video.playsInline = true;

      modalVideos.appendChild(video);

    });

    if (modalVideoSection) {
      modalVideoSection.style.display = "block";
    }

  } else {

    if (modalVideoSection) {
      modalVideoSection.style.display = "none";
    }

  }


  /* SHOW MODAL */

  propertyModal.classList.add("active");

  document.body.style.overflow = "hidden";

}


/* =========================
   CLOSE MODAL
========================= */

function closePropertyModal() {

  if (!propertyModal) {
    return;
  }

  propertyModal.classList.remove("active");

  document.body.style.overflow = "";

}


/* =========================
   VIEW DETAILS BUTTONS
========================= */

if (propertyList) {

  propertyList.addEventListener("click", (event) => {

    const button =
      event.target.closest(".view-details-btn");


    if (!button) {
      return;
    }


    const card =
      button.closest(".property-card");


    if (card) {
      openPropertyModal(card);
    }

  });

}


/* =========================
   CLOSE MODAL EVENTS
========================= */

if (closeModalButton) {

  closeModalButton.addEventListener(
    "click",
    closePropertyModal
  );

}


if (propertyModal) {

  propertyModal.addEventListener("click", (event) => {

    if (event.target === propertyModal) {
      closePropertyModal();
    }

  });

}


/* ESCAPE KEY */

document.addEventListener("keydown", (event) => {

  if (event.key === "Escape") {
    closePropertyModal();
  }

});


/* =========================
   SEARCH EVENTS
========================= */

if (propertySearch) {

  propertySearch.addEventListener(
    "input",
    filterProperties
  );

}


if (propertyTypeFilter) {

  propertyTypeFilter.addEventListener(
    "change",
    filterProperties
  );

}


if (propertyStatusFilter) {

  propertyStatusFilter.addEventListener(
    "change",
    filterProperties
  );

}


/* =========================
   ADD PROPERTY BUTTON
========================= */

if (addPropertyButton) {

  addPropertyButton.addEventListener("click", () => {

    window.location.href = "add-property.html";

  });

}


/* =========================
   THEME TOGGLE
========================= */

if (themeToggle) {

  themeToggle.addEventListener("click", () => {

    if (window.EstateFlowTheme) {

      window.EstateFlowTheme.toggleTheme();

    } else {

      document.body.classList.toggle("light-theme");

      const isLight =
        document.body.classList.contains("light-theme");

      localStorage.setItem(
        "estateFlowTheme",
        isLight ? "light" : "dark"
      );

    }

  });

}


/* =========================
   INITIALIZATION
========================= */

function initializeDashboard() {

  updateStatistics();

  filterProperties();

}


initializeDashboard();
