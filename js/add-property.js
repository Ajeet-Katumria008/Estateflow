/* =====================================
   ESTATEFLOW - ADD PROPERTY
===================================== */

import { waitForUser, loadCloudData, saveCloudData } from "./rtdb-store.js";

document.addEventListener("DOMContentLoaded", function () {

  /* =====================================
     1. DOM ELEMENTS
  ===================================== */

  const propertyForm = document.querySelector("#propertyForm");

  const propertyTitle = document.querySelector("#propertyTitle");
  const propertyType = document.querySelector("#propertyType");
  const propertyPurpose = document.querySelector("#propertyPurpose");
  const propertyPrice = document.querySelector("#propertyPrice");

  const propertyCity = document.querySelector("#propertyCity");
  const propertyArea = document.querySelector("#propertyArea");
  const propertyAddress = document.querySelector("#propertyAddress");
  const propertyDescription = document.querySelector("#propertyDescription");

  const propertyImages = document.querySelector("#propertyImages");
  const propertyVideos = document.querySelector("#propertyVideos");

  const imagePreview = document.querySelector("#imagePreview");
  const videoPreview = document.querySelector("#videoPreview");

  const saveButton = propertyForm
    ? propertyForm.querySelector(".add-property-btn")
    : null;

  const STORAGE_KEY = "estateFlowProperties";
  const MAX_VIDEO_BYTES = 1.5 * 1024 * 1024; // 1.5 MB safe guard for localStorage

  const FALLBACK_PROPERTY_IMAGE =
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80";

  let activeImageObjectURLs = [];
  let activeVideoObjectURLs = [];
  let currentUserId = null;

  waitForUser().then((user) => {
    if (user) {
      currentUserId = user.uid;
    }
  });


  /* =====================================
     2. OBJECT URL CLEANUP & MEDIA PREVIEW
  ===================================== */

  function clearObjectURLs(list) {
    list.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch (error) {
        // Ignore already-revoked URLs
      }
    });
    list.length = 0;
  }

  function displayMedia(input, previewContainer, mediaType) {
    if (!input || !previewContainer) return;

    if (mediaType === "image") {
      clearObjectURLs(activeImageObjectURLs);
    } else {
      clearObjectURLs(activeVideoObjectURLs);
    }

    previewContainer.innerHTML = "";

    const files = Array.from(input.files || []);

    files.forEach(function (file, index) {
      const mediaCard = document.createElement("div");
      mediaCard.classList.add("media-card");

      const mediaURL = URL.createObjectURL(file);
      if (mediaType === "image") {
        activeImageObjectURLs.push(mediaURL);
      } else {
        activeVideoObjectURLs.push(mediaURL);
      }

      let mediaElement;

      if (mediaType === "image") {
        mediaElement = document.createElement("img");
        mediaElement.src = mediaURL;
        mediaElement.alt = file.name;
      } else {
        mediaElement = document.createElement("video");
        mediaElement.src = mediaURL;
        mediaElement.controls = true;
      }

      const fileName = document.createElement("p");
      fileName.textContent = file.name;

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.textContent = "Remove";

      removeButton.addEventListener("click", function () {
        const dataTransfer = new DataTransfer();

        files.forEach(function (currentFile, fileIndex) {
          if (fileIndex !== index) {
            dataTransfer.items.add(currentFile);
          }
        });

        input.files = dataTransfer.files;
        displayMedia(input, previewContainer, mediaType);
      });

      mediaCard.appendChild(mediaElement);
      mediaCard.appendChild(fileName);
      mediaCard.appendChild(removeButton);

      previewContainer.appendChild(mediaCard);
    });
  }

  if (propertyImages) {
    propertyImages.addEventListener("change", function () {
      displayMedia(propertyImages, imagePreview, "image");
    });
  }

  if (propertyVideos) {
    propertyVideos.addEventListener("change", function () {
      displayMedia(propertyVideos, videoPreview, "video");
    });
  }


  /* =====================================
     3. IMAGE COMPRESSION & BASE64 HELPERS
  ===================================== */

  function readFileAsDataURL(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();

      reader.onload = function () {
        resolve(reader.result);
      };

      reader.onerror = function () {
        reject(new Error("Unable to read file: " + file.name));
      };

      reader.readAsDataURL(file);
    });
  }

  function compressImageToDataURL(file, maxWidth = 900, quality = 0.68) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();

      reader.onload = function () {
        const img = new Image();

        img.onload = function () {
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
            const compressed = canvas.toDataURL("image/jpeg", quality);
            resolve(compressed);
          } catch (error) {
            resolve(reader.result);
          }
        };

        img.onerror = function () {
          reject(new Error("Invalid image file: " + file.name));
        };

        img.src = reader.result;
      };

      reader.onerror = function () {
        reject(new Error("Unable to read image: " + file.name));
      };

      reader.readAsDataURL(file);
    });
  }


  /* =====================================
     4. STORAGE & RTDB HELPERS
  ===================================== */

  function normalizeList(val) {
    if (Array.isArray(val)) return val.filter(Boolean);
    if (val && typeof val === "object") return Object.values(val).filter(Boolean);
    return [];
  }

  function getStoredProperties() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return normalizeList(JSON.parse(raw));
    } catch (error) {
      console.error("Unable to read saved properties:", error);
      return [];
    }
  }

  async function persistPropertyList(list) {
    const cleanList = normalizeList(list);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanList));

    const user = currentUserId ? { uid: currentUserId } : await waitForUser();
    if (user?.uid) {
      currentUserId = user.uid;
      await saveCloudData(user.uid, STORAGE_KEY, cleanList);
    }
  }


  /* =====================================
     5. FORM SUBMISSION
  ===================================== */

  if (propertyForm) {
    propertyForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      const titleVal = (propertyTitle?.value || "").trim();
      const typeVal = (propertyType?.value || "").trim();
      const purposeVal = (propertyPurpose?.value || "").trim();
      const priceVal = Number(propertyPrice?.value || 0);
      const cityVal = (propertyCity?.value || "").trim();
      const areaVal = (propertyArea?.value || "").trim();
      const addressVal = (propertyAddress?.value || "").trim();
      const descriptionVal = (propertyDescription?.value || "").trim();

      if (!titleVal || !typeVal || !purposeVal || !priceVal || priceVal <= 0) {
        alert("Please fill in all required property details and a valid price.");
        return;
      }

      if (saveButton) {
        saveButton.disabled = true;
        saveButton.textContent = "Saving Property...";
      }

      try {
        const selectedImages = propertyImages
          ? Array.from(propertyImages.files)
          : [];
        const selectedVideos = propertyVideos
          ? Array.from(propertyVideos.files)
          : [];

        let images = [];
        if (selectedImages.length > 0) {
          images = await Promise.all(
            selectedImages.map((file) => compressImageToDataURL(file))
          );
        } else {
          images = [FALLBACK_PROPERTY_IMAGE];
        }

        const acceptedVideos = selectedVideos.filter(
          (file) => file.size <= MAX_VIDEO_BYTES
        );
        const skippedVideoCount = selectedVideos.length - acceptedVideos.length;

        const videos = await Promise.all(
          acceptedVideos.map((file) => readFileAsDataURL(file))
        );

        const newProperty = {
          id: Date.now(),
          title: titleVal,
          type: typeVal,
          purpose: purposeVal,
          price: priceVal,
          city: cityVal,
          area: areaVal,
          address: addressVal,
          description: descriptionVal,
          images: images,
          videos: videos,
          status: "available",
          createdAt: new Date().toISOString()
        };

        const user = currentUserId ? { uid: currentUserId } : await waitForUser();
        let baseList = getStoredProperties();

        if (user?.uid) {
          currentUserId = user.uid;
          const cloudList = await loadCloudData(user.uid, STORAGE_KEY, null);
          if (cloudList !== null) {
            baseList = normalizeList(cloudList);
          }
        }

        const updatedList = [newProperty, ...baseList.filter((item) => String(item.id) !== String(newProperty.id))];

        try {
          await persistPropertyList(updatedList);
        } catch (storageError) {
          if (videos.length > 0) {
            newProperty.videos = [];
            await persistPropertyList(updatedList);
            alert(
              "Property saved, but video(s) were omitted due to storage size limits."
            );
          } else {
            throw storageError;
          }
        }

        if (skippedVideoCount > 0) {
          alert(
            `${skippedVideoCount} large video file(s) (>1.5 MB) were skipped to keep sync fast.`
          );
        }

        clearObjectURLs(activeImageObjectURLs);
        clearObjectURLs(activeVideoObjectURLs);

        alert("Property added successfully!");
        window.location.href = "properties.html";
      } catch (error) {
        console.error("Error saving property:", error);
        alert(
          "Unable to save property. Try selecting fewer or smaller images/videos."
        );
      } finally {
        if (saveButton) {
          saveButton.disabled = false;
          saveButton.textContent = "Save Property";
        }
      }
    });
  }

});