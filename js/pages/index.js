import { abs } from "../core/paths.js";
import { picture, formatDate, linkRow, tagRow, escapeHtml, bindLightbox, linkedinActions } from "../core/render.js";
import { renderGithub } from "../modules/github.js";

const texts = [
  "parsing ECG waveforms in real time…",
  "forecasting SpO2 deterioration…",
  "cleaning a dataset before trusting it…",
  "shipping ML that holds up in production…"
];

function typeHero() {
  const el = document.getElementById("typing");
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    el.textContent = texts[0];
    return;
  }
  let i = 0;
  let c = 0;
  let del = false;
  const tick = () => {
    const word = texts[i];
    el.textContent = word.slice(0, c);
    if (!del && c === word.length) {
      del = true;
      setTimeout(tick, 1600);
      return;
    }
    if (del && c === 0) {
      del = false;
      i = (i + 1) % texts.length;
    }
    c += del ? -1 : 1;
    setTimeout(tick, del ? 32 : 48);
  };
  setTimeout(tick, 400);
}

const byDate = (a, b) => b.date.localeCompare(a.date);

function feedItems(data) {
  return [
    ...data.daily.items.map((item) => ({ ...item, group: "Daily", href: `updates/#${item.id}` })),
    ...data.linkedin.items.map((item) => ({ ...item, group: "LinkedIn", text: item.excerpt, image: "" })),
    ...data.updates.items.map((item) => ({ ...item, group: "Milestones", text: item.summary }))
  ].sort(byDate);
}

function feedRow(item, full = false) {
  const external = /^https:/.test(item.href);
  const title = escapeHtml(item.title);
  const linked = item.href && !(full && item.group === "Daily");
  return `
    <li class="feed-row" id="${escapeHtml(item.id)}">
      <time datetime="${item.date}">${formatDate(item.date)}</time>
      <div class="feed-body">
        <h3>${linked ? `<a href="${escapeHtml(abs(item.href))}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${title}</a>` : title}</h3>
        <p class="feed-text">${escapeHtml(item.text)}</p>
        ${full && item.image ? picture({ src: item.image, alt: item.imageAlt, frame: "photo" }) : ""}
        ${full && item.group === "Daily" ? tagRow(item.tags) : ""}
      </div>
      <span class="feed-kind">${item.group === "Milestones" ? escapeHtml(item.kind) : item.group}</span>
    </li>`;
}

export function pageHome(data) {
  typeHero();
  const updates = document.getElementById("updates-mount");
  if (updates) {
    updates.innerHTML = feedItems(data)
      .filter((item) => item.group !== "LinkedIn")
      .slice(0, 5)
      .map((item) => feedRow(item))
      .join("");
  }

  renderGithub(data.github, 6);

  const linkedin = document.getElementById("linkedin-mount");
  if (linkedin) {
    linkedin.innerHTML = [...data.linkedin.items]
      .sort(byDate)
      .slice(0, 3)
      .map(
        (item) => `
        <article class="card">
          ${picture({ src: item.image, alt: item.imageAlt, width: item.width, height: item.height })}
          <p class="meta">${formatDate(item.date)}</p>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.excerpt)}</p>
          ${tagRow(item.tags)}
          ${linkedinActions(item)}
        </article>`
      )
      .join("");
  }

  const apps = document.getElementById("apps-mount");
  if (apps) {
    apps.innerHTML = data.apps.items
      .slice(0, 4)
      .map(
        (item) => `
        <article class="card">
          ${picture({ src: item.image, alt: item.imageAlt, width: item.width, height: item.height })}
          <p class="meta">${item.status} · ${item.year}</p>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.summary)}</p>
          ${linkRow(item.links)}
        </article>`
      )
      .join("");
  }

  const suggested = document.getElementById("suggested-mount");
  if (suggested) {
    suggested.innerHTML = data.suggested.items
      .slice(0, 6)
      .map(
        (item) => `
        <article class="card">
          <p class="meta">${escapeHtml(item.category)}</p>
          <h3><a href="${item.href}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.name)}</a></h3>
          <p>${escapeHtml(item.why)}</p>
        </article>`
      )
      .join("");
  }

  const learning = document.getElementById("learning-mount");
  if (learning) {
    learning.innerHTML = data.learning.items
      .slice(0, 3)
      .map(
        (item) => `
        <article class="card">
          <header>
            <p class="meta">${escapeHtml(item.track)} · ${formatDate(item.date)}</p>
            <span class="status ${item.status}">${item.status}</span>
          </header>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.summary)}</p>
        </article>`
      )
      .join("");
  }
}

export function pageUpdates(data) {
  const root = document.getElementById("feed");
  const filters = document.getElementById("filters");
  if (!root) return;
  const items = feedItems(data);
  const groups = ["All", ...["Daily", "LinkedIn", "Milestones"].filter((group) => items.some((item) => item.group === group))];
  const draw = (group) => {
    root.innerHTML = items
      .filter((item) => group === "All" || item.group === group)
      .map((item) => feedRow(item, true))
      .join("");
  };
  filters.innerHTML = groups
    .map((group, i) => `<button class="filter${i === 0 ? " active" : ""}" data-filter="${group}" type="button">${group}</button>`)
    .join("");
  filters.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-filter]");
    if (!btn) return;
    filters.querySelectorAll(".filter").forEach((node) => node.classList.toggle("active", node === btn));
    draw(btn.dataset.filter);
  });
  draw("All");
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

export function pageGithub(data) {
  renderGithub(data.github, 9);
}

export function pageLinkedin(data) {
  const root = document.getElementById("feed");
  if (!root) return;
  root.innerHTML = [...data.linkedin.items]
    .sort(byDate)
    .map(
      (item) => `
      <article class="card">
        ${picture({ src: item.image, alt: item.imageAlt, width: item.width, height: item.height, sizes: "(max-width: 720px) 92vw, 520px" })}
        <p class="meta">${formatDate(item.date)}</p>
        <h2>${escapeHtml(item.title)}</h2>
        <p>${escapeHtml(item.excerpt)}</p>
        ${tagRow(item.tags)}
        ${linkedinActions(item)}
      </article>`
    )
    .join("");
}

export function pageApps(data) {
  const root = document.getElementById("feed");
  if (!root) return;
  root.innerHTML = data.apps.items
    .map(
      (item) => `
      <article class="card">
        ${picture({ src: item.image, alt: item.imageAlt, width: item.width, height: item.height, sizes: "(max-width: 720px) 92vw, 480px" })}
        <p class="meta">${item.status} · ${item.year} · ${escapeHtml(item.role)}</p>
        <h2>${escapeHtml(item.title)}</h2>
        <p>${escapeHtml(item.summary)}</p>
        ${tagRow(item.tags)}
        ${linkRow(item.links)}
      </article>`
    )
    .join("");
}

export function pageSuggested(data) {
  const root = document.getElementById("feed");
  const filters = document.getElementById("filters");
  if (!root) return;
  const cats = ["all", ...new Set(data.suggested.items.map((item) => item.category))];
  if (filters) {
    filters.innerHTML = cats
      .map((cat, i) => `<button class="filter${i === 0 ? " active" : ""}" data-filter="${cat}" type="button">${cat}</button>`)
      .join("");
  }
  const draw = (cat = "all") => {
    root.innerHTML = data.suggested.items
      .filter((item) => cat === "all" || item.category === cat)
      .map(
        (item) => `
        <article class="card">
          <p class="meta">${escapeHtml(item.category)}</p>
          <h2><a href="${item.href}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.name)}</a></h2>
          <p>${escapeHtml(item.why)}</p>
          ${tagRow(item.tags)}
        </article>`
      )
      .join("");
  };
  draw();
  filters?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-filter]");
    if (!btn) return;
    filters.querySelectorAll(".filter").forEach((node) => node.classList.remove("active"));
    btn.classList.add("active");
    draw(btn.dataset.filter);
  });
}

export function pageLearning(data) {
  const root = document.getElementById("feed");
  if (!root) return;
  root.innerHTML = data.learning.items
    .map(
      (item) => `
      <article class="card journal">
        <header>
          <p class="meta">${escapeHtml(item.track)} · ${formatDate(item.date)}</p>
          <span class="status ${item.status}">${item.status}</span>
        </header>
        <h2>${escapeHtml(item.title)}</h2>
        <p>${escapeHtml(item.summary)}</p>
        <ul>${item.notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}</ul>
        ${linkRow(item.resources)}
      </article>`
    )
    .join("");
}

export function pageWork(data) {
  const root = document.getElementById("work-mount");
  const filters = document.getElementById("filters");
  if (!root) return;
  const featured = data.projects.items.find((item) => item.featured);
  const rest = data.projects.items.filter((item) => !item.featured);

  const featuredHtml = featured
    ? `
    <article class="card featured" data-category="${featured.category}">
      <div>
        ${picture({ src: featured.image, alt: featured.imageAlt, width: featured.width, height: featured.height, eager: true, sizes: "(max-width: 900px) 92vw, 420px" })}
        <a href="${featured.demoHref}" target="_blank" rel="noopener noreferrer">
          ${picture({ src: featured.demoThumb, alt: featured.demoThumbAlt, width: featured.demoWidth, height: featured.demoHeight, sizes: "(max-width: 900px) 92vw, 420px" })}
        </a>
      </div>
      <div>
        <p class="meta">${escapeHtml(featured.tag)}</p>
        <h2>${escapeHtml(featured.title)}</h2>
        <p>${escapeHtml(featured.summary)}</p>
        <ul>${featured.points.map((point) => `<li>${escapeHtml(point)}</li>`).join("")}</ul>
        ${tagRow(featured.tags)}
        <div class="featured-actions">
          ${featured.links
            .map((link) => `<a href="${link.href}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a>`)
            .join("")}
        </div>
      </div>
      <div style="grid-column:1/-1;min-width:0">
        <p class="meta">How the system looks</p>
        <div class="gallery-track" tabindex="0" role="group" aria-label="Cognivus Labs screens">
          ${featured.gallery
            .map(
              (shot) => `
              <figure>
                ${picture({ src: shot.src, alt: shot.alt, width: shot.width, height: shot.height, wrap: false, zoom: true, sizes: "(max-width: 720px) 92vw, 32vw" })}
                <figcaption>${escapeHtml(shot.caption)}</figcaption>
              </figure>`
            )
            .join("")}
        </div>
      </div>
    </article>`
    : "";

  const cards = rest
    .map(
      (item) => `
      <article class="card case-file" data-category="${item.category}">
        ${picture({ src: item.image, alt: item.imageAlt, width: item.width, height: item.height })}
        <p class="meta">${escapeHtml(item.tag)}</p>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.summary)}</p>
        ${tagRow(item.tags)}
        ${linkRow(item.links)}
      </article>`
    )
    .join("");

  root.innerHTML = featuredHtml + `<div class="grid-3" id="case-grid">${cards}</div>`;
  bindLightbox(root);

  if (filters) {
    filters.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-filter]");
      if (!btn) return;
      filters.querySelectorAll(".filter").forEach((node) => node.classList.remove("active"));
      btn.classList.add("active");
      const value = btn.dataset.filter;
      root.querySelectorAll("[data-category]").forEach((card) => {
        const match = value === "all" || card.dataset.category === value;
        card.classList.toggle("hidden", !match);
      });
    });
  }
}

export function pageStudio(data) {
  const about = data.studio;
  const root = document.getElementById("studio-mount");
  if (!root) return;
  root.innerHTML = `
    <div class="grid-2">
      <article class="card">
        <p class="kicker">Profile</p>
        <h2>${escapeHtml(about.about.headline)}</h2>
        ${about.about.body.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
        <ul class="value-list">${about.about.values.map((v) => `<li>${escapeHtml(v)}</li>`).join("")}</ul>
        ${tagRow(about.about.chips)}
      </article>
      <div>
        <article class="card id-card">
          ${picture({
            src: about.identity.photo,
            alt: about.identity.photoAlt,
            width: about.identity.width,
            height: about.identity.height,
            className: "portrait",
            wrap: false,
            eager: true,
            sizes: "112px"
          })}
          <div>
            <p class="meta">Field profile</p>
            <ul>${about.identity.lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>
          </div>
        </article>
        <article class="card" style="margin-top:16px">
          <p class="meta">Education log</p>
          ${about.education
            .map(
              (edu) => `
              <div class="edu">
                <p class="meta">${escapeHtml(edu.time)}</p>
                <h3>${escapeHtml(edu.title)}</h3>
                <p>${escapeHtml(edu.place)}</p>
              </div>`
            )
            .join("")}
        </article>
      </div>
    </div>
    <section class="band" style="margin-top:36px">
      <p class="kicker">Currently building</p>
      ${about.experience
        .map(
          (job) => `
          <article class="card">
            <p class="meta">${escapeHtml(job.time)} · <span class="chip chip-live">${job.status}</span></p>
            <h2>${escapeHtml(job.title)}</h2>
            <p>${escapeHtml(job.company)}</p>
            <p>${escapeHtml(job.summary)}</p>
            ${tagRow(job.chips)}
          </article>`
        )
        .join("")}
    </section>
    <section>
      <p class="kicker">Stack</p>
      <div class="grid-3">
        ${about.skills
          .map(
            (group) => `
            <article class="card">
              <h3>${escapeHtml(group.title)}</h3>
              <ul class="stack-list">${group.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
            </article>`
          )
          .join("")}
      </div>
    </section>
  `;
}

export function pageCredentials(data) {
  const root = document.getElementById("feed");
  if (!root) return;
  const certs = data.credentials.certifications
    .map(
      (item) => `
      <article class="card">
        ${picture({ src: item.image, alt: item.imageAlt, width: item.width, height: item.height, frame: "whole", zoom: true, sizes: "(max-width: 720px) 92vw, 340px" })}
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.summary)}</p>
        <p class="meta">${escapeHtml(item.issuer)}</p>
      </article>`
    )
    .join("");
  const ach = data.credentials.achievements
    .map(
      (item) => `
      <article class="card">
        ${item.image ? picture({ src: item.image, alt: item.imageAlt, width: item.width, height: item.height, frame: "photo", zoom: true }) : ""}
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.summary)}</p>
        <p class="meta">${escapeHtml(item.meta)}</p>
        ${item.href ? `<div class="links"><a href="${item.href}" target="_blank" rel="noopener noreferrer">Competition details</a></div>` : ""}
      </article>`
    )
    .join("");
  root.innerHTML = `
    <div class="grid-3">${certs}</div>
    <p style="margin:22px 0"><a class="btn btn-line" href="${data.credentials.moreHref}" target="_blank" rel="noopener noreferrer">More certificates on LinkedIn</a></p>
    <h2>Log</h2>
    <div class="grid-3">${ach}</div>
  `;
  bindLightbox(root);
}

export function pageContact(data) {
  const site = data.site;
  const root = document.getElementById("contact-mount");
  if (!root) return;
  root.innerHTML = `
    <div class="contact-grid">
      <div>
        <div class="card info-row" style="margin:0 0 20px">
          <div><span class="label">Location</span><p>${escapeHtml(site.location)}</p></div>
          <div><span class="label">Email</span><p><a href="mailto:${site.email}">${site.email}</a></p></div>
          <div><span class="label">Phone</span><p><a href="tel:${site.phoneHref}">${site.phone}</a></p></div>
          <div><span class="label">Site</span><p><a href="${site.url}">${site.url.replace("https://", "")}</a></p></div>
        </div>
        <ul class="profile-list">
          ${site.socials
            .map((s) => `<li><a href="${s.href}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.label)}</a></li>`)
            .join("")}
        </ul>
      </div>
      <form id="contact-form" class="card form" action="https://formspree.io/f/mykdyalb" method="POST">
        <input type="hidden" name="_subject" value="New portfolio message from rivindu-ashinsa.github.io" />
        <input type="hidden" name="_captcha" value="false" />
        <label>Name<input type="text" name="name" required autocomplete="name" /></label>
        <label>Email<input type="email" name="email" required autocomplete="email" /></label>
        <label>Message<textarea name="message" rows="5" required></textarea></label>
        <button class="btn btn-solid" type="submit">Send message</button>
        <p class="form-status" role="status" aria-live="polite"></p>
      </form>
    </div>
  `;

  const form = document.getElementById("contact-form");
  const status = form.querySelector(".form-status");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = new FormData(form);
    status.textContent = "Sending…";
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: payload,
        headers: { Accept: "application/json" }
      });
      status.textContent = response.ok ? "Message sent." : "Something went wrong. Try again.";
      if (response.ok) form.reset();
    } catch {
      status.textContent = "Network error. Try again.";
    }
  });
}
