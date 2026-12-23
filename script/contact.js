/* Payment request and email forms. */

/* ---------- Payment request ---------- */

if ($("pay-form")) {
  $("pay-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const amount = readMoney($("pay-amount"));
    if (!showError("pay-amount", "pay-error", amount ? "" : "Enter an amount above zero.")) return;
    const type = document.querySelector("[name=pay-type]:checked").value;
    const reference = $("pay-reference").value.trim();
    openEnquiry("Ask for payment details", `I would like to pay ${naira(amount)}. Payment type: ${type}. ${reference && `Reference: ${reference}. `}Please send me the payment details.`);
  });
}

/* ---------- Contact form, sent through the visitor's email app ---------- */

if ($("contact-form")) {
  countLeft("message", "message-left");
  // Keeps an unfinished message in this tab, so a reload does not lose it.
  const kept = ["email", "phone", "message"];
  try {
    const values = JSON.parse(sessionStorage.getItem("edfin-contact")) || [];
    kept.forEach((id, i) => ($(id).value = values[i] || ""));
  } catch {
    // Nothing usable was kept.
  }
  $("contact-form").addEventListener("input", () => {
    try {
      sessionStorage.setItem("edfin-contact", JSON.stringify(kept.map((id) => $(id).value)));
    } catch {
      // Storage is blocked: the message lasts until the page closes.
    }
  });
  // Suggests the usual spelling when an address is one letter away from a common one.
  const common = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com"];
  const real = ["ymail.com", "mail.com", "email.com"];
  $("email").addEventListener("change", () => {
    const [user, domain = ""] = $("email").value.trim().toLowerCase().split("@");
    const meant = !real.includes(domain) && common.find((known) => lettersApart(domain, known) === 1);
    $("email-hint").replaceChildren();
    if (!meant) return;
    const button = el("button", { type: "button", className: "text-button", textContent: `Use ${user}@${meant}` });
    button.addEventListener("click", () => {
      $("email").value = `${user}@${meant}`;
      $("email").dispatchEvent(new Event("input", { bubbles: true }));
      $("email-hint").replaceChildren();
      $("email").focus();
    });
    $("email-hint").append("Check the spelling. ", button);
  });
  const body = () => [$("message").value.trim(), "", $("name").value.trim(), $("email").value, $("phone").value.trim()].join("\n");
  $("contact-copy").addEventListener("click", () => copyText(body(), "Message copied.", $("message")));
  $("contact-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const phoneDigits = $("phone").value.replace(/\D/g, "").length;
    // Checked last to first, so focus lands on the first field with a problem.
    const ok = [
      showError("message", "message-error", $("message").value.trim() ? "" : "Write a short message."),
      showError("phone", "phone-error", phoneDigits >= 7 && phoneDigits <= 15 ? "" : "Enter a phone number with 7 to 15 digits."),
      showError("email", "email-error", $("email").value && $("email").validity.valid ? "" : "Enter an email address, such as name@example.com."),
    ].every(Boolean);
    if (!ok) return;

    const name = $("name").value.trim();
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Website enquiry" + (name ? " from " + name : ""))}&body=${encodeURIComponent(body())}`;
    $("contact-status").textContent = `If no email app opened, write to ${EMAIL}. Your message is still here to copy.`;
    $("contact-copy").hidden = false;
  });
}
