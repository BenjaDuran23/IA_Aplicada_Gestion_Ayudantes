const state = {
  raw: {
    df1: [],
    df2: [],
    df3: [],
    df4: [],
    df5: [],
  },
  processed: null,
  weights: {
    avgGeneral: 20,
    avgUltimoAnio: 14,
    avgAprobados: 10,
    afinidadCurso: 24,
    cargaAcademica: 12,
    motivacion: 10,
    confiabilidad: 10,
  },
};

const weightMeta = [
  { key: "avgGeneral", label: "Promedio general" },
  { key: "avgUltimoAnio", label: "Promedio último año" },
  { key: "avgAprobados", label: "Prom. ramos aprobados" },
  { key: "afinidadCurso", label: "Afinidad con curso" },
  { key: "cargaAcademica", label: "Carga académica" },
  { key: "motivacion", label: "Motivación" },
  { key: "confiabilidad", label: "Confiabilidad (asistencia/eval.)" },
];

const dom = {
  loadStatus: document.getElementById("loadStatus"),
  filterPrograma: document.getElementById("filterPrograma"),
  filterCarrera: document.getElementById("filterCarrera"),
  filterMateria: document.getElementById("filterMateria"),
  filterCurso: document.getElementById("filterCurso"),
  filterNrc: document.getElementById("filterNrc"),
  filterTipoAyudante: document.getElementById("filterTipoAyudante"),
  filterMinPromedio: document.getElementById("filterMinPromedio"),
  rankingBody: document.querySelector("#rankingTable tbody"),
  filterInsights: document.getElementById("filterInsights"),
  weightsContainer: document.getElementById("weightsContainer"),
  weightTotal: document.getElementById("weightTotal"),
};

initialize();

function initialize() {
  buildWeightsUI();

  document.getElementById("loadDemo").addEventListener("click", loadDemoData);
  document.getElementById("processData").addEventListener("click", processData);
  document.getElementById("runRanking").addEventListener("click", updateRanking);

  ["df1", "df2", "df3", "df4", "df5"].forEach((id) => {
    const input = document.getElementById(id);
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) {
        return;
      }
      const text = await file.text();
      state.raw[id] = parseDelimited(text);
      renderLoadStatus();
    });
  });

  renderLoadStatus();
}

function buildWeightsUI() {
  dom.weightsContainer.innerHTML = "";

  for (const config of weightMeta) {
    const wrapper = document.createElement("div");
    wrapper.className = "weight-row";

    const label = document.createElement("label");
    label.textContent = config.label;

    const input = document.createElement("input");
    input.type = "range";
    input.min = "0";
    input.max = "100";
    input.step = "1";
    input.value = String(state.weights[config.key]);
    input.addEventListener("input", () => {
      state.weights[config.key] = Number(input.value);
      number.textContent = input.value;
      renderWeightTotal();
      updateRanking();
    });

    const number = document.createElement("strong");
    number.textContent = String(state.weights[config.key]);

    wrapper.append(label, input, number);
    dom.weightsContainer.appendChild(wrapper);
  }

  renderWeightTotal();
}

function renderWeightTotal() {
  const total = Object.values(state.weights).reduce((a, b) => a + b, 0);
  dom.weightTotal.textContent = String(total);
}

function parseDelimited(content) {
  const lines = content
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    return [];
  }

  const firstLine = lines[0];
  const delimiters = ["\t", ";", ","];
  const delimiter = delimiters
    .map((d) => ({ d, count: (firstLine.match(new RegExp(escapeRegExp(d), "g")) || []).length }))
    .sort((a, b) => b.count - a.count)[0].d;

  const headers = splitSmart(lines[0], delimiter).map((h) => normalizeHeader(h));
  const rows = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitSmart(lines[i], delimiter);
    const row = {};

    headers.forEach((header, index) => {
      row[header] = sanitizeValue(cells[index] ?? "");
    });

    rows.push(row);
  }

  return rows;
}

function splitSmart(line, delimiter) {
  const out = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];

    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (!inQuotes && ch === delimiter) {
      out.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }

  out.push(current.trim());
  return out;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sanitizeValue(value) {
  return String(value).replace(/^"|"$/g, "").trim();
}

function normalizeHeader(header) {
  return sanitizeValue(header)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .replace(/[.]/g, "")
    .toUpperCase();
}

function getValue(row, keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== "") {
      return row[key];
    }
  }
  return "";
}

function toNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  const clean = String(value)
    .replace(/\./g, "")
    .replace(/,/g, ".")
    .replace(/[^0-9.-]/g, "");

  if (!clean) {
    return null;
  }

  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

function normalizeGrade(value) {
  const n = toNumber(value);
  if (n === null) {
    return null;
  }

  if (n <= 7) {
    return clamp((n - 1) / 6, 0, 1);
  }

  if (n <= 100) {
    return clamp(n / 100, 0, 1);
  }

  return clamp(n / 1000, 0, 1);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function loadDemoData() {
  const demoDf2 = `RUT\tPATERNO\tMATERNO\tNOMBRE\tPROGRAMA\tCARRERA\tPROMEDIO GENERAL ACUMULADO\tPROMEDIO ULTIMO AÑO CURSADO\tPROMEDIO RAMOS APROBADOS\n11111111-1\tPEREZ\tSOTO\tANA\tINGENIERIA\tCIVIL\t6,2\t6,4\t6,1\n22222222-2\tROJAS\tLEON\tJUAN\tINGENIERIA\tINFORMATICA\t5,8\t6,0\t5,9\n33333333-3\tDIAZ\tMUNOZ\tLUCIA\tINGENIERIA\tCIVIL\t6,7\t6,8\t6,6`;

  const demoDf1 = `RUT\tMATERIA\tCURSO\tCREDITOS\tPERIODO INSCRIPCION\n11111111-1\tMAT\t210\t10\t2026-1\n22222222-2\tINF\t280\t12\t2026-1\n33333333-3\tMAT\t210\t8\t2026-1`;

  const demoDf3 = `N°\tPERIODO\tNRC\tMATERIA\tCURSO\tPROFESOR\t% INSCRITOS / CUPOS\n1\t2026-1\t45678\tMAT\t210\tDRA LOPEZ\t92\n2\t2026-1\t49876\tINF\t280\tDR GARCIA\t80`;

  const demoDf4 = `RUT\tNombre\tPeriodo\tNRC\tMateria\tCurso\tMotivación\tTipo de ayudante\tEstado\tAsistencia taller\tEvaluación\n11111111-1\tANA PEREZ\t2026-1\t45678\tMAT\t210\tMe interesa apoyar en ejercicios y reforzamiento.\tDocente\tPostulado\t95\t6,6\n22222222-2\tJUAN ROJAS\t2026-1\t49876\tINF\t280\tTengo experiencia previa en tutorías.\tLaboratorio\tPostulado\t88\t6,1\n33333333-3\tLUCIA DIAZ\t2026-1\t45678\tMAT\t210\tFui ayudante el semestre pasado.\tDocente\tPostulado\t97\t6,8`;

  const demoDf5 = `RUT\tMATERIA\tCURSO\tNOTA\tRAZON\n11111111-1\tMAT\t210\t6,5\tAPROBADO\n22222222-2\tINF\t280\t5,9\tAPROBADO\n33333333-3\tMAT\t210\t6,9\tAPROBADO`;

  state.raw.df1 = parseDelimited(demoDf1);
  state.raw.df2 = parseDelimited(demoDf2);
  state.raw.df3 = parseDelimited(demoDf3);
  state.raw.df4 = parseDelimited(demoDf4);
  state.raw.df5 = parseDelimited(demoDf5);

  renderLoadStatus();
}

function processData() {
  const required = ["df2"];
  const missing = required.filter((key) => !state.raw[key].length);

  if (missing.length) {
    dom.loadStatus.textContent = `Falta al menos: ${missing.join(", ")}. DF2 es obligatorio para construir perfiles.`;
    return;
  }

  const students = new Map();

  for (const row of state.raw.df2) {
    const rut = getValue(row, ["RUT"]);
    if (!rut) {
      continue;
    }

    const nombre = [
      getValue(row, ["NOMBRE"]),
      getValue(row, ["PATERNO"]),
      getValue(row, ["MATERNO"]),
    ]
      .filter(Boolean)
      .join(" ")
      .trim();

    students.set(rut, {
      rut,
      nombre,
      programa: getValue(row, ["PROGRAMA"]),
      carrera: getValue(row, ["CARRERA"]),
      catalogo: getValue(row, ["CATALOGO", "PER CATALOGO"]),
      avgGeneralRaw: getValue(row, ["PROMEDIO GENERAL ACUMULADO", "PROMEDIO  GENERAL  ACUMULADO"]),
      avgUltimoRaw: getValue(row, ["PROMEDIO ULTIMO AÑO CURSADO", "PROMEDIO ULTIMO ANO CURSADO"]),
      avgAprobRaw: getValue(row, ["PROMEDIO RAMOS APROBADOS"]),
      avgGeneral: normalizeGrade(getValue(row, ["PROMEDIO GENERAL ACUMULADO", "PROMEDIO  GENERAL  ACUMULADO"])),
      avgUltimo: normalizeGrade(getValue(row, ["PROMEDIO ULTIMO AÑO CURSADO", "PROMEDIO ULTIMO ANO CURSADO"])),
      avgAprob: normalizeGrade(getValue(row, ["PROMEDIO RAMOS APROBADOS"])),
      currentCredits: 0,
      currentCourses: new Set(),
      historyByCourse: new Map(),
      postulaciones: [],
    });
  }

  for (const row of state.raw.df1) {
    const rut = getValue(row, ["RUT"]);
    const student = students.get(rut);
    if (!student) {
      continue;
    }

    const materia = getValue(row, ["MATERIA"]);
    const curso = getValue(row, ["CURSO"]);
    const key = `${materia}-${curso}`;
    const creditos = toNumber(getValue(row, ["CREDITOS"])) || 0;

    student.currentCredits += creditos;
    student.currentCourses.add(key);
  }

  for (const row of state.raw.df5) {
    const rut = getValue(row, ["RUT"]);
    const student = students.get(rut);
    if (!student) {
      continue;
    }

    const materia = getValue(row, ["MATERIA"]);
    const curso = getValue(row, ["CURSO"]);
    const key = `${materia}-${curso}`;
    const nota = normalizeGrade(getValue(row, ["NOTA"]));

    if (nota !== null) {
      const prev = student.historyByCourse.get(key);
      student.historyByCourse.set(key, prev === undefined ? nota : Math.max(prev, nota));
    }
  }

  for (const row of state.raw.df4) {
    const rut = getValue(row, ["RUT"]);
    const student = students.get(rut);
    if (!student) {
      continue;
    }

    const post = {
      nrc: getValue(row, ["NRC"]),
      materia: getValue(row, ["MATERIA", "MATERIA"]),
      curso: getValue(row, ["CURSO", "CURSO"]),
      tipoAyudante: getValue(row, ["TIPO DE AYUDANTE"]),
      estado: getValue(row, ["ESTADO"]),
      motivacion: getValue(row, ["MOTIVACION"]),
      asistencia: normalizeGrade(getValue(row, ["ASISTENCIA TALLER"])),
      evaluacion: normalizeGrade(getValue(row, ["EVALUACION"])),
    };

    student.postulaciones.push(post);
  }

  state.processed = {
    students,
    nrcRows: state.raw.df3,
  };

  fillFilterOptions();
  updateRanking();
  dom.loadStatus.textContent = "Datos procesados correctamente. Ya puedes ajustar filtros y pesos.";
}

function fillFilterOptions() {
  const values = {
    programa: new Set(),
    carrera: new Set(),
    materia: new Set(),
    curso: new Set(),
    nrc: new Set(),
    tipoAyudante: new Set(),
  };

  for (const student of state.processed.students.values()) {
    if (student.programa) values.programa.add(student.programa);
    if (student.carrera) values.carrera.add(student.carrera);

    for (const post of student.postulaciones) {
      if (post.materia) values.materia.add(post.materia);
      if (post.curso) values.curso.add(post.curso);
      if (post.nrc) values.nrc.add(post.nrc);
      if (post.tipoAyudante) values.tipoAyudante.add(post.tipoAyudante);
    }
  }

  for (const row of state.processed.nrcRows) {
    const nrc = getValue(row, ["NRC"]);
    const materia = getValue(row, ["MATERIA"]);
    const curso = getValue(row, ["CURSO"]);

    if (nrc) values.nrc.add(nrc);
    if (materia) values.materia.add(materia);
    if (curso) values.curso.add(curso);
  }

  setSelectOptions(dom.filterPrograma, values.programa);
  setSelectOptions(dom.filterCarrera, values.carrera);
  setSelectOptions(dom.filterMateria, values.materia);
  setSelectOptions(dom.filterCurso, values.curso);
  setSelectOptions(dom.filterNrc, values.nrc);
  setSelectOptions(dom.filterTipoAyudante, values.tipoAyudante);
}

function setSelectOptions(select, valueSet) {
  const current = select.value;
  const options = Array.from(valueSet).sort((a, b) => String(a).localeCompare(String(b), "es"));

  select.innerHTML = '<option value="">Todos</option>';
  for (const value of options) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  }

  if (options.includes(current)) {
    select.value = current;
  }
}

function updateRanking() {
  if (!state.processed) {
    return;
  }

  const filters = {
    programa: dom.filterPrograma.value,
    carrera: dom.filterCarrera.value,
    materia: dom.filterMateria.value,
    curso: dom.filterCurso.value,
    nrc: dom.filterNrc.value,
    tipoAyudante: dom.filterTipoAyudante.value,
    minPromedio: Number(dom.filterMinPromedio.value) || 0,
  };

  const candidates = [];

  for (const student of state.processed.students.values()) {
    if (filters.programa && student.programa !== filters.programa) continue;
    if (filters.carrera && student.carrera !== filters.carrera) continue;

    const avgGeneralRawNum = toNumber(student.avgGeneralRaw);
    if (avgGeneralRawNum !== null) {
      const normalized = avgGeneralRawNum <= 7 ? avgGeneralRawNum * (100 / 7) : avgGeneralRawNum;
      if (normalized < filters.minPromedio) continue;
    }

    const relevantPost = selectRelevantPostulation(student, filters);
    if (filters.tipoAyudante && (!relevantPost || relevantPost.tipoAyudante !== filters.tipoAyudante)) continue;
    if (filters.nrc && (!relevantPost || relevantPost.nrc !== filters.nrc)) continue;
    if (filters.materia && (!relevantPost || relevantPost.materia !== filters.materia)) continue;
    if (filters.curso && (!relevantPost || relevantPost.curso !== filters.curso)) continue;

    const scoreResult = scoreStudent(student, relevantPost, filters);
    candidates.push({
      student,
      relevantPost,
      ...scoreResult,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  renderRanking(candidates.slice(0, 200));
  renderFilterInsights(candidates);
}

function selectRelevantPostulation(student, filters) {
  const posts = student.postulaciones;
  if (!posts.length) return null;

  const strict = posts.find((p) => {
    if (filters.nrc && p.nrc !== filters.nrc) return false;
    if (filters.materia && p.materia !== filters.materia) return false;
    if (filters.curso && p.curso !== filters.curso) return false;
    return true;
  });

  return strict || posts[0];
}

function scoreStudent(student, postulation, filters) {
  const targetMateria = filters.materia || postulation?.materia || "";
  const targetCurso = filters.curso || postulation?.curso || "";
  const targetKey = targetMateria && targetCurso ? `${targetMateria}-${targetCurso}` : "";

  const factor = {
    avgGeneral: student.avgGeneral ?? 0,
    avgUltimoAnio: student.avgUltimo ?? 0,
    avgAprobados: student.avgAprob ?? 0,
    afinidadCurso: 0.2,
    cargaAcademica: 1 - clamp(student.currentCredits / 30, 0, 1),
    motivacion: scoreMotivation(postulation),
    confiabilidad: scoreReliability(postulation),
  };

  if (targetKey) {
    if (student.historyByCourse.has(targetKey)) {
      factor.afinidadCurso = student.historyByCourse.get(targetKey) ?? 0.85;
    } else if (student.currentCourses.has(targetKey)) {
      factor.afinidadCurso = 0.65;
    }
  } else {
    factor.afinidadCurso = student.historyByCourse.size ? 0.6 : 0.35;
  }

  const w = state.weights;
  const totalW = Object.values(w).reduce((a, b) => a + b, 0) || 1;

  let weightedSum = 0;
  for (const key of Object.keys(w)) {
    weightedSum += (factor[key] ?? 0) * w[key];
  }

  const score = (weightedSum / totalW) * 100;

  return {
    score,
    factors: factor,
  };
}

function scoreMotivation(postulation) {
  if (!postulation) return 0.3;

  const textLength = (postulation.motivacion || "").trim().length;
  const base = clamp(textLength / 220, 0, 1);

  if (/aceptado|seleccionado|aprobado/i.test(postulation.estado || "")) {
    return clamp(base + 0.15, 0, 1);
  }

  return base;
}

function scoreReliability(postulation) {
  if (!postulation) return 0.4;

  const asistencia = postulation.asistencia ?? 0.5;
  const evaluacion = postulation.evaluacion ?? 0.5;
  return clamp((asistencia + evaluacion) / 2, 0, 1);
}

function renderRanking(candidates) {
  dom.rankingBody.innerHTML = "";

  if (!candidates.length) {
    dom.rankingBody.innerHTML = '<tr><td colspan="6">Sin resultados con los filtros actuales.</td></tr>';
    return;
  }

  candidates.forEach((item, index) => {
    const tr = document.createElement("tr");
    const detail = [
      `PG:${pct(item.factors.avgGeneral)}`,
      `PA:${pct(item.factors.avgUltimoAnio)}`,
      `Afi:${pct(item.factors.afinidadCurso)}`,
      `Carga:${pct(item.factors.cargaAcademica)}`,
      `Mot:${pct(item.factors.motivacion)}`,
      `Conf:${pct(item.factors.confiabilidad)}`,
    ].join(" • ");

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${item.student.rut}</td>
      <td>${item.student.nombre || "-"}</td>
      <td>${[item.student.programa, item.student.carrera].filter(Boolean).join(" / ") || "-"}</td>
      <td><strong>${item.score.toFixed(2)}</strong></td>
      <td>${detail}</td>
    `;

    dom.rankingBody.appendChild(tr);
  });
}

function pct(value) {
  return `${Math.round((value || 0) * 100)}%`;
}

function renderFilterInsights(candidates) {
  dom.filterInsights.innerHTML = "";

  if (candidates.length < 5) {
    dom.filterInsights.innerHTML = "<li>Se necesitan más candidatos para estimar filtros robustos.</li>";
    return;
  }

  const candidateRows = candidates.map((item) => ({
    programa: item.student.programa,
    carrera: item.student.carrera,
    materia: item.relevantPost?.materia || "",
    curso: item.relevantPost?.curso || "",
    nrc: item.relevantPost?.nrc || "",
    tipoAyudante: item.relevantPost?.tipoAyudante || "",
    score: item.score,
  }));

  const dimensions = [
    { key: "programa", label: "Programa" },
    { key: "carrera", label: "Carrera" },
    { key: "materia", label: "Materia" },
    { key: "curso", label: "Curso" },
    { key: "nrc", label: "NRC" },
    { key: "tipoAyudante", label: "Tipo de ayudante" },
  ];

  const insights = dimensions
    .map((d) => evaluateFilterDimension(candidateRows, d.key, d.label))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  for (const insight of insights) {
    const li = document.createElement("li");
    li.textContent = `${insight.label}: ${insight.score.toFixed(1)} pts (completitud ${insight.completeness.toFixed(2)}, diversidad ${insight.diversity.toFixed(2)}, separación ${insight.separation.toFixed(2)})`;
    dom.filterInsights.appendChild(li);
  }
}

function evaluateFilterDimension(rows, key, label) {
  const values = rows.map((r) => (r[key] || "").trim());
  const nonEmpty = values.filter(Boolean);
  const total = rows.length;
  const completeness = nonEmpty.length / total;

  const unique = new Set(nonEmpty).size;
  const diversity = clamp(unique / Math.max(1, Math.sqrt(total)), 0, 1);

  const byGroup = new Map();
  rows.forEach((row) => {
    const k = (row[key] || "").trim();
    if (!k) return;
    if (!byGroup.has(k)) byGroup.set(k, []);
    byGroup.get(k).push(row.score);
  });

  const globalAvg = average(rows.map((r) => r.score));
  let betweenVar = 0;
  byGroup.forEach((scores) => {
    const m = average(scores);
    betweenVar += scores.length * Math.pow(m - globalAvg, 2);
  });

  const normVar = clamp(betweenVar / (total * 200), 0, 1);
  const score = 100 * (0.4 * completeness + 0.25 * diversity + 0.35 * normVar);

  return {
    key,
    label,
    score,
    completeness,
    diversity,
    separation: normVar,
  };
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function renderLoadStatus() {
  const lines = [];
  ["df1", "df2", "df3", "df4", "df5"].forEach((key) => {
    lines.push(`${key.toUpperCase()}: ${state.raw[key].length} filas`);
  });
  dom.loadStatus.textContent = lines.join("\n");
}
