(() => {
  const form = document.getElementById("inquiry-form");
  if (!form) return;
  const { collaboration, form: settings, links } = window.SITE;
  document.querySelector("#inquiry-heading").textContent = collaboration.title;
  document.querySelector("[data-inquiry-intro]").textContent = collaboration.text;
  form.querySelector("[data-inquiry-privacy]").href = links.privacy;
  form.action = settings.endpoint;
  const service = form.elements.service;
  service.replaceChildren(new Option(service.options[0].textContent, ""));
  for (const choice of settings.services) service.add(new Option(choice, choice));
  const trigger = form.querySelector(".picker-trigger");
  const list = form.querySelector(".picker-options");
  const value = form.querySelector("#picker-value");
  const serviceError = form.querySelector(".picker-error");
  list.replaceChildren();
  const options = settings.services.map((choice, index) => {
    const option = document.createElement("div");
    option.id = "brief-choice-" + index;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    option.textContent = choice;
    list.append(option);
    option.addEventListener("click", () => {
      selectChoice(index);
      trigger.focus();
    });
    return option;
  });
  let active = 0;
  let typeBuffer = "";
  let typeTimer;
  function highlight(index) {
    active = index;
    options.forEach((option, i) => option.toggleAttribute("data-active", i === index));
    trigger.setAttribute("aria-activedescendant", options[index].id);
    if (!list.hidden) options[index].scrollIntoView({ block: "nearest" });
  }
  function openList() {
    if (!options.length) return;
    list.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    highlight(Math.max(0, service.selectedIndex - 1));
  }
  function closeList() {
    list.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    trigger.removeAttribute("aria-activedescendant");
  }
  function selectChoice(index) {
    service.selectedIndex = index + 1;
    service.dispatchEvent(new Event("change", { bubbles: true }));
    closeList();
  }
  function updateChoice() {
    value.textContent = service.options[service.selectedIndex].textContent;
    options.forEach((option, i) => option.setAttribute("aria-selected", String(service.selectedIndex === i + 1)));
    trigger.toggleAttribute("data-chosen", Boolean(service.value));
    serviceError.hidden = true;
    trigger.removeAttribute("aria-invalid");
  }
  service.hidden = true;
  trigger.hidden = false;
  form.querySelector("#service-label").htmlFor = "service-picker";
  trigger.id = "service-picker";
  service.addEventListener("change", updateChoice);
  service.addEventListener("invalid", event => {
    event.preventDefault();
    if (form.querySelector(":invalid") !== service) return;
    serviceError.hidden = false;
    trigger.setAttribute("aria-invalid", "true");
    trigger.focus();
  });
  form.addEventListener("reset", () => queueMicrotask(() => {
    service.selectedIndex = 0;
    updateChoice();
    closeList();
  }));
  trigger.addEventListener("click", () => list.hidden ? openList() : closeList());
  trigger.addEventListener("keydown", event => {
    if (!options.length) return;
    const key = event.key;
    if (key === "Tab") {
      if (!list.hidden) selectChoice(active);
      return;
    }
    if (key === "Escape") {
      if (!list.hidden) { event.preventDefault(); event.stopPropagation(); closeList(); }
      return;
    }
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (list.hidden) openList(); else selectChoice(active);
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
      event.preventDefault();
      const closed = list.hidden;
      if (closed) openList();
      if (key === "Home") highlight(0);
      else if (key === "End") highlight(options.length - 1);
      else if (!closed) highlight((active + (key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
      return;
    }
    if (key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
      window.clearTimeout(typeTimer);
      typeBuffer += key.toLowerCase();
      typeTimer = window.setTimeout(() => { typeBuffer = ""; }, 700);
      const match = settings.services.findIndex(choice => choice.toLowerCase().startsWith(typeBuffer));
      if (match > -1) {
        event.preventDefault();
        if (list.hidden) openList();
        highlight(match);
      }
    }
  });
  document.addEventListener("pointerdown", event => {
    if (!list.hidden && !trigger.parentElement.contains(event.target)) closeList();
  });
  trigger.addEventListener("blur", event => {
    if (!list.hidden && event.relatedTarget && !list.contains(event.relatedTarget)) closeList();
  });
  const button = form.querySelector("button[type=submit]");
  const status = form.querySelector(".inquiry-status");
  button.textContent = settings.submitLabel;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    status.textContent = "";
    status.removeAttribute("data-error");
    button.disabled = true;
    button.textContent = settings.sendingLabel;
    form.setAttribute("aria-busy", "true");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
        signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        throw new Error(typeof result.error === "string" ? result.error : "");
      }
      status.textContent = settings.success;
      form.reset();
    } catch (error) {
      status.setAttribute("data-error", "");
      status.textContent = error instanceof SyntaxError || error instanceof TypeError || error.name === "AbortError" || !error.message
        ? settings.error
        : error.message;
    } finally {
      window.clearTimeout(timeout);
      form.removeAttribute("aria-busy");
      button.disabled = false;
      button.textContent = settings.submitLabel;
    }
  });
})();
