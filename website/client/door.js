{
  const form = $("door"), field = form.elements.q;
  let hint;
  form.addEventListener("submit", (event) => {
    if (field.value.trim()) return;
    event.preventDefault();
    if (!hint) {
      hint = Object.assign(document.createElement("p"), { className: "message", id: "door-hint", textContent: fill("K-08") });
      form.append(hint);
      field.setAttribute("aria-describedby", hint.id);
    }
    say("status", fill("K-08"));
    field.focus();
  });
  field.addEventListener("input", () => { hint?.remove(); hint = null; field.removeAttribute("aria-describedby"); });
}
