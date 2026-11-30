/* =========================================================
   ESTATEFLOW - MOBILE THREE-DOT MENU TOGGLE (UNIVERSAL)
========================================================= */

(function () {
  document.addEventListener("DOMContentLoaded", function () {
    const sidebar = document.querySelector(".sidebar");
    if (!sidebar) return;

    let dotsBtn = document.getElementById("mobileDotsMenuBtn");
    if (!dotsBtn) {
      dotsBtn = document.createElement("button");
      dotsBtn.type = "button";
      dotsBtn.id = "mobileDotsMenuBtn";
      dotsBtn.className = "mobile-dots-btn";
      dotsBtn.setAttribute("aria-label", "Toggle navigation menu");
      dotsBtn.setAttribute("aria-expanded", "false");
      dotsBtn.innerHTML = '<i class="fa-solid fa-ellipsis-vertical"></i>&#8942;';

      const header =
        document.querySelector(".dashboard-header") ||
        document.querySelector(".page-header");

      if (header) {
        header.appendChild(dotsBtn);
      } else {
        dotsBtn.classList.add("mobile-dots-floating");
        document.body.appendChild(dotsBtn);
      }
    }

    let backdrop = document.querySelector(".mobile-drawer-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.className = "mobile-drawer-backdrop";
      document.body.appendChild(backdrop);
    }

    function openDrawer() {
      sidebar.classList.add("mobile-drawer-open");
      backdrop.classList.add("is-open");
      dotsBtn.setAttribute("aria-expanded", "true");
    }

    function closeDrawer() {
      sidebar.classList.remove("mobile-drawer-open");
      backdrop.classList.remove("is-open");
      dotsBtn.setAttribute("aria-expanded", "false");
    }

    function toggleDrawer(e) {
      e.stopPropagation();
      const isOpen = sidebar.classList.contains("mobile-drawer-open");
      if (isOpen) {
        closeDrawer();
      } else {
        openDrawer();
      }
    }

    dotsBtn.addEventListener("click", toggleDrawer);
    backdrop.addEventListener("click", closeDrawer);

    sidebar.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        if (window.innerWidth <= 900) {
          closeDrawer();
        }
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sidebar.classList.contains("mobile-drawer-open")) {
        closeDrawer();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) {
        closeDrawer();
      }
    });
  });
})();