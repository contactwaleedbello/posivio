// Only for the clickable copy that build.mjs writes to a folder. It swaps pages in place, because the frame that shows the copy cannot change address.
{
  let to = "home.html"; const pages = fetch("pages.json").then((r) => r.json());
  const part = (k) => new URL(to, "https://sample.invalid/")[k];
  const push = (next) => { to = next; history.pushState({ to }, ""); };
  window.site = { search: () => part("search"), hash: () => part("hash"), push: (next) => push("browse.html" + next) };
  const show = async (next, back) => {
    const page = (await pages).find((p) => p.file === next.split(/[?#]/)[0]);
    if (!page) return;
    if (back) to = next; else push(next);
    document.title = page.title; document.body.innerHTML = page.body; start();
    const target = part("hash") && document.querySelector(part("hash"));
    if (target) { target.scrollIntoView(); target.focus({ preventScroll: true }); } else { scrollTo(0, 0); document.querySelector("main").focus({ preventScroll: true }); }
  };
  history.replaceState({ to }, "");
  addEventListener("popstate", (e) => e.state?.to && show(e.state.to, true));
  addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]"), href = a?.getAttribute("href");
    if (e.defaultPrevented || !href || /^(https?:|#)/.test(href)) return;
    e.preventDefault(); show(href);
  });
  // A frame may refuse to submit forms at all, so ask the page directly.
  const send = (e, form) => { e.preventDefault(); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); };
  addEventListener("click", (e) => { const b = e.target.closest?.("form button"); if (b) send(e, b.form); });
  addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches?.("form input")) send(e, e.target.form); });
  addEventListener("submit", (e) => { if (!e.defaultPrevented) { e.preventDefault(); show(`browse.html?${new URLSearchParams(new FormData(e.target))}`); } });
  const hot = window.claude?.hot; // a new version of the copy reopens the page the reader was on
  hot?.snapshot?.(() => ({ to })); hot?.ready?.((d) => d?.to && d.to !== to && show(d.to, true));
}
