/* Payment request and email forms. */

/* ---------- Payment request ---------- */

if ($("pay-form")) {
  $("pay-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const amount = readMoney($("pay-amount"));
    if (!showError("pay-amount", "pay-error", amount ? "" : "Enter an amount above zero.")) return;
    const type = document.querySelector("[name=pay-type]:checked").value;
    openEnquiry("Ask for payment details", `I would like to pay ${naira(amount)}. Payment type: ${type}. Please send me the payment details.`);
  });
}

/* ---------- Contact form, sent through the visitor's email app ---------- */

if ($("contact-form")) {
  // Very long messages can be cut off when they are passed to an email app.
  const showLeft = () => {
    const left = $("message").maxLength - $("message").value.length;
    $("message-left").textContent = left <= 200 ? `${left} characters left.` : "Up to 1,500 characters.";
  };
  $("message").addEventListener("input", showLeft);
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
    const body = [$("message").value.trim(), "", name, $("email").value, $("phone").value.trim()].join("\n");
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Website enquiry" + (name ? " from " + name : ""))}&body=${encodeURIComponent(body)}`;
    $("contact-status").textContent = `If no email app opened, write to ${EMAIL}. Your message is still here to copy.`;
  });
}
