import { escapeHtml, formatDate } from "../core/render.js";

const DAY = 86400000;
const plural = (n) => `${n === 0 ? "No" : n} contribution${n === 1 ? "" : "s"}`;
const label = (date, options) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(date);

function heatmap({ start, counts, levels, total }) {
  const first = Date.parse(`${start}T00:00:00Z`);
  const dateAt = (i) => new Date(first + i * DAY);
  const offset = dateAt(0).getUTCDay();
  const weeks = Math.ceil((offset + counts.length) / 7);

  const months = [];
  counts.forEach((count, i) => {
    const date = dateAt(i);
    const key = date.getUTCFullYear() * 12 + date.getUTCMonth();
    let month = months.at(-1);
    if (!month || month.key !== key) {
      month = { key, date, count: 0, week: Math.floor((offset + i) / 7) + 1 };
      months.push(month);
    }
    month.count += count;
  });

  // Skip a label when the next month starts too close to leave room for it.
  const monthLabels = months
    .filter((m, i) => (months[i + 1] ? months[i + 1].week - m.week >= 3 : weeks - m.week >= 2))
    .map((m) => `<span style="grid-column:${m.week}">${label(m.date, { month: "short" })}</span>`)
    .join("");
  const cells = counts
    .map((_, i) => `<i data-day="${i}" data-level="${levels[i]}"${i === 0 ? ` style="grid-row-start:${offset + 1}"` : ""}></i>`)
    .join("");

  const html = `
    <div class="heat-scroll" tabindex="0" role="group" aria-label="Contribution calendar">
      <div class="heat" style="--weeks:${weeks}">
        <div class="heat-months" aria-hidden="true">${monthLabels}</div>
        <div class="heat-grid" role="img" aria-label="${total} contributions in the last year">${cells}</div>
      </div>
    </div>
    <div class="heat-foot">
      <details>
        <summary>Monthly totals</summary>
        <table>${months
          .map((m) => `<tr><th scope="row">${label(m.date, { month: "long", year: "numeric" })}</th><td>${m.count}</td></tr>`)
          .join("")}</table>
      </details>
      <div class="heat-key" aria-hidden="true">Less ${[0, 1, 2, 3, 4].map((n) => `<i data-level="${n}"></i>`).join("")} More</div>
    </div>
    <div class="heat-tip" hidden></div>`;

  const bind = (root) => {
    const scroller = root.querySelector(".heat-scroll");
    const tip = root.querySelector(".heat-tip");
    scroller.scrollLeft = scroller.scrollWidth;
    scroller.addEventListener("pointerover", (event) => {
      const day = event.target.dataset.day;
      tip.hidden = day === undefined;
      if (tip.hidden) return;
      tip.textContent = `${plural(counts[day])}, ${label(dateAt(Number(day)), { weekday: "short", day: "numeric", month: "short", year: "numeric" })}`;
      const box = event.target.getBoundingClientRect();
      const half = tip.offsetWidth / 2 + 8;
      tip.style.left = `${Math.min(Math.max(box.left + box.width / 2, half), document.documentElement.clientWidth - half)}px`;
      tip.style.top = `${box.top}px`;
    });
    const hide = () => { tip.hidden = true; };
    scroller.addEventListener("pointerleave", hide);
    window.addEventListener("scroll", hide, { passive: true });
  };
  return { html, bind };
}

export function renderGithub(github, limit) {
  const root = document.getElementById("github-mount");
  if (!root) return;
  const chart = heatmap(github.contributions);
  document.getElementById("github-total").textContent = `${github.contributions.total} contributions in the last year, plus my recently updated public repositories.`;
  root.innerHTML = `
    ${chart.html}
    <div class="repo-list">${github.repos
      .slice(0, limit)
      .map(
        (repo) => `
        <article class="repo">
          <h3><a href="${escapeHtml(repo.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(repo.name)}</a></h3>
          ${repo.description ? `<p class="about">${escapeHtml(repo.description)}</p>` : ""}
          <p class="meta">${[escapeHtml(repo.language), formatDate(repo.pushed)].filter(Boolean).join(", ")}</p>
        </article>`
      )
      .join("")}</div>`;
  chart.bind(root);
}
