import { initialProfile, jobs } from "./data.js";
import { buildCareerAdvisorPrompt, requestOllamaCareerAdvice } from "./career-advisor.js";
import { searchJobs } from "./matching.js";
import { readResumeFile } from "./resume-import.js";
import { readStored, writeStored } from "./storage.js";

const THEME_MODES = ["white", "gray", "dark"];
const THEME_LABELS = { white: "Branco", gray: "Cinza", dark: "Escuro" };
const storageNotice = { failed: false };

function loadStored(key, fallback) {
  try {
    const stored = readStored(key, fallback);
    if (key === "theme" && !THEME_MODES.includes(stored)) {
      throw new TypeError("O tema salvo tem um valor inválido.");
    }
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
const savedTheme = loadStored("theme", "white");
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

function applyTheme(theme) {
  const themeIndex = THEME_MODES.indexOf(theme);
  document.documentElement.dataset.theme = theme;
  $("#theme-range").value = String(themeIndex);
  $("#theme-range").setAttribute("aria-valuetext", THEME_LABELS[theme]);
  $("#theme-mode-label").textContent = THEME_LABELS[theme];
}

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

function getCareerAdvisorProfile() {
  const form = $("#profile-form");
  return {
    targetRole: form.elements.targetRole.value,
    summary: form.elements.summary.value,
    skills: form.elements.skills.value
      .split(/[,\n;•|]/)
      .map((skill) => skill.trim())
      .filter(Boolean),
    experience: form.elements.experience.value,
  };
}

async function analyzeProfileWithOllama(event) {
  event.preventDefault();
  const button = $("#analyze-with-ollama");
  const status = $("#career-advisor-status");
  const output = $("#career-advisor-output");
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 120_000);

  button.disabled = true;
  $("#career-prompt-panel").hidden = true;
  output.hidden = true;
  status.textContent = "Analisando seu perfil com o modelo local. Isso pode levar alguns instantes...";

  try {
    const advice = await requestOllamaCareerAdvice({
      profile: getCareerAdvisorProfile(),
      model: $("#ollama-model").value,
      signal: controller.signal,
    });
    output.textContent = advice;
    output.hidden = false;
    status.textContent = "Análise pronta. Revise as sugestões e confirme os fatos antes de atualizar seu perfil.";
  } catch (error) {
    console.error("Não foi possível gerar sugestões com o Ollama.", error);
    status.textContent =
      error.name === "AbortError"
        ? "O modelo excedeu o tempo de espera. Tente novamente ou escolha um modelo local menor."
        : error.message || "Não foi possível analisar o perfil.";
  } finally {
    window.clearTimeout(timeoutId);
    button.disabled = false;
  }
}

function getApplicationVacancy() {
  return {
    role: $("#application-role").value.trim(),
    company: $("#application-company").value.trim(),
    description: $("#application-description").value.trim(),
  };
}

function updateApplicationLinks() {
  const vacancy = getApplicationVacancy();
  const keywords = [vacancy.role || profile.targetRole, vacancy.company].filter(Boolean).join(" ");
  const searchUrl = new URL("https://www.linkedin.com/search/results/people/");
  if (keywords) searchUrl.searchParams.set("keywords", keywords);
  $("#linkedin-people-search").href = searchUrl.toString();

  const applicationButton = $("#open-application-link");
  const rawUrl = $("#application-url").value.trim();
  let validUrl;
  try {
    const parsedUrl = new URL(rawUrl);
    if (parsedUrl.protocol === "https:") validUrl = parsedUrl;
  } catch {
    validUrl = undefined;
  }
  applicationButton.disabled = !validUrl;
}

async function generateApplicationMaterial(task) {
  const vacancy = getApplicationVacancy();
  const status = $("#application-kit-status");
  const output = $("#application-kit-output");
  if (!vacancy.description) {
    status.textContent = "Cole a descrição da vaga para preparar um material específico.";
    return;
  }

  const buttons = $$("#application-kit-form button");
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 120_000);
  buttons.forEach((button) => {
    button.disabled = true;
  });
  $("#application-prompt-panel").hidden = true;
  $("#copy-application-kit-output").hidden = true;
  output.hidden = true;
  status.textContent = "Preparando o material com o modelo local. Isso pode levar alguns instantes...";

  try {
    const material = await requestOllamaCareerAdvice({
      profile: getCareerAdvisorProfile(),
      vacancy,
      task,
      model: $("#ollama-model").value,
      signal: controller.signal,
    });
    output.textContent = material;
    output.hidden = false;
    $("#copy-application-kit-output").hidden = false;
    status.textContent = "Material pronto. Revise fatos, tom e requisitos antes de usar.";
  } catch (error) {
    console.error("Não foi possível preparar o material da candidatura.", error);
    status.textContent =
      error.name === "AbortError"
        ? "O modelo excedeu o tempo de espera. Tente novamente ou escolha um modelo local menor."
        : error.message || "Não foi possível preparar o material.";
  } finally {
    window.clearTimeout(timeoutId);
    buttons.forEach((button) => {
      button.disabled = false;
    });
  }
}

function openOfficialApplication() {
  const rawUrl = $("#application-url").value.trim();
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:") throw new TypeError("Use o endereço HTTPS da vaga.");
    window.open(url.toString(), "_blank", "noopener,noreferrer");
  } catch (error) {
    toast(error.message || "Informe um link HTTPS válido da vaga.");
  }
}

function updateProfileQuality(source = profile) {
  const checks = {
    identity: Boolean(source.name.trim() && source.targetRole.trim()),
    summary: Boolean(source.summary.trim()),
    skills: source.skills.length > 0,
    experience: Boolean(source.experience.trim()),
  };
  const complete = Object.values(checks).filter(Boolean).length;
  const completionPercentage = (complete / Object.keys(checks).length) * 100;
  $("#profile-completion").innerHTML = `${complete}<small>/4</small>`;
  $("#dashboard-profile-completion").textContent = `${complete}/4`;
  $(".quality-ring").setAttribute("aria-valuenow", complete);
  $(".progress-track").setAttribute("aria-valuenow", complete);
  $(".progress-track span").style.width = `${completionPercentage}%`;
  document.documentElement.style.setProperty("--profile-completion", `${completionPercentage}%`);
  $("#profile-quality-heading").textContent =
    complete === 4 ? "Perfil organizado." : "Há campos para completar.";
  $("#profile-quality-copy").textContent =
    "Checklist de preenchimento do seu perfil — não é pontuação ATS nem previsão de contratação.";

  Object.entries(checks).forEach(([field, isComplete]) => {
    const item = $(`[data-quality="${field}"]`);
    item.classList.toggle("quality-pending", !isComplete);
    item.querySelector("span").textContent = isComplete ? "✓" : "＋";
  });
}

let pendingResumeImport;

function stageResumeImport(file) {
  $("#import-review").hidden = true;
  $("#import-status").textContent = `Lendo ${file.name} neste navegador...`;

  readResumeFile(file)
    .then((result) => {
      pendingResumeImport = result;
      const values = {
        name: result.name,
        targetRole: result.targetRole,
        summary: result.summary,
        skills: result.skills.join(", "),
        experience: result.experience,
      };
      const inputIds = {
        name: "import-name",
        targetRole: "import-target-role",
        summary: "import-summary",
        skills: "import-skills",
        experience: "import-experience",
      };

      Object.entries(values).forEach(([field, value]) => {
        $(`#${inputIds[field]}`).value = value;
        const checkbox = $(`[data-import-field="${field}"]`);
        checkbox.checked = Boolean(value);
        checkbox.disabled = !value;
      });

      $("#import-file-name").textContent = file.name;
      $("#import-review").hidden = false;
      $("#import-status").textContent =
        "Leitura concluída. Revise as sugestões e escolha os campos que deseja aplicar.";
    })
    .catch((error) => {
      console.error("Não foi possível importar o currículo.", error);
      $("#import-status").textContent = error.message || "Não foi possível ler este arquivo.";
      $("#import-review").hidden = true;
    });
}

function applyResumeImport() {
  if (!pendingResumeImport) {
    toast("Importe um currículo antes de aplicar os campos.");
    return;
  }

  const form = $("#profile-form");
  const fieldMapping = {
    name: form.elements.name,
    targetRole: form.elements.targetRole,
    summary: form.elements.summary,
    skills: form.elements.skills,
    experience: form.elements.experience,
  };
  const selectedFields = $$("[data-import-field]:checked");
  if (selectedFields.length === 0) {
    toast("Marque pelo menos um campo para aplicar.");
    return;
  }

  selectedFields.forEach((checkbox) => {
    const field = checkbox.dataset.importField;
    const inputId = {
      name: "import-name",
      targetRole: "import-target-role",
      summary: "import-summary",
      skills: "import-skills",
      experience: "import-experience",
    }[field];
    let value = $(`#${inputId}`).value.trim();
    if (field === "skills") {
      value = value
        .split(/[,\n;•|]/)
        .map((skill) => skill.trim())
        .filter(Boolean)
        .join(", ");
    }
    if (value) fieldMapping[field].value = value;
  });

  updateProfileQuality({
    name: form.elements.name.value,
    targetRole: form.elements.targetRole.value,
    summary: form.elements.summary.value,
    skills: form.elements.skills.value.split(",").filter((skill) => skill.trim()),
    experience: form.elements.experience.value,
  });
  $("#import-review").hidden = true;
  $("#import-status").textContent =
    "Campos aplicados ao formulário. Confira as informações e salve seu perfil para mantê-las.";
  toast("Campos importados para revisão. Salve o perfil para confirmar.");
  pendingResumeImport = undefined;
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
  $("#ollama-advisor-form").addEventListener("submit", analyzeProfileWithOllama);
  $("#prepare-career-prompt").addEventListener("click", () => {
    $("#career-advisor-prompt").value = buildCareerAdvisorPrompt(getCareerAdvisorProfile());
    $("#career-advisor-output").hidden = true;
    $("#career-prompt-panel").hidden = false;
    $("#career-advisor-status").textContent =
      "Prompt preparado. Copie e cole no Claude, Gemini ou em outro agente pessoal.";
  });
  $("#copy-career-prompt").addEventListener("click", () => {
    copyText($("#career-advisor-prompt").value);
  });
  $("#application-role").value = profile.targetRole;
  updateApplicationLinks();
  $("#application-role").addEventListener("input", updateApplicationLinks);
  $("#application-company").addEventListener("input", updateApplicationLinks);
  $("#application-url").addEventListener("input", updateApplicationLinks);
  $("#tailor-linkedin-profile").addEventListener("click", () => {
    generateApplicationMaterial("linkedin");
  });
  $("#generate-cover-letter").addEventListener("click", () => {
    generateApplicationMaterial("cover-letter");
  });
  $("#prepare-application-prompt").addEventListener("click", () => {
    const vacancy = getApplicationVacancy();
    if (!vacancy.description) {
      $("#application-kit-status").textContent =
        "Cole a descrição da vaga para preparar um prompt específico.";
      return;
    }

    $("#application-prompt").value = buildCareerAdvisorPrompt(getCareerAdvisorProfile(), {
      task: $("#application-prompt-task").value,
      vacancy,
    });
    $("#application-kit-output").hidden = true;
    $("#copy-application-kit-output").hidden = true;
    $("#application-prompt-panel").hidden = false;
    $("#application-kit-status").textContent =
      "Prompt preparado. Revise e cole manualmente no agente escolhido.";
  });
  $("#copy-application-prompt").addEventListener("click", () => {
    copyText($("#application-prompt").value);
  });
  $("#copy-application-kit-output").addEventListener("click", () => {
    copyText($("#application-kit-output").textContent);
  });
  $("#open-application-link").addEventListener("click", openOfficialApplication);

  $("#theme-range").addEventListener("input", (event) => {
    applyTheme(THEME_MODES[Number(event.currentTarget.value)]);
  });
  $("#theme-range").addEventListener("change", (event) => {
    const theme = THEME_MODES[Number(event.currentTarget.value)];
    try {
      writeStored("theme", theme);
    } catch (error) {
      toast(error.message);
    }
  });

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
    const updatedProfile = {
      name: form.elements.name.value.trim(),
      targetRole: form.elements.targetRole.value.trim(),
      summary: form.elements.summary.value.trim(),
      skills: form.elements.skills.value.split(",").map((skill) => skill.trim()).filter(Boolean),
      experience: form.elements.experience.value.trim(),
    };

    try {
      writeStored("profile", updatedProfile);
      Object.assign(profile, updatedProfile);
      renderFeaturedJobs();
      renderJobs();
      updateProfileQuality();
      $("#saved-label").textContent = "Salvo agora";
      toast("Seu perfil foi atualizado neste dispositivo.");
    } catch (error) {
      toast(error.message);
    }
  });

  $("#choose-resume-file").addEventListener("click", () => $("#resume-file").click());
  $("#resume-file").addEventListener("change", (event) => {
    const [file] = event.currentTarget.files;
    if (file) stageResumeImport(file);
    event.currentTarget.value = "";
  });
  $("#apply-resume-import").addEventListener("click", applyResumeImport);
  $("#cancel-resume-import").addEventListener("click", () => {
    pendingResumeImport = undefined;
    $("#import-review").hidden = true;
    $("#import-status").textContent = "Importação cancelada. Seu perfil não foi alterado.";
  });

  $("#download-resume").addEventListener("click", downloadResume);

  window.addEventListener("hashchange", () => {
    const route = window.location.hash.slice(1);
    if (routeTitles[route]) routeTo(route);
  });
}

const startingRoute = window.location.hash.slice(1);
applyTheme(savedTheme);
routeTo(routeTitles[startingRoute] ? startingRoute : "inicio");
$("#today-label").textContent = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
}).format(new Date()).toLocaleUpperCase("pt-BR");
populateProfileForm();
updateProfileQuality();
renderFeaturedJobs();
renderJobs();
renderApplications();
bindEvents();
if (storageNotice.failed) {
  toast("Não foi possível ler alguns dados salvos. Os exemplos foram carregados.");
}
