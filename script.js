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

  var MAIL_TO = "spmprogram@gmail.com";
  var WHATSAPP = "123456789"; // international format, no + or spaces
  function mailtoLink(subject, body) {
    return "mailto:" + MAIL_TO + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }
  function whatsappLink(body) {
    return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(body);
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

      var subject = "Fellowship application — " + (data.fullname || "New applicant") + " (" + ref + ")";
      var body = "New application to the Service Project Manager Program\n\n"
        + "Reference: " + ref + "\n"
        + "Name: " + (data.fullname || "") + "\n"
        + "Email: " + (data.email || "") + "\n"
        + "Phone / WhatsApp: " + (data.phone || "") + "\n"
        + "Profile: " + (data.profile || "") + "\n"
        + "Current role: " + (data.role || "") + "\n"
        + "Preferred track: " + (data.track || "") + "\n"
        + "Heard about us via: " + (data.source || "") + "\n"
        + "Link to work: " + (data.link || "—") + "\n\n"
        + "Idea / service to lead:\n" + (data.idea || "") + "\n\n"
        + "Problem to solve in 5 weeks:\n" + (data.problem || "") + "\n\n"
        + "3 people most affected:\n" + (data.people || "") + "\n\n"
        + "Smallest launchable version ($50 + 2 volunteers):\n" + (data.smallest_version || "") + "\n\n"
        + "Delivered without a title:\n" + (data.delivered_without_title || "") + "\n\n"
        + "Scarier: asking for help vs presenting publicly:\n" + (data.fear || "") + "\n\n"
        + "Accountability readiness: " + (data.accountability_score || "") + "/10\n"
        + (data.accountability_explanation || "") + "\n\n"
        + "ONE metric of success after Demo Day: " + (data.metric || "") + "\n";
      var mail = mailtoLink(subject, body);
      var wa = whatsappLink(body);
      document.getElementById("apply-mail").href = mail;
      document.getElementById("apply-wa").href = wa;

      var success = document.getElementById("apply-success");
      document.getElementById("apply-ref").textContent = ref;
      var name = (data.fullname || "").split(" ")[0];
      var greet = document.getElementById("apply-greet");
      if (greet && name) greet.textContent = name + ", your";
      applyForm.style.display = "none";
      success.classList.add("show");
      window.open(wa, "_blank", "noopener"); // hand off directly to WhatsApp
      window.scrollTo({ top: document.getElementById("apply").offsetTop - 40, behavior: "smooth" });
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

      var subject = "Website enquiry" + (data.subject ? " — " + data.subject : "") + " (" + (data.name || "") + ")";
      var body = "New message from the website\n\n"
        + "Name: " + (data.name || "") + "\n"
        + "Email: " + (data.email || "") + "\n"
        + "Subject: " + (data.subject || "") + "\n\n"
        + "Message:\n" + (data.message || "") + "\n";
      var wa = whatsappLink(body);
      document.getElementById("contact-mail").href = mailtoLink(subject, body);
      document.getElementById("contact-wa").href = wa;

      contactForm.style.display = "none";
      document.getElementById("contact-success").classList.add("show");
      window.open(wa, "_blank", "noopener"); // hand off directly to WhatsApp
    });
  }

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
