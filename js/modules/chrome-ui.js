export function initTheme() {
  const stored = localStorage.getItem("atlas-theme");
  if (stored) document.documentElement.setAttribute("data-theme", stored);

  document.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-theme-toggle]");
    if (!toggle) return;
    const system = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const current = document.documentElement.getAttribute("data-theme") || system;
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("atlas-theme", next);
  });
}

export function initNav() {
  const rail = document.getElementById("rail");
  const toggle = () => {
    const btn = document.querySelector(".nav-toggle");
    const open = rail.classList.toggle("open");
    document.body.classList.toggle("rail-open", open);
    if (btn) btn.setAttribute("aria-expanded", String(open));
  };

  const close = () => {
    if (rail.classList.contains("open")) toggle();
  };

  document.addEventListener("click", (event) => {
    if (event.target.closest(".nav-toggle")) toggle();
    if (event.target === document.body && document.body.classList.contains("rail-open")) {
      close();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && rail.classList.contains("open")) {
      close();
    }
  });

  rail.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      close();
    }
  });
}
