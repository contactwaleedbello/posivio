for (const button of document.querySelectorAll("[data-copy]")) {
  const label = button.textContent, code = button.parentElement.querySelector("code");
  let timer, message;
  const clear = () => { clearTimeout(timer); message?.remove(); message = null; };
  const reset = () => { clear(); button.removeAttribute("style"); button.textContent = label; };

  button.addEventListener("click", async () => {
    clear();
    say("alert", "");
    try {
      // The label changes only when the browser has confirmed the copy.
      await navigator.clipboard.writeText(code.textContent);
      // The longer label takes the space of the padding, so the button keeps its size.
      Object.assign(button.style, { width: `${button.offsetWidth}px`, paddingInline: 0 });
      button.innerHTML = '<span aria-hidden="true">✓&nbsp;</span>';
      button.append(fill("K-02"));
      say("status", fill("K-02"));
      timer = setTimeout(reset, 2000);
    } catch {
      button.removeAttribute("style");
      button.textContent = fill("K-41");
      getSelection().selectAllChildren(code);
      message = Object.assign(document.createElement("p"), { className: "message", textContent: fill("K-03") });
      (button.closest(".copy-row") ?? button).after(message);
      say("alert", fill("K-03"));
    }
  });
  // Copying the selected text by hand also ends the failure.
  document.addEventListener("copy", () => { if (message) { reset(); say("alert", ""); } });
}
