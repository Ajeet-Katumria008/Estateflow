/* =====================================
   ESTATEFLOW - PROPERTIES PAGE
   View, Edit (with Media), Remove & Expanded Lightbox
===================================== */

import { waitForUser, loadCloudData, saveCloudData, subscribeCloudData } from "./rtdb-store.js";

document.addEventListener("DOMContentLoaded", function () {
  const propertyList = document.querySelector(".property-list");
  const searchInput = document.getElementById("propertySearch");
  const typeFilter = document.getElementById("propertyTypeFilter");
  const statusFilter = document.getElementById("propertyStatusFilter");

  const totalPropertiesEl = document.getElementById("totalProperties");
  const availablePropertiesEl = document.getElementById("availableProperties");
  const soldPropertiesEl = document.getElementById("soldProperties");
  const rentedPropertiesEl = document.getElementById("rentedProperties");

  const propertyModal = document.getElementById("propertyModal");
  const closeModalBtn = document.getElementById("closePropertyModalBtn") || (propertyModal ? propertyModal.querySelector(".close-modal") : null);
  const modalTitle = document.getElementById("modalTitle");
  const modalLocation = document.getElementById("modalLocation");
  const modalPrice = document.getElementById("modalPrice");
  const modalType = document.getElementById("modalType");
  const modalPurpose = document.getElementById("modalPurpose");
  const modalDescription = document.getElementById("modalDescription");
  const modalStatus = document.getElementById("modalStatus");
  const modalGallery = document.getElementById("modalGallery");
  const modalVideos = document.getElementById("modalVideos");
  const statusSelect = document.getElementById("propertyStatusSelect");

  const editPropertyBtn = document.getElementById("editPropertyBtn");
  const removePropertyBtn = document.getElementById("removePropertyBtn");

  const editPropertyModal = document.getElementById("editPropertyModal");
  const closeEditModalBtn = document.getElementById("closeEditModalBtn");
  const cancelEditPropertyBtn = document.getElementById("cancelEditPropertyBtn");
  const editPropertyForm = document.getElementById("editPropertyForm");

  const editPropertyTitle = document.getElementById("editPropertyTitle");
  const editPropertyType = document.getElementById("editPropertyType");
  const editPropertyPurpose = document.getElementById("editPropertyPurpose");
  const editPropertyPrice = document.getElementById("editPropertyPrice");
  const editPropertyStatus = document.getElementById("editPropertyStatus");
  const editPropertyCity = document.getElementById("editPropertyCity");
  const editPropertyArea = document.getElementById("editPropertyArea");
  const editPropertyAddress = document.getElementById("editPropertyAddress");
  const editPropertyDescription = document.getElementById("editPropertyDescription");

  const editPropertyImages = document.getElementById("editPropertyImages");
  const editPropertyVideos = document.getElementById("editPropertyVideos");
  const editImagePreview = document.getElementById("editImagePreview");
  const editVideoPreview = document.getElementById("editVideoPreview");

  const mediaLightboxModal = document.getElementById("mediaLightboxModal");
  const closeMediaLightboxBtn = document.getElementById("closeMediaLightboxBtn");
  const mediaLightboxStage = document.getElementById("mediaLightboxStage");

  const STORAGE_KEY = "estateFlowProperties";
  const REMOVED_STATIC_KEY = "estateFlowRemovedStaticProperties";
  const OVERRIDES_KEY = "estateFlowSamplePropertyOverrides";
  const MAX_VIDEO_BYTES = 1.5 * 1024 * 1024;
  const FALLBACK_IMG =
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80";

  // Snapshot initial static cards before any DOM removal occurs
  const initialStaticCards = propertyList
    ? Array.from(propertyList.querySelectorAll(".property-card:not([data-dynamic='true'])")).map((el, idx) => ({
      id: el.dataset.id || `static-prop-${idx + 1}`,
      el
    }))
    : [];

  let currentUserId = null;
  let activeTarget = null;
  let draftEditImages = [];
  let draftEditVideos = [];

  function safeParse(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function normalizeArray(val) {
    if (Array.isArray(val)) return val.filter(Boolean);
    if (val && typeof val === "object") return Object.values(val).filter(Boolean);
    return [];
  }

  function getSavedProperties() {
    return normalizeArray(safeParse(STORAGE_KEY, []));
  }

  function saveProperties(list) {
    const cleanList = normalizeArray(list);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanList));
    if (currentUserId) {
      saveCloudData(currentUserId, STORAGE_KEY, cleanList).catch((err) =>
        console.warn("Failed to sync properties to RTDB:", err)
      );
    }
  }

  function getRemovedStaticIds() {
    return normalizeArray(safeParse(REMOVED_STATIC_KEY, [])).map(String);
  }

  function saveRemovedStaticIds(ids) {
    const cleanIds = Array.from(new Set(normalizeArray(ids).map(String)));
    localStorage.setItem(REMOVED_STATIC_KEY, JSON.stringify(cleanIds));
    if (currentUserId) {
      saveCloudData(currentUserId, REMOVED_STATIC_KEY, cleanIds).catch((err) =>
        console.warn("Failed to sync removed static properties to RTDB:", err)
      );
    }
  }

  function getStaticOverrides() {
    const data = safeParse(OVERRIDES_KEY, {});
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  }

  function saveStaticOverrides(data) {
    const cleanObj = data && typeof data === "object" && !Array.isArray(data) ? data : {};
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(cleanObj));
    if (currentUserId) {
      saveCloudData(currentUserId, OVERRIDES_KEY, cleanObj).catch((err) =>
        console.warn("Failed to sync property overrides to RTDB:", err)
      );
    }
  }

  function formatINR(price) {
    const num = Number(String(price ?? "").replace(/[^0-9.]/g, "")) || 0;
    return "₹" + num.toLocaleString("en-IN");
  }

  function parseNumericPrice(text) {
    const cleaned = String(text ?? "").replace(/[^0-9.]/g, "");
    return Number(cleaned) || 0;
  }

  function capitalize(text) {
    return text ? String(text).charAt(0).toUpperCase() + String(text).slice(1) : "";
  }

  function escapeHTML(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function openModal(el) {
    if (!el) return;
    el.hidden = false;
    el.classList.add("active");
    el.style.display = "flex";
  }

  function closeModal(el) {
    if (!el) return;
    el.hidden = true;
    el.classList.remove("active");
    el.style.display = "none";
  }

  closeModal(propertyModal);
  closeModal(editPropertyModal);
  closeModal(mediaLightboxModal);

  function openMediaLightbox(type, src, altText) {
    if (!mediaLightboxModal || !mediaLightboxStage || !src) return;
    mediaLightboxStage.innerHTML = "";

    if (type === "video") {
      const vid = document.createElement("video");
      vid.src = src;
      vid.controls = true;
      vid.autoplay = true;
      mediaLightboxStage.appendChild(vid);
    } else {
      const img = document.createElement("img");
      img.src = src;
      img.alt = altText || "Expanded property photo";
      mediaLightboxStage.appendChild(img);
    }

    openModal(mediaLightboxModal);
  }

  function closeMediaLightbox() {
    if (!mediaLightboxModal) return;
    if (mediaLightboxStage) {
      mediaLightboxStage.querySelectorAll("video").forEach((v) => {
        v.pause();
        v.removeAttribute("src");
        v.load();
      });
      mediaLightboxStage.innerHTML = "";
    }
    closeModal(mediaLightboxModal);
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Unable to read " + file.name));
      reader.readAsDataURL(file);
    });
  }

  function compressImageToDataURL(file, maxWidth = 900, quality = 0.68) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const width = img.naturalWidth || img.width;
          const height = img.naturalHeight || img.height;
          if (!width || !height) {
            resolve(reader.result);
            return;
          }
          const scale = Math.min(1, maxWidth / width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(width * scale));
          canvas.height = Math.max(1, Math.round(height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(reader.result);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          try {
            resolve(canvas.toDataURL("image/jpeg", quality));
          } catch {
            resolve(reader.result);
          }
        };
        img.onerror = () => reject(new Error("Invalid image " + file.name));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error("Unable to read image " + file.name));
      reader.readAsDataURL(file);
    });
  }

  function syncStaticCards() {
    if (!propertyList) return;
    const removedIds = getRemovedStaticIds();
    const overrides = getStaticOverrides();

    initialStaticCards.forEach(({ id: staticId, el: card }) => {
      card.dataset.id = staticId;

      if (removedIds.includes(staticId)) {
        card.remove();
        return;
      }

      if (!card.isConnected) {
        propertyList.appendChild(card);
      }

      const ov = overrides[staticId];
      if (ov) {
        if (ov.title) {
          const h3 = card.querySelector("h3");
          if (h3) h3.textContent = ov.title;
        }
        if (ov.location) {
          const loc = card.querySelector(".property-location");
          if (loc) loc.textContent = `Location: ${ov.location}`;
        }
        if (ov.price !== undefined) {
          const pr = card.querySelector(".property-price");
          const suffix = ov.purpose === "rent" ? " / month" : "";
          if (pr) pr.textContent = `Price: ${formatINR(ov.price) + suffix}`;
        }
        if (ov.type) {
          card.dataset.type = ov.type.toLowerCase();
          const typeP = Array.from(card.querySelectorAll(".property-details p")).find((p) =>
            p.textContent.toLowerCase().startsWith("type:")
          );
          if (typeP) typeP.textContent = `Type: ${capitalize(ov.type)}`;
        }
        if (ov.purpose) {
          card.dataset.purpose = ov.purpose.toLowerCase();
        }
        if (ov.description !== undefined) {
          card.dataset.description = ov.description;
        }
        if (Array.isArray(ov.images) && ov.images.length > 0) {
          const mainImg = card.querySelector(".property-main-image");
          if (mainImg) mainImg.src = ov.images[0];
        }
        if (ov.status) {
          const st = ov.status.toLowerCase();
          card.dataset.status = st;
          const badge = card.querySelector(".property-status");
          if (badge) {
            badge.textContent = capitalize(st);
            badge.className = `property-status ${st}`;
          }
        }
      }
    });
  }

  function renderSavedProperties() {
    if (!propertyList) return;

    propertyList
      .querySelectorAll(".property-card[data-dynamic='true']")
      .forEach((card) => card.remove());

    const saved = getSavedProperties();
    const fragment = document.createDocumentFragment();

    saved.forEach((prop) => {
      const card = document.createElement("article");
      card.className = "property-card";
      card.dataset.dynamic = "true";
      card.dataset.id = String(prop.id);
      card.dataset.type = (prop.type || "residential").toLowerCase();
      card.dataset.purpose = (prop.purpose || "sale").toLowerCase();
      card.dataset.status = (prop.status || "available").toLowerCase();
      card.dataset.description = prop.description || "";

      const mainImage =
        Array.isArray(prop.images) && prop.images.length > 0
          ? prop.images[0]
          : FALLBACK_IMG;

      const locationText =
        [prop.area, prop.city].filter(Boolean).join(", ") ||
        prop.address ||
        "Location not specified";

      const rentSuffix = prop.purpose === "rent" ? " / month" : "";
      const statusVal = card.dataset.status;

      card.innerHTML = `
        <img class="property-main-image" src="${escapeHTML(mainImage)}" alt="${escapeHTML(prop.title)}">
        <div class="property-details">
          <h3>${escapeHTML(prop.title)}</h3>
          <p class="property-location">Location: ${escapeHTML(locationText)}</p>
          <p class="property-price">Price: ${escapeHTML(formatINR(prop.price) + rentSuffix)}</p>
          <p>Type: ${escapeHTML(capitalize(prop.type))}</p>
          <span class="property-status ${escapeHTML(statusVal)}">${escapeHTML(capitalize(statusVal))}</span>
          <button type="button" class="view-details-btn">View Details</button>
        </div>
      `;

      fragment.appendChild(card);
    });

    propertyList.prepend(fragment);
  }

  function renderAllProperties() {
    syncStaticCards();
    renderSavedProperties();
    updateStatsAndFilter();
  }

  function updateStatsAndFilter() {
    if (!propertyList) return;

    const cards = Array.from(propertyList.querySelectorAll(".property-card"));
    const searchVal = (searchInput?.value || "").trim().toLowerCase();
    const typeVal = (typeFilter?.value || "").trim().toLowerCase();
    const statusVal = (statusFilter?.value || "").trim().toLowerCase();

    let total = 0;
    let available = 0;
    let sold = 0;
    let rented = 0;

    cards.forEach((card) => {
      const cType = (card.dataset.type || "").toLowerCase();
      const cStatus = (card.dataset.status || "available").toLowerCase();

      total += 1;
      if (cStatus === "available") available += 1;
      else if (cStatus === "sold") sold += 1;
      else if (cStatus === "rented") rented += 1;

      const textMatch = !searchVal || card.textContent.toLowerCase().includes(searchVal);
      const typeMatch = !typeVal || cType === typeVal;
      const statusMatch = !statusVal || cStatus === statusVal;

      card.style.display = textMatch && typeMatch && statusMatch ? "" : "none";
    });

    if (totalPropertiesEl) totalPropertiesEl.textContent = total;
    if (availablePropertiesEl) availablePropertiesEl.textContent = available;
    if (soldPropertiesEl) soldPropertiesEl.textContent = sold;
    if (rentedPropertiesEl) rentedPropertiesEl.textContent = rented;
  }

  function getPropertyRecord(target) {
    if (!target) return null;
    if (target.kind === "saved") {
      return getSavedProperties().find((p) => String(p.id) === String(target.id)) || null;
    }

    const card = target.cardEl;
    if (!card) return null;
    const ov = getStaticOverrides()[target.id] || {};
    const locRaw = (card.querySelector(".property-location")?.textContent || "").replace(/^Location:\s*/i, "");
    const priceRaw = (card.querySelector(".property-price")?.textContent || "").replace(/^Price:\s*/i, "");
    const cardImg = card.querySelector("img")?.src;

    return {
      id: target.id,
      title: card.querySelector("h3")?.textContent?.trim() || "Property",
      type: (card.dataset.type || "residential").toLowerCase(),
      purpose: (card.dataset.purpose || (priceRaw.includes("/ month") ? "rent" : "sale")).toLowerCase(),
      price: parseNumericPrice(priceRaw),
      city: ov.city || locRaw.split(",").pop()?.trim() || "",
      area: ov.area || locRaw.split(",")[0]?.trim() || "",
      address: ov.address || locRaw,
      description: card.dataset.description || "",
      status: (card.dataset.status || "available").toLowerCase(),
      images: Array.isArray(ov.images) && ov.images.length > 0 ? ov.images : (cardImg ? [cardImg] : []),
      videos: Array.isArray(ov.videos) ? ov.videos : []
    };
  }

  function renderEditMediaPreviews() {
    if (editImagePreview) {
      editImagePreview.innerHTML = "";
      draftEditImages.forEach((src, idx) => {
        const item = document.createElement("div");
        item.className = "edit-media-item";
        item.innerHTML = `
          <img src="${escapeHTML(src)}" alt="Property Image ${idx + 1}">
          <button type="button" class="remove-media-chip" data-img-idx="${idx}">Remove</button>
        `;
        editImagePreview.appendChild(item);
      });
    }

    if (editVideoPreview) {
      editVideoPreview.innerHTML = "";
      draftEditVideos.forEach((src, idx) => {
        const item = document.createElement("div");
        item.className = "edit-media-item";
        item.innerHTML = `
          <video src="${escapeHTML(src)}" controls></video>
          <button type="button" class="remove-media-chip" data-vid-idx="${idx}">Remove</button>
        `;
        editVideoPreview.appendChild(item);
      });
    }
  }

  if (editImagePreview) {
    editImagePreview.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-img-idx]");
      if (!btn) return;
      const idx = Number(btn.dataset.imgIdx);
      draftEditImages.splice(idx, 1);
      renderEditMediaPreviews();
    });
  }

  if (editVideoPreview) {
    editVideoPreview.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-vid-idx]");
      if (!btn) return;
      const idx = Number(btn.dataset.vidIdx);
      draftEditVideos.splice(idx, 1);
      renderEditMediaPreviews();
    });
  }

  if (editPropertyImages) {
    editPropertyImages.addEventListener("change", async function () {
      const files = Array.from(editPropertyImages.files || []);
      if (!files.length) return;
      try {
        const compressed = await Promise.all(files.map((f) => compressImageToDataURL(f)));
        draftEditImages.push(...compressed);
        editPropertyImages.value = "";
        renderEditMediaPreviews();
      } catch (err) {
        console.error(err);
        alert("Could not process one of the selected images.");
      }
    });
  }

  if (editPropertyVideos) {
    editPropertyVideos.addEventListener("change", async function () {
      const files = Array.from(editPropertyVideos.files || []);
      if (!files.length) return;
      const accepted = files.filter((f) => f.size <= MAX_VIDEO_BYTES);
      if (accepted.length < files.length) {
        alert("Some videos larger than 1.5 MB were skipped to keep storage smooth.");
      }
      try {
        const encoded = await Promise.all(accepted.map((f) => readFileAsDataURL(f)));
        draftEditVideos.push(...encoded);
        editPropertyVideos.value = "";
        renderEditMediaPreviews();
      } catch (err) {
        console.error(err);
        alert("Could not process one of the selected videos.");
      }
    });
  }

  if (propertyList) {
    propertyList.addEventListener("click", function (event) {
      const btn = event.target.closest(".view-details-btn");
      if (!btn) return;

      const card = btn.closest(".property-card");
      if (!card || !propertyModal) return;

      const isSaved = card.dataset.dynamic === "true";
      activeTarget = {
        kind: isSaved ? "saved" : "static",
        id: card.dataset.id,
        cardEl: card
      };

      const record = getPropertyRecord(activeTarget);
      if (!record) return;

      const status = (record.status || "available").toLowerCase();
      const locText = [record.area, record.city].filter(Boolean).join(", ") || record.address || "Not specified";
      const suffix = record.purpose === "rent" ? " / month" : "";

      if (modalTitle) modalTitle.textContent = record.title;
      if (modalLocation) modalLocation.textContent = `Location: ${locText}`;
      if (modalPrice) modalPrice.textContent = `Price: ${formatINR(record.price) + suffix}`;
      if (modalType) modalType.textContent = `Type: ${capitalize(record.type)}`;
      if (modalPurpose) modalPurpose.textContent = `Purpose: ${capitalize(record.purpose)}`;
      if (modalDescription) {
        modalDescription.textContent = record.description ? `Description: ${record.description}` : "";
      }
      if (modalStatus) {
        modalStatus.textContent = capitalize(status);
        modalStatus.className = `property-status ${status}`;
      }
      if (statusSelect) {
        statusSelect.value = status;
      }

      if (modalGallery) {
        modalGallery.innerHTML = "";
        (record.images || []).forEach((src) => {
          const img = document.createElement("img");
          img.src = src;
          img.alt = record.title;
          modalGallery.appendChild(img);
        });
      }

      if (modalVideos) {
        modalVideos.innerHTML = "";
        (record.videos || []).forEach((vSrc) => {
          const vid = document.createElement("video");
          vid.src = vSrc;
          vid.controls = true;
          modalVideos.appendChild(vid);
        });
      }

      openModal(propertyModal);
    });
  }

  if (modalGallery) {
    modalGallery.addEventListener("click", function (event) {
      const img = event.target.closest("img");
      if (!img) return;
      openMediaLightbox("image", img.currentSrc || img.src, img.alt);
    });
  }

  if (modalVideos) {
    modalVideos.addEventListener("click", function (event) {
      const vid = event.target.closest("video");
      if (!vid) return;
      openMediaLightbox("video", vid.currentSrc || vid.src, "Property Video");
    });
  }

  if (closeMediaLightboxBtn) {
    closeMediaLightboxBtn.addEventListener("click", closeMediaLightbox);
  }

  if (mediaLightboxModal) {
    mediaLightboxModal.addEventListener("click", function (event) {
      if (event.target === mediaLightboxModal) {
        closeMediaLightbox();
      }
    });
  }

  if (statusSelect) {
    statusSelect.addEventListener("change", function () {
      if (!activeTarget) return;
      const nextStatus = statusSelect.value;

      if (modalStatus) {
        modalStatus.textContent = capitalize(nextStatus);
        modalStatus.className = `property-status ${nextStatus}`;
      }

      if (activeTarget.kind === "saved") {
        const updated = getSavedProperties().map((p) =>
          String(p.id) === String(activeTarget.id) ? { ...p, status: nextStatus } : p
        );
        saveProperties(updated);
      } else {
        const overrides = getStaticOverrides();
        overrides[activeTarget.id] = { ...(overrides[activeTarget.id] || {}), status: nextStatus };
        saveStaticOverrides(overrides);
      }
      renderAllProperties();
    });
  }

  if (editPropertyBtn) {
    editPropertyBtn.addEventListener("click", function () {
      if (!activeTarget) return;
      const record = getPropertyRecord(activeTarget);
      if (!record || !editPropertyModal) return;

      if (editPropertyTitle) editPropertyTitle.value = record.title || "";
      if (editPropertyType) editPropertyType.value = record.type || "residential";
      if (editPropertyPurpose) editPropertyPurpose.value = record.purpose || "sale";
      if (editPropertyPrice) editPropertyPrice.value = record.price || "";
      if (editPropertyStatus) editPropertyStatus.value = record.status || "available";
      if (editPropertyCity) editPropertyCity.value = record.city || "";
      if (editPropertyArea) editPropertyArea.value = record.area || "";
      if (editPropertyAddress) editPropertyAddress.value = record.address || "";
      if (editPropertyDescription) editPropertyDescription.value = record.description || "";

      draftEditImages = Array.isArray(record.images) ? [...record.images] : [];
      draftEditVideos = Array.isArray(record.videos) ? [...record.videos] : [];
      if (editPropertyImages) editPropertyImages.value = "";
      if (editPropertyVideos) editPropertyVideos.value = "";
      renderEditMediaPreviews();

      closeModal(propertyModal);
      openModal(editPropertyModal);
    });
  }

  if (editPropertyForm) {
    editPropertyForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!activeTarget) return;

      const updatedFields = {
        title: (editPropertyTitle?.value || "").trim(),
        type: editPropertyType?.value || "residential",
        purpose: editPropertyPurpose?.value || "sale",
        price: Number(editPropertyPrice?.value || 0),
        status: editPropertyStatus?.value || "available",
        city: (editPropertyCity?.value || "").trim(),
        area: (editPropertyArea?.value || "").trim(),
        address: (editPropertyAddress?.value || "").trim(),
        description: (editPropertyDescription?.value || "").trim(),
        images: draftEditImages.length > 0 ? draftEditImages : [FALLBACK_IMG],
        videos: draftEditVideos
      };

      if (!updatedFields.title || updatedFields.price <= 0) {
        alert("Please enter a valid property title and price.");
        return;
      }

      try {
        if (activeTarget.kind === "saved") {
          const updated = getSavedProperties().map((p) =>
            String(p.id) === String(activeTarget.id) ? { ...p, ...updatedFields } : p
          );
          saveProperties(updated);
        } else {
          const overrides = getStaticOverrides();
          const loc = [updatedFields.area, updatedFields.city].filter(Boolean).join(", ") || updatedFields.address;
          overrides[activeTarget.id] = {
            ...updatedFields,
            location: loc
          };
          saveStaticOverrides(overrides);
        }

        renderAllProperties();
        closeModal(editPropertyModal);
        activeTarget = null;
        alert("Property updated successfully!");
      } catch (storageErr) {
        console.error("Storage error:", storageErr);
        alert("Unable to save media due to browser storage limit. Try removing a video or large image.");
      }
    });
  }

  if (removePropertyBtn) {
    removePropertyBtn.addEventListener("click", function () {
      if (!activeTarget) return;
      const record = getPropertyRecord(activeTarget);
      const label = record?.title ? `"${record.title}"` : "this property";

      if (!confirm(`Are you sure you want to remove ${label}?`)) return;

      if (activeTarget.kind === "saved") {
        const remaining = getSavedProperties().filter(
          (p) => String(p.id) !== String(activeTarget.id)
        );
        saveProperties(remaining);
      } else {
        const removed = getRemovedStaticIds();
        removed.push(activeTarget.id);
        saveRemovedStaticIds(removed);
      }

      renderAllProperties();
      closeModal(propertyModal);
      activeTarget = null;
      alert("Property removed successfully!");
    });
  }

  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", () => closeModal(propertyModal));
  }

  if (closeEditModalBtn) {
    closeEditModalBtn.addEventListener("click", () => closeModal(editPropertyModal));
  }

  if (cancelEditPropertyBtn) {
    cancelEditPropertyBtn.addEventListener("click", () => closeModal(editPropertyModal));
  }

  if (propertyModal) {
    propertyModal.addEventListener("click", (e) => {
      if (e.target === propertyModal) closeModal(propertyModal);
    });
  }

  if (editPropertyModal) {
    editPropertyModal.addEventListener("click", (e) => {
      if (e.target === editPropertyModal) closeModal(editPropertyModal);
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (mediaLightboxModal && !mediaLightboxModal.hidden) {
        closeMediaLightbox();
        return;
      }
      if (editPropertyModal && !editPropertyModal.hidden) {
        closeModal(editPropertyModal);
        return;
      }
      if (propertyModal && !propertyModal.hidden) {
        closeModal(propertyModal);
      }
    }
  });

  if (searchInput) searchInput.addEventListener("input", updateStatsAndFilter);
  if (typeFilter) typeFilter.addEventListener("change", updateStatsAndFilter);
  if (statusFilter) statusFilter.addEventListener("change", updateStatsAndFilter);

  // Immediate render from localStorage
  renderAllProperties();

  // Sync with Firebase Realtime Database for logged-in user
  waitForUser().then(async (user) => {
    if (!user) return;
    currentUserId = user.uid;

    const [cloudProps, cloudRemoved, cloudOverrides] = await Promise.all([
      loadCloudData(currentUserId, STORAGE_KEY, null),
      loadCloudData(currentUserId, REMOVED_STATIC_KEY, null),
      loadCloudData(currentUserId, OVERRIDES_KEY, null)
    ]);

    if (cloudProps !== null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeArray(cloudProps)));
    } else if (getSavedProperties().length > 0) {
      saveCloudData(currentUserId, STORAGE_KEY, getSavedProperties()).catch(() => { });
    }

    if (cloudRemoved !== null) {
      localStorage.setItem(REMOVED_STATIC_KEY, JSON.stringify(normalizeArray(cloudRemoved).map(String)));
    } else if (getRemovedStaticIds().length > 0) {
      saveCloudData(currentUserId, REMOVED_STATIC_KEY, getRemovedStaticIds()).catch(() => { });
    }

    if (cloudOverrides && typeof cloudOverrides === "object") {
      localStorage.setItem(OVERRIDES_KEY, JSON.stringify(cloudOverrides));
    } else if (Object.keys(getStaticOverrides()).length > 0) {
      saveCloudData(currentUserId, OVERRIDES_KEY, getStaticOverrides()).catch(() => { });
    }

    renderAllProperties();

    subscribeCloudData(currentUserId, STORAGE_KEY, (val) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeArray(val)));
      renderAllProperties();
    });

    subscribeCloudData(currentUserId, REMOVED_STATIC_KEY, (val) => {
      localStorage.setItem(REMOVED_STATIC_KEY, JSON.stringify(normalizeArray(val).map(String)));
      renderAllProperties();
    });

    subscribeCloudData(currentUserId, OVERRIDES_KEY, (val) => {
      if (val && typeof val === "object") {
        localStorage.setItem(OVERRIDES_KEY, JSON.stringify(val));
        renderAllProperties();
      }
    });
  });
});