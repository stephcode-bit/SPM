// Emails every form submission on the page via FormSubmit (formsubmit.co).
(function () {
  var ENDPOINT = "https://formsubmit.co/ajax/serviceprojectmanagers@gmail.com";

  function labelFor(el) {
    var label = el.labels && el.labels[0];
    var text = "";
    if (label) {
      var copy = label.cloneNode(true);
      copy.querySelectorAll("input,select,textarea,small,[class*=error]").forEach(function (n) { n.remove(); });
      text = copy.textContent.replace(/\*/g, "").trim();
    }
    return text || el.name || el.id || "Field";
  }

  // Capture phase: read the values before the site's own code can reset the form.
  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form.checkValidity()) return;

    var isApplication = form.elements.length > 8;
    var data = {
      _subject: isApplication ? "New SPMP application" : "New SPMP contact message",
      _template: "table"
    };

    Array.prototype.forEach.call(form.elements, function (el) {
      if (/^(submit|button|reset|file)$/.test(el.type)) return;
      if ((el.type === "radio" || el.type === "checkbox") && !el.checked) return;
      var value = el.value.trim();
      if (!value) return;
      // "email" lets you hit Reply and reach the sender.
      data[el.type === "email" ? "email" : labelFor(el)] = value;
    });

    if (!data.email) return;

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data),
      keepalive: true
    })
      .then(function (res) { return res.json(); })
      .then(function (result) {
        if (String(result.success) !== "true") console.error("Email not sent:", result.message);
      })
      .catch(function (err) { console.error("Email not sent:", err); });
  }, true);
})();
