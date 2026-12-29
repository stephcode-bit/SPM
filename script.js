/* Service Project Manager Program — interactions */
(function () {
  "use strict";

  /* ---- Sticky header shadow ---- */
  var header = document.querySelector(".header");
  function onScroll() {
    if (window.scrollY > 8) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- Mobile menu ---- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.querySelector(".mobile-menu");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.querySelectorAll("a, .btn").forEach(function (a) {
      a.addEventListener("click", function () { menu.classList.remove("open"); });
    });
  }

  /* ---- Countdown to next cohort ---- */
  // Next cohort start: first Monday at least 21 days out, cached so it stays stable.
  function nextCohortDate() {
    var stored = localStorage.getItem("spmp_cohort_start");
    if (stored) {
      var d = new Date(stored);
      if (d.getTime() > Date.now()) return d;
    }
    var t = new Date();
    t.setHours(9, 0, 0, 0);
    t.setDate(t.getDate() + 24);
    while (t.getDay() !== 1) t.setDate(t.getDate() + 1); // land on a Monday
    localStorage.setItem("spmp_cohort_start", t.toISOString());
    return t;
  }
  var target = nextCohortDate();
  var elDays = document.getElementById("ck-days");
  var elHrs = document.getElementById("ck-hrs");
  var elMin = document.getElementById("ck-min");
  var elSec = document.getElementById("ck-sec");
  var elDate = document.getElementById("cohort-date");
  if (elDate) {
    elDate.textContent = target.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function tick() {
    var diff = target.getTime() - Date.now();
    if (diff < 0) diff = 0;
    var s = Math.floor(diff / 1000);
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    if (elDays) elDays.textContent = pad(d);
    if (elHrs) elHrs.textContent = pad(h);
    if (elMin) elMin.textContent = pad(m);
    if (elSec) elSec.textContent = pad(s);
  }
  if (elDays) { tick(); setInterval(tick, 1000); }

  /* ---- Spots remaining (playful, persists) ---- */
  var spotsEl = document.getElementById("spots-left");
  if (spotsEl) {
    var spots = localStorage.getItem("spmp_spots");
    if (!spots) { spots = 30 - Math.floor(Math.random() * 8); localStorage.setItem("spmp_spots", spots); }
    spotsEl.textContent = spots;
  }

  /* ---- FAQ accordion ---- */
  document.querySelectorAll(".faq").forEach(function (faq) {
    var q = faq.querySelector(".faq-q");
    var a = faq.querySelector(".faq-a");
    q.addEventListener("click", function () {
      var isOpen = faq.classList.contains("open");
      document.querySelectorAll(".faq.open").forEach(function (o) {
        o.classList.remove("open");
        o.querySelector(".faq-a").style.maxHeight = null;
        o.querySelector(".faq-q").setAttribute("aria-expanded", "false");
      });
      if (!isOpen) {
        faq.classList.add("open");
        a.style.maxHeight = a.scrollHeight + "px";
        q.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ---- Form helpers ---- */
  function setError(field, on) {
    field.classList.toggle("invalid", on);
  }
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  function validate(form) {
    var ok = true;
    form.querySelectorAll("[required]").forEach(function (input) {
      var field = input.closest(".field");
      var v = input.value.trim();
      var bad = !v || (input.type === "email" && !isEmail(v));
      setError(field, bad);
      if (bad && ok) input.focus();
      if (bad) ok = false;
    });
    return ok;
  }
  // Clear error as the user types
  document.querySelectorAll(".field input, .field select, .field textarea").forEach(function (input) {
    input.addEventListener("input", function () {
      var field = input.closest(".field");
      if (field.classList.contains("invalid")) {
        var v = input.value.trim();
        setError(field, !v || (input.type === "email" && !isEmail(v)));
      }
    });
  });

  var MAIL_URL = "https://formsubmit.co/ajax/serviceprojectmanagers@gmail.com";
  var SHEET_URL = "https://script.google.com/macros/s/AKfycbxvfLnm12LM67ZrGLd0I8qC1hEebDrZcSl03--6vjdlyk_T14wE8ylW7ZKsUIoO0YUPwA/exec";

  // Emails one submission; calls done() only once the email service accepts it.
  function send(form, subject, fields, done) {
    var button = form.querySelector('[type="submit"]');
    var note = form.querySelector(".note");
    var label = button.innerHTML;
    button.disabled = true;
    button.textContent = "Sending…";

    if (SHEET_URL) {
      fetch(SHEET_URL, {
        method: "POST", mode: "no-cors",
        body: JSON.stringify({ type: form.id, fields: fields })
      }).catch(function (err) { console.error("Sheet not updated:", err); });
    }

    var payload = Object.assign({ _subject: subject, _template: "table" }, fields);
    fetch(MAIL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) { return res.json(); })
      .then(function (result) {
        if (String(result.success) !== "true") throw new Error(result.message);
        done();
      })
      .catch(function (err) {
        console.error("Email not sent:", err);
        note.setAttribute("role", "alert");
        note.textContent = "That didn’t send. Please try again, or email serviceprojectmanagers@gmail.com.";
      })
      .then(function () { button.disabled = false; button.innerHTML = label; });
  }
  function refCode(prefix) {
    return prefix + "-" + Date.now().toString(36).toUpperCase().slice(-5) + Math.floor(Math.random() * 90 + 10);
  }
  function store(key, data) {
    var arr = JSON.parse(localStorage.getItem(key) || "[]");
    arr.push(data);
    localStorage.setItem(key, JSON.stringify(arr));
  }

  /* ---- Application form ---- */
  var applyForm = document.getElementById("apply-form");
  if (applyForm) {
    applyForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(applyForm)) return;
      var data = Object.fromEntries(new FormData(applyForm).entries());
      var ref = refCode("SPMP");
      data.ref = ref; data.submittedAt = new Date().toISOString();
      store("spmp_applications", data);

      var subject = "Fellowship application — " + data.fullname + " (" + ref + ")";
      send(applyForm, subject, {
        "Reference": data.ref,
        "Name": data.fullname,
        "email": data.email,
        "Phone / WhatsApp": data.phone,
        "Profile": data.profile,
        "Current role": data.role,
        "Preferred track": data.track,
        "Heard about us via": data.source,
        "Link to work": data.link || "—",
        "Idea / service to lead": data.idea,
        "Problem to solve": data.problem,
        "3 people most affected": data.people,
        "Smallest launchable version": data.smallest_version,
        "Delivered without a title": data.delivered_without_title,
        "Asking for help vs presenting": data.fear,
        "Accountability readiness (1-10)": data.accountability_score,
        "Score explanation": data.accountability_explanation,
        "Success metric": data.metric
      }, function () {
      var success = document.getElementById("apply-success");
      document.getElementById("apply-ref").textContent = ref;
      var name = (data.fullname || "").split(" ")[0];
      var greet = document.getElementById("apply-greet");
      if (greet && name) greet.textContent = name + ", your";
      applyForm.style.display = "none";
      success.classList.add("show");
      window.scrollTo({ top: document.getElementById("apply").offsetTop - 40, behavior: "smooth" });
      });
    });
  }

  /* ---- Contact form ---- */
  var contactForm = document.getElementById("contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(contactForm)) return;
      var data = Object.fromEntries(new FormData(contactForm).entries());
      data.submittedAt = new Date().toISOString();
      store("spmp_messages", data);

      var subject = "Website enquiry" + (data.subject ? " — " + data.subject : "") + " (" + data.name + ")";
      send(contactForm, subject, {
        "Name": data.name,
        "email": data.email,
        "Subject": data.subject || "—",
        "Message": data.message
      }, function () {
        contactForm.style.display = "none";
        document.getElementById("contact-success").classList.add("show");
      });
    });
  }

  /* ---- Preselect track from pricing CTA ---- */
  document.querySelectorAll("[data-track]").forEach(function (link) {
    link.addEventListener("click", function () {
      document.getElementById("ap-track").value = link.getAttribute("data-track");
    });
  });

  /* ---- Leader bios ---- */
  var bio = document.getElementById("bio");
  document.querySelectorAll(".more-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var card = btn.closest(".mentor");
      document.getElementById("bio-photo").innerHTML = card.querySelector(".ph").innerHTML;
      document.getElementById("bio-name").textContent = card.querySelector("h3").textContent;
      document.getElementById("bio-role").textContent = card.querySelector(".role").textContent;
      document.getElementById("bio-text").innerHTML = card.querySelector("template").innerHTML;
      bio.showModal();
      bio.scrollTop = 0;
    });
  });
  bio.querySelector(".bio-close").addEventListener("click", function () { bio.close(); });
  bio.addEventListener("click", function (e) { if (e.target === bio) bio.close(); });

  /* ---- Reveal on scroll ---- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

  /* ---- Year ---- */
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
