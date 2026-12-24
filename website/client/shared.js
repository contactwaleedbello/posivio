const $ = (id) => document.getElementById(id);
const fill = (id, values = {}) => words[id].replace(/\{(\w+)\}/g, (_, name) => values[name]);

// Clears the region first, so the same sentence is read out again when it happens twice.
const say = (region, text) => { $(region).textContent = ""; if (text) setTimeout(() => { $(region).textContent = text; }, 50); };

const pad = (n) => String(n).padStart(2, "0"), now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const daysLeft = (date) => Math.round((Date.parse(date) - Date.parse(today)) / 864e5);
const deadlineNote = (date, closed) => {
  const days = daysLeft(date);
  return days < 0 ? fill("K-151") : closed ? fill("K-175") : days === 0 ? fill("K-150") : days === 1 ? fill("K-149") : fill("K-148", { days });
};
