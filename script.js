/* ==========================================================================
   SWISSDARL FREIGHT & LOGISTICS — SITE SCRIPT
   Requires the HTML fixes described alongside this file:
   - quote section using <form id="shippingform" class="quote-form"> with
     name="..." on every field (no nested forms, no inline <script> in body)
   - tracking section using id="trackingForm" / id="trackingInput" /
     id="trackingError", and .status-item elements with data-step="1".."5"
   - calculator using id="calculatorForm" and id="calculatorResult"
   ========================================================================== */

// ===== CONFIG =====
const WHATSAPP_NUMBER = "2348034882668";

// Simple, transparent per-kg + base-fee estimate. Not a live rate feed —
// swap these numbers for your real pricing before this goes live.
const CALCULATOR_RATES = {
  air:  { base: 45000, perKg: 3200, label: "Air Freight" },
  sea:  { base: 25000, perKg: 900,  label: "Sea Freight" },
  land: { base: 15000, perKg: 500,  label: "Land Transportation" }
};

// Demo tracking record. Replace with a real API call when you have one —
// see trackShipment() below for exactly where that swap happens.
const DEMO_SHIPMENTS = {
  "SD123564": { completedStep: 3, currentStep: 4 } // steps 1-3 done, step 4 in progress
};

document.addEventListener("DOMContentLoaded", function () {

  /* ========================================================================
     HAMBURGER MENU
     ======================================================================== */
  const hamburger = document.getElementById("hamburger");
  const mobileNav = document.querySelector(".mobile-nav");

  if (hamburger && mobileNav) {
    hamburger.addEventListener("click", function () {
      const isOpen = mobileNav.classList.toggle("active");
      hamburger.classList.toggle("active");
      hamburger.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    mobileNav.querySelectorAll(".nav-links > li > a").forEach(function (link) {
      link.addEventListener("click", function (e) {
        // Links with a dropdown are toggles, not navigation — don't close the menu
        const parentLi = link.closest("li.dropdown");
        if (parentLi) {
          e.preventDefault();
          parentLi.classList.toggle("open");
          return;
        }
        mobileNav.classList.remove("active");
        hamburger.classList.remove("active");
        hamburger.setAttribute("aria-expanded", "false");
      });
    });
  } else {
    console.warn("Hamburger menu: expected #hamburger and .mobile-nav in the HTML.");
  }

  /* ========================================================================
     STICKY HEADER SHADOW ON SCROLL
     ======================================================================== */
  const header = document.getElementById("header");
  if (header) {
    window.addEventListener("scroll", function () {
      header.classList.toggle("scrolled", window.scrollY > 10);
    }, { passive: true });
  }

  /* ========================================================================
     SHIPPING CALCULATOR
     ======================================================================== */
  const calculatorForm = document.getElementById("calculatorForm");
  const calculatorResult = document.getElementById("calculatorResult");

  if (calculatorForm && calculatorResult) {
    calculatorForm.addEventListener("submit", function (e) {
      e.preventDefault();

      if (!calculatorForm.checkValidity()) {
        calculatorForm.reportValidity();
        return;
      }

      const data = Object.fromEntries(new FormData(calculatorForm).entries());
      const method = data.method;
      const weight = parseFloat(data.weight);
      const rate = CALCULATOR_RATES[method];

      if (!rate || isNaN(weight) || weight <= 0) {
        showCalculatorResult(
          "Couldn't calculate that",
          "Check your shipping method and weight and try again.",
          "",
          true
        );
        return;
      }

      const estimate = rate.base + rate.perKg * weight;
      const formatted = "₦" + Math.round(estimate).toLocaleString("en-NG");

      showCalculatorResult(
        `Estimated ${rate.label} Cost`,
        formatted,
        `Based on ${weight}kg from ${data.origin || "your origin"} to ${data.destination || "your destination"}. Final rate confirmed after we review your shipment details.`,
        false
      );
    });
  } else {
    console.warn('Calculator: expected #calculatorForm and #calculatorResult in the HTML.');
  }

  function showCalculatorResult(label, amount, note, isError) {
    calculatorResult.classList.toggle("error", isError);
    calculatorResult.innerHTML = `
      <div class="result-label">${label}</div>
      <div class="result-amount">${amount}</div>
      ${note ? `<div class="result-note">${note}</div>` : ""}
    `;
    calculatorResult.classList.add("show");
    calculatorResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ========================================================================
     SHIPMENT TRACKING (demo data — see DEMO_SHIPMENTS above)
     ======================================================================== */
  const trackingForm = document.getElementById("trackingForm");
  const trackingInput = document.getElementById("trackingInput");
  const trackingError = document.getElementById("trackingError");
  const statusItems = document.querySelectorAll(".status-item");
  const trackingId = document.getElementById("trackingId");

  if (trackingForm && trackingInput) {
    trackingForm.addEventListener("submit", function (e) {
      e.preventDefault();
      trackShipment(trackingInput.value.trim().toUpperCase());
    });
  } else {
    console.warn('Tracking: expected #trackingForm and #trackingInput in the HTML.');
  }

  function trackShipment(number) {
    if (trackingError) trackingError.textContent = "";

    // TODO: swap this block for a real fetch() to your tracking API/backend.
    const shipment = DEMO_SHIPMENTS[number];

    if (!shipment) {
      if (trackingError) {
        trackingError.textContent = "Tracking number not found. Double-check it, or message us on WhatsApp for help.";
      }
      statusItems.forEach(function (item) {
        item.classList.remove("completed", "current");
      });
      return;
    }

    if (trackingId) trackingId.textContent = `Shipment ID: ${number}`;

    statusItems.forEach(function (item) {
      const step = parseInt(item.dataset.step, 10);
      item.classList.remove("completed", "current");
      if (step <= shipment.completedStep) {
        item.classList.add("completed");
      } else if (step === shipment.currentStep) {
        item.classList.add("current");
      }
    });
  }

  // Show the demo shipment's progress on load so the section isn't empty
  if (statusItems.length && trackingId) {
    trackShipment("SD123564");
  }

  /* ========================================================================
     QUOTE FORM -> WHATSAPP REDIRECT
     ======================================================================== */
  const shippingForm = document.getElementById("shippingform");

  if (shippingForm) {
    shippingForm.addEventListener("submit", function (e) {
      e.preventDefault();

      if (!shippingForm.checkValidity()) {
        shippingForm.reportValidity();
        return;
      }

      const data = Object.fromEntries(new FormData(shippingForm).entries());

      const lines = [
        "Hello Swissdarl Freight & Logistics, I'd like a shipping quote:",
        "",
        `Name: ${data.name || "-"}`,
        `Email: ${data.email || "-"}`,
        `Phone: ${data.tel || "-"}`,
        `Pickup Address: ${data.pickup || "-"}`,
        `Destination Country: ${data.destination || "-"}`,
        `Shipment Type: ${data.shipment || "-"}`,
        `Weight: ${data.weight || "-"}`,
        `Dimensions: ${data.dimensions || "-"}`,
        `Preferred Date: ${data.date || "-"}`,
        `Preferred Time: ${data.time || "-"}`,
        `Message: ${data.message || "-"}`
      ];

      const message = encodeURIComponent(lines.join("\n"));
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
    });
  } else {
    console.warn('Quote form: no element with id="shippingform" found — WhatsApp redirect will not run.');
  }

  /* ========================================================================
     NEWSLETTER (placeholder — wire to your backend before launch)
     ======================================================================== */
  const newsletterForm = document.querySelector(".newsletter-box form");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const emailInput = newsletterForm.querySelector('input[type="email"]');
      let status = newsletterForm.querySelector(".newsletter-status");
      if (!status) {
        status = document.createElement("p");
        status.className = "newsletter-status";
        newsletterForm.appendChild(status);
      }
      status.textContent = "Thanks — you're on the list.";
      if (emailInput) emailInput.value = "";
    });
  }

  /* ========================================================================
     FAQ ACCORDION
     ======================================================================== */
  const faqDetails = document.querySelectorAll(".faq-container details");
  faqDetails.forEach(function (el) {
    el.addEventListener("toggle", function () {
      if (el.open) {
        faqDetails.forEach(function (other) {
          if (other !== el) other.open = false;
        });
      }
    });
  });

  /* ========================================================================
     SCROLL REVEAL — add class="reveal" to any element you want to animate in
     ======================================================================== */
  const revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

});
