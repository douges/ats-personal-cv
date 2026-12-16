const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_TEXT_SIZE = 2 * 1024 * 1024;
const MAX_DOCX_ENTRY_SIZE = 30 * 1024 * 1024;
const PDFJS_VERSION = "6.5.438";
const PDFJS_MODULE_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.mjs`;
const PDFJS_WORKER_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.mjs`;
const SECTION_HEADINGS = {
  summary: /^(?:resumo|sobre|perfil profissional|summary|about|profile|objetivo|objective)(?:\s*:\s*(.*))?$/i,
  skills: /^(?:compet[eê]ncias|habilidades|skills|core skills|technical skills)(?:\s*:\s*(.*))?$/i,
  experience: /^(?:experi[eê]ncia(?: profissional)?|hist[oó]rico profissional|professional experience|work experience|experience)(?:\s*:\s*(.*))?$/i,
  education: /^(?:forma[cç][aã]o(?: acad[eê]mica)?|educa[cç][aã]o|education|academic background)(?:\s*:\s*(.*))?$/i,
  projects: /^(?:projetos(?: relevantes)?|projects)(?:\s*:\s*(.*))?$/i,
  certifications: /^(?:certifica[cç][oõ]es|certifications|licenses)(?:\s*:\s*(.*))?$/i,
  languages: /^(?:idiomas|languages)(?:\s*:\s*(.*))?$/i,
};
let pdfJsPromise;

function cleanText(value) {
  return String(value || "")
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractSection(lines, headingPattern) {
  const start = lines.findIndex((line) => headingPattern.test(line.trim()));
  if (start < 0) return "";

  const sectionLines = [];
  const inlineContent = lines[start].trim().match(headingPattern)?.[1]?.trim();
  if (inlineContent) sectionLines.push(inlineContent);
  for (const line of lines.slice(start + 1)) {
    if (Object.values(SECTION_HEADINGS).some((pattern) => pattern.test(line.trim()))) {
      break;
    }
    sectionLines.push(line);
  }

  return sectionLines.join("\n").trim();
}

function extractSkills(value) {
  return cleanText(value)
    .split(/\n|[,;•|]/)
    .map((skill) => skill.replace(/^[\s\-–*·]+/, "").trim())
    .filter((skill) => skill && skill.length <= 80)
    .slice(0, 60);
}

function parseResumeText(text) {
  const normalized = cleanText(text);
  if (!normalized) {
    throw new Error("Não foi encontrado texto selecionável. Se o PDF for uma imagem, exporte o currículo como DOCX ou TXT.");
  }

  const lines = normalized.split("\n").map((line) => line.trim()).filter(Boolean);
  const firstHeading = lines.findIndex((line) =>
    Object.values(SECTION_HEADINGS).some((pattern) => pattern.test(line)),
  );
  const topLines = lines.slice(0, firstHeading < 0 ? 8 : firstHeading);
  const identityLines = topLines.filter(
    (line) =>
      !/@|https?:\/\/|www\.|linkedin\.com|(\+?\d[\d\s().-]{7,})/i.test(line) &&
      !/^(curr[ií]culo|curriculum vitae|resume|cv)$/i.test(line) &&
      line.length <= 90,
  );
  const summary = extractSection(lines, SECTION_HEADINGS.summary);
  const skills = extractSkills(extractSection(lines, SECTION_HEADINGS.skills));
  const experience = extractSection(lines, SECTION_HEADINGS.experience);
  const name = identityLines[0] || "";
  const targetRole = identityLines[1] || "";

  return { name, targetRole, summary, skills, experience };
}

function parseJsonResume(value) {
  const basics = value.basics || value;
  const work = Array.isArray(value.work) ? value.work : [];
  const skills = Array.isArray(value.skills) ? value.skills : [];
  const experience = work
    .filter((item) => item && typeof item === "object")
    .map((item) => {
      const heading = [item.position, item.name || item.company].filter(Boolean).join(" · ");
      const dates = [item.startDate, item.endDate].filter(Boolean).join(" – ");
      const details = [item.summary, ...(Array.isArray(item.highlights) ? item.highlights : [])]
        .filter(Boolean)
        .join("\n");
      return [heading, dates, details].filter(Boolean).join("\n");
    })
    .filter(Boolean)
    .join("\n\n");

  return {
    name: basics.name || "",
    targetRole: basics.label || value.targetRole || "",
    summary: basics.summary || value.summary || "",
    skills: skills
      .map((skill) =>
        typeof skill === "string" ? skill.trim() : skill && typeof skill === "object" ? skill.name : "",
      )
      .filter((skill) => typeof skill === "string" && skill),
    experience: experience || value.experience || "",
  };
}

async function loadPdfJs() {
  if (!pdfJsPromise) pdfJsPromise = import(PDFJS_MODULE_URL);

  try {
    const pdfjs = await pdfJsPromise;
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
    return pdfjs;
  } catch (error) {
    pdfJsPromise = undefined;
    throw new Error("Não foi possível carregar o leitor de PDF. Verifique a conexão e tente novamente.");
  }
}

async function extractPdfText(file) {
  const pdfjs = await loadPdfJs();
  const document = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  if (document.numPages > 60) {
    throw new Error("O PDF tem mais de 60 páginas. Envie uma versão menor do currículo.");
  }

  const pages = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(
      content.items
        .map((item) => `${item.str}${item.hasEOL ? "\n" : " "}`)
        .join("")
        .trim(),
    );
  }

  return pages.join("\n\n");
}

async function readZipEntry(bytes, entry) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const localHeader = entry.localHeaderOffset;
  if (localHeader + 30 > bytes.length) {
    throw new Error("O arquivo DOCX está inválido ou corrompido.");
  }
  if (view.getUint32(localHeader, true) !== 0x04034b50) {
    throw new Error("O arquivo DOCX está inválido ou corrompido.");
  }

  const nameLength = view.getUint16(localHeader + 26, true);
  const extraLength = view.getUint16(localHeader + 28, true);
  const dataStart = localHeader + 30 + nameLength + extraLength;
  if (dataStart + entry.compressedSize > bytes.length) {
    throw new Error("O arquivo DOCX está inválido ou corrompido.");
  }
  const compressed = bytes.subarray(dataStart, dataStart + entry.compressedSize);
  if (entry.uncompressedSize > MAX_DOCX_ENTRY_SIZE) {
    throw new Error("O conteúdo do DOCX excede o limite permitido para importação.");
  }

  if (entry.compressionMethod === 0) {
    if (compressed.length !== entry.uncompressedSize) {
      throw new Error("O arquivo DOCX está inválido ou corrompido.");
    }
    return compressed;
  }
  if (entry.compressionMethod !== 8 || typeof DecompressionStream === "undefined") {
    throw new Error("Este navegador não consegue ler a compactação deste arquivo DOCX.");
  }

  const stream = new Blob([compressed])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_DOCX_ENTRY_SIZE) {
      await reader.cancel();
      throw new Error("O conteúdo do DOCX excede o limite permitido para importação.");
    }
    chunks.push(value);
  }
  if (size !== entry.uncompressedSize) {
    throw new Error("O arquivo DOCX está inválido ou corrompido.");
  }

  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

async function extractDocxText(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const searchStart = Math.max(0, bytes.length - 65557);
  let endOfDirectory = -1;

  for (let offset = bytes.length - 22; offset >= searchStart; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      endOfDirectory = offset;
      break;
    }
  }
  if (endOfDirectory < 0) throw new Error("O arquivo DOCX está inválido ou corrompido.");

  const entryCount = view.getUint16(endOfDirectory + 10, true);
  let entryOffset = view.getUint32(endOfDirectory + 16, true);
  let documentEntry;

  for (let index = 0; index < entryCount; index += 1) {
    if (entryOffset + 46 > bytes.length) {
      throw new Error("Não foi possível ler a estrutura do arquivo DOCX.");
    }
    if (view.getUint32(entryOffset, true) !== 0x02014b50) {
      throw new Error("Não foi possível ler a estrutura do arquivo DOCX.");
    }

    const compressionMethod = view.getUint16(entryOffset + 10, true);
    const compressedSize = view.getUint32(entryOffset + 20, true);
    const uncompressedSize = view.getUint32(entryOffset + 24, true);
    const fileNameLength = view.getUint16(entryOffset + 28, true);
    const extraLength = view.getUint16(entryOffset + 30, true);
    const commentLength = view.getUint16(entryOffset + 32, true);
    const localHeaderOffset = view.getUint32(entryOffset + 42, true);
    if (entryOffset + 46 + fileNameLength + extraLength + commentLength > bytes.length) {
      throw new Error("Não foi possível ler a estrutura do arquivo DOCX.");
    }
    const fileName = new TextDecoder().decode(
      bytes.subarray(entryOffset + 46, entryOffset + 46 + fileNameLength),
    );

    if (fileName === "word/document.xml") {
      documentEntry = { compressionMethod, compressedSize, uncompressedSize, localHeaderOffset };
      break;
    }

    entryOffset += 46 + fileNameLength + extraLength + commentLength;
  }
  if (!documentEntry) throw new Error("O DOCX não contém o documento principal esperado.");

  const xmlBytes = await readZipEntry(bytes, documentEntry);
  const xml = new DOMParser().parseFromString(new TextDecoder().decode(xmlBytes), "application/xml");
  if (xml.querySelector("parsererror")) throw new Error("Não foi possível interpretar o texto do DOCX.");

  return [...xml.getElementsByTagNameNS("*", "p")]
    .map((paragraph) =>
      [...paragraph.getElementsByTagNameNS("*", "t")]
        .map((node) => node.textContent)
        .join(""),
    )
    .filter(Boolean)
    .join("\n");
}

export async function readResumeFile(file) {
  if (!file) throw new Error("Escolha um arquivo para importar.");
  if (file.size > MAX_FILE_SIZE) throw new Error("O arquivo excede o limite de 15 MB.");

  const extension = file.name.split(".").pop().toLowerCase();
  let profile;
  if (extension === "pdf") {
    profile = parseResumeText(await extractPdfText(file));
  } else if (extension === "docx") {
    profile = parseResumeText(await extractDocxText(file));
  } else if (["txt", "md"].includes(extension)) {
    profile = parseResumeText(await file.text());
  } else if (extension === "json") {
    const value = JSON.parse(await file.text());
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("O arquivo JSON precisa conter um objeto de currículo.");
    }
    profile = parseJsonResume(value);
  } else {
    throw new Error("Formato não suportado. Escolha PDF, DOCX, TXT, MD ou JSON Resume.");
  }

  if (JSON.stringify(profile).length > MAX_TEXT_SIZE) {
    throw new Error("O texto extraído excede o limite de 2 MB.");
  }

  return profile;
}
