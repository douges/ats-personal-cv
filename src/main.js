import { initialProfile, jobs } from "./data.js";
import { searchJobs } from "./matching.js";
import { readStored, writeStored } from "./storage.js";

const storageNotice = { failed: false };

function loadStored(key, fallback) {
  try {
    const stored = readStored(key, fallback);
    if (key === "savedJobs" && !Array.isArray(stored)) {
      throw new TypeError("A lista de vagas salvas tem um formato inválido.");
    }
    if (
      key === "profile" &&
      (!stored || typeof stored !== "object" || !Array.isArray(stored.skills))
    ) {
      throw new TypeError("O perfil salvo tem um formato inválido.");
    }

    return stored;
  } catch (error) {
    console.error(`Não foi possível ler ${key} do armazenamento local.`, error);
    storageNotice.failed = true;
    return fallback;
  }
}

const profile = loadStored("profile", initialProfile);
const savedJobs = new Set(loadStored("savedJobs", []));
const routeTitles = {
  inicio: "Visão geral",
  vagas: "Encontrar vagas",
  curriculo: "Meu currículo",
  candidaturas: "Candidaturas",
  presenca: "Presença profissional",
};
const logoClasses = ["logo-blue", "logo-orange", "logo-green", "logo-purple"];
let toastTimeout;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => element.classList.remove("visible"), 2600);
}

function routeTo(route) {
  const target = document.querySelector(`[data-page="${route}"]`);
  if (!target) return;

  $$(".page-section").forEach((section) => section.classList.remove("active"));
  target.classList.add("active");
  $$(".nav-link").forEach((link) => {
    const active = link.dataset.route === route;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  $("#page-title").textContent = routeTitles[route];
  history.replaceState(null, "", `#${route}`);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderFeaturedJobs() {
  const results = searchJobs(jobs, profile).slice(0, 3);
  $("#featured-jobs").innerHTML = results
    .map(
      (job, index) => `
        <article class="opportunity-row">
          <span class="company-logo ${logoClasses[index % logoClasses.length]}">${escapeHtml(job.initials)}</span>
          <div class="job-row-copy"><strong>${escapeHtml(job.role)}</strong><span>${escapeHtml(job.company)} · ${escapeHtml(job.location.split("·")[0].trim())}</span></div>
          <span class="match-chip">${job.match.score}%</span>
        </article>`,
    )
    .join("");
  $("#matching-count").textContent = jobs.length;
  $("#application-count").textContent = 3 + savedJobs.size;
}

function renderJobs() {
  const query = $("#job-search").value;
  const location = $("#location-search").value;
  const sort = $("#sort-jobs").value;
  const results = searchJobs(jobs, profile, query, location, sort);

  $("#job-results-label").textContent = `${results.length} ${results.length === 1 ? "oportunidade encontrada" : "oportunidades encontradas"}`;
  $("#job-list").innerHTML = results.length
    ? results
        .map(
          (job, index) => `
            <article class="job-card">
              <div class="job-card-top">
                <span class="company-logo ${logoClasses[index % logoClasses.length]}">${escapeHtml(job.initials)}</span>
                <div class="job-card-title-wrap"><h3>${escapeHtml(job.role)}</h3><p>${escapeHtml(job.company)} <span>·</span> ${escapeHtml(job.location)}</p></div>
                <button class="save-job ${savedJobs.has(job.id) ? "saved" : ""}" type="button" data-save-job="${escapeHtml(job.id)}" aria-label="${savedJobs.has(job.id) ? "Remover vaga salva" : "Salvar vaga"}" aria-pressed="${savedJobs.has(job.id)}">${savedJobs.has(job.id) ? "♥" : "♡"}</button>
              </div>
              <div class="job-tags">${job.skills.slice(0, 4).map((skill) => `<span class="job-tag">${escapeHtml(skill)}</span>`).join("")}</div>
              <div class="job-card-bottom">
                <div class="job-card-meta"><span>⌖ ${escapeHtml(job.location.split("·")[0].trim())}</span><span>◷ ${escapeHtml(job.age)}</span><span>↗ ${escapeHtml(job.salary)}</span></div>
                <button class="job-card-action" type="button" data-job-detail="${escapeHtml(job.id)}">Ver compatibilidade <span>→</span></button>
              </div>
            </article>`,
        )
        .join("")
    : '<div class="empty-state">Nenhuma vaga encontrada com esses filtros.<br />Experimente outro cargo ou localidade.</div>';
}

function renderApplications() {
  const saved = jobs.filter((job) => savedJobs.has(job.id));
  const examples = [
    { company: "Ateliê Aurora", role: "Product Designer", status: "Entrevista marcada", stage: "interview", date: "Entrevista · 18 dez" },
    { company: "Forma Studio", role: "UX Designer", status: "Em preparação", stage: "", date: "Salva para acompanhar" },
    { company: "Nuvem Labs", role: "Product Designer Sênior", status: "Candidatura enviada", stage: "", date: "Enviada · 12 dez" },
  ];
  const entries = [
    ...examples,
    ...saved.map((job) => ({
      company: job.company,
      role: job.role,
      status: "Salva para acompanhar",
      stage: "",
      date: job.location,
      id: job.id,
    })),
  ];

  $("#application-count").textContent = entries.length;
  $("#sent-count").textContent = 1 + saved.length;
  $("#application-list").innerHTML = entries
    .map(
      (item, index) => `
        <article class="application-row">
          <span class="company-logo ${logoClasses[index % logoClasses.length]}">${escapeHtml(item.company.slice(0, 1))}</span>
          <div class="application-copy"><strong>${escapeHtml(item.role)} · ${escapeHtml(item.company)}</strong><small>${escapeHtml(item.date)}</small></div>
          <span class="application-status ${item.stage}">${escapeHtml(item.status)}</span>
          ${item.id ? `<button class="remove-application" data-remove-job="${escapeHtml(item.id)}" type="button" aria-label="Remover vaga salva">×</button>` : ""}
        </article>`,
    )
    .join("");
}

function populateProfileForm() {
  const form = $("#profile-form");
  form.elements.name.value = profile.name;
  form.elements.targetRole.value = profile.targetRole;
  form.elements.summary.value = profile.summary;
  form.elements.skills.value = profile.skills.join(", ");
  form.elements.experience.value = profile.experience;
}

function saveJob(id) {
  const wasSaved = savedJobs.has(id);
  if (wasSaved) savedJobs.delete(id);
  else savedJobs.add(id);

  try {
    writeStored("savedJobs", [...savedJobs]);
  } catch (error) {
    if (wasSaved) savedJobs.add(id);
    else savedJobs.delete(id);
    toast(error.message);
    return;
  }

  renderJobs();
  renderApplications();
  renderFeaturedJobs();
  toast(savedJobs.has(id) ? "Vaga salva no seu acompanhamento." : "Vaga removida do acompanhamento.");
}

function showJobDetail(id) {
  const job = jobs.find((entry) => entry.id === id);
  if (!job) return;

  const match = searchJobs([job], profile)[0].match;
  const matched = match.matchingSkills.length
    ? match.matchingSkills.map(escapeHtml).join(", ")
    : "Nenhuma competência em comum identificada";
  const missing = match.missingSkills.length
    ? match.missingSkills.map(escapeHtml).join(", ")
    : "Nenhuma lacuna entre as habilidades listadas";

  toast(`Compatibilidade estimada: ${match.score}%. Presentes: ${matched}. Para conferir: ${missing}.`);
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast("Copiado. Revise e adapte antes de usar.");
  } catch (error) {
    console.error("Não foi possível acessar a área de transferência.", error);
    toast("Não foi possível copiar automaticamente. Selecione e copie o texto.");
  }
}

function downloadResume() {
  const content = [
    profile.name,
    profile.targetRole,
    "",
    profile.summary,
    "",
    "COMPETÊNCIAS",
    profile.skills.join(" · "),
    "",
    "EXPERIÊNCIA",
    profile.experience,
  ].join("\n");
  const file = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  const filename = profile.name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  link.download = `curriculo-${filename || "perfil"}.txt`;
  link.click();
  URL.revokeObjectURL(url);
  toast("Currículo demonstrativo baixado em texto simples.");
}

function bindEvents() {
  document.addEventListener("click", (event) => {
    const routeLink = event.target.closest("[data-route]");
    if (routeLink) {
      event.preventDefault();
      routeTo(routeLink.dataset.route);
      return;
    }

    const saveButton = event.target.closest("[data-save-job]");
    if (saveButton) {
      saveJob(saveButton.dataset.saveJob);
      return;
    }

    const removeButton = event.target.closest("[data-remove-job]");
    if (removeButton) {
      saveJob(removeButton.dataset.removeJob);
      return;
    }

    const detailButton = event.target.closest("[data-job-detail]");
    if (detailButton) {
      showJobDetail(detailButton.dataset.jobDetail);
      return;
    }

    const copyButton = event.target.closest("[data-copy]");
    if (copyButton) {
      const target = copyButton.dataset.copy;
      const copyTargets = {
        "profile-headline": `${profile.targetRole} | Transformo desafios complexos em experiências simples`,
        "connection-one": `Olá, [nome]. Vi seu trabalho com [projeto ou tema] e estou conhecendo melhor a área de ${profile.targetRole}. Você teria disponibilidade para compartilhar um pouco sobre sua experiência?`,
        "connection-two": `Olá, [nome]. Estou explorando oportunidades em ${profile.targetRole} e achei interessante sua trajetória em [empresa ou tema]. Se fizer sentido, gostaria de acompanhar suas publicações e aprender com sua experiência.`,
      };
      const content = copyTargets[target] || $(`#${target}`).textContent;
      copyText(content);
    }
  });

  $("#job-search").addEventListener("input", renderJobs);
  $("#location-search").addEventListener("input", renderJobs);
  $("#sort-jobs").addEventListener("change", renderJobs);
  $("#clear-filters").addEventListener("click", () => {
    $("#job-search").value = "";
    $("#location-search").value = "";
    renderJobs();
  });

  $("#profile-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    profile.name = form.elements.name.value.trim();
    profile.targetRole = form.elements.targetRole.value.trim();
    profile.summary = form.elements.summary.value.trim();
    profile.skills = form.elements.skills.value.split(",").map((skill) => skill.trim()).filter(Boolean);
    profile.experience = form.elements.experience.value.trim();

    try {
      writeStored("profile", profile);
      renderFeaturedJobs();
      renderJobs();
      $("#saved-label").textContent = "Salvo agora";
      toast("Seu perfil foi atualizado neste dispositivo.");
    } catch (error) {
      toast(error.message);
    }
  });

  $("#download-resume").addEventListener("click", downloadResume);

  window.addEventListener("hashchange", () => {
    const route = window.location.hash.slice(1);
    if (routeTitles[route]) routeTo(route);
  });
}

const startingRoute = window.location.hash.slice(1);
routeTo(routeTitles[startingRoute] ? startingRoute : "inicio");
$("#today-label").textContent = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
}).format(new Date()).toLocaleUpperCase("pt-BR");
populateProfileForm();
renderFeaturedJobs();
renderJobs();
renderApplications();
bindEvents();
if (storageNotice.failed) {
  toast("Não foi possível ler alguns dados salvos. Os exemplos foram carregados.");
}
