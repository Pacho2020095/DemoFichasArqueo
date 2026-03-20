const STORAGE_KEY = 'demo_fichas_monitoreo_v1';

const state = {
  data: loadState(),
  selectedProjectId: null,
  editingEntryId: null,
};

const els = {
  projectForm: document.getElementById('projectForm'),
  projectName: document.getElementById('projectName'),
  projectOwner: document.getElementById('projectOwner'),
  projectList: document.getElementById('projectList'),
  projectCount: document.getElementById('projectCount'),

  currentProjectTitle: document.getElementById('currentProjectTitle'),
  currentProjectMeta: document.getElementById('currentProjectMeta'),
  btnNewEntry: document.getElementById('btnNewEntry'),
  btnBulkGenerate: document.getElementById('btnBulkGenerate'),
  btnExportCsv: document.getElementById('btnExportCsv'),
  btnDeleteProject: document.getElementById('btnDeleteProject'),

  dashboard: document.getElementById('dashboard'),
  statTotal: document.getElementById('statTotal'),
  statComplete: document.getElementById('statComplete'),
  statIncomplete: document.getElementById('statIncomplete'),
  statUpdated: document.getElementById('statUpdated'),

  entriesList: document.getElementById('entriesList'),
  filterStatus: document.getElementById('filterStatus'),
  entryCardTemplate: document.getElementById('entryCardTemplate'),

  formTitle: document.getElementById('formTitle'),
  editingBadge: document.getElementById('editingBadge'),
  entryForm: document.getElementById('entryForm'),
  formPlaceholder: document.getElementById('formPlaceholder'),
  btnCancelEdit: document.getElementById('btnCancelEdit'),
  entryId: document.getElementById('entryId'),

  fecha: document.getElementById('fecha'),
  resultado: document.getElementById('resultado'),
  color: document.getElementById('color'),
  areaMedidas: document.getElementById('areaMedidas'),
  sitio: document.getElementById('sitio'),
  cuadriculaSector: document.getElementById('cuadriculaSector'),
  lote: document.getElementById('lote'),
  nivelProfundidad: document.getElementById('nivelProfundidad'),
  estrato: document.getElementById('estrato'),
  modo: document.getElementById('modo'),
  recoleccionMaterial: document.getElementById('recoleccionMaterial'),
  claseMaterial: document.getElementById('claseMaterial'),
  cantidad: document.getElementById('cantidad'),
  observaciones: document.getElementById('observaciones'),

  bulkDialog: document.getElementById('bulkDialog'),
  bulkForm: document.getElementById('bulkForm'),
  closeBulkDialog: document.getElementById('closeBulkDialog'),
  cancelBulkDialog: document.getElementById('cancelBulkDialog'),
  bulkFecha: document.getElementById('bulkFecha'),
  bulkSitio: document.getElementById('bulkSitio'),
  bulkCuadriculaSector: document.getElementById('bulkCuadriculaSector'),
  bulkModo: document.getElementById('bulkModo'),
  bulkRecoleccionMaterial: document.getElementById('bulkRecoleccionMaterial'),
  bulkClaseMaterial: document.getElementById('bulkClaseMaterial'),
  bulkCount: document.getElementById('bulkCount'),
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { projects: [] };
    return JSON.parse(raw);
  } catch {
    return { projects: [] };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
}

function uid(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function today() {
  return new Date().toISOString().split('T')[0];
}

function getSelectedProject() {
  return state.data.projects.find(p => p.id === state.selectedProjectId) || null;
}

function formatDate(dateString) {
  if (!dateString) return '-';
  const d = new Date(dateString + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return dateString;
  return d.toLocaleDateString('es-CO');
}

function computeStatus(entry) {
  const required = ['fecha', 'resultado', 'sitio', 'lote', 'estrato', 'modo', 'recoleccionMaterial', 'claseMaterial'];
  const complete = required.every(key => String(entry[key] ?? '').trim() !== '');
  return complete ? 'complete' : 'incomplete';
}

function updateEntryDerivedState(entry) {
  entry.status = computeStatus(entry);
  entry.updatedAt = new Date().toISOString();
}

function resetEntryForm() {
  state.editingEntryId = null;
  els.entryForm.reset();
  els.fecha.value = today();
  els.entryId.value = '';
  els.editingBadge.classList.add('hidden');
  els.formTitle.textContent = 'Formulario de ficha';
}

function showEntryForm(show = true) {
  els.entryForm.classList.toggle('hidden', !show);
  els.formPlaceholder.classList.toggle('hidden', show);
}

function renderProjects() {
  const projects = state.data.projects;
  els.projectCount.textContent = String(projects.length);

  if (!projects.length) {
    els.projectList.className = 'project-list empty-list';
    els.projectList.textContent = 'No hay proyectos aún.';
    return;
  }

  els.projectList.className = 'project-list';
  els.projectList.innerHTML = '';

  projects.forEach(project => {
    const div = document.createElement('button');
    div.type = 'button';
    div.className = `project-item ${project.id === state.selectedProjectId ? 'active' : ''}`;

    const total = project.entries.length;
    const incomplete = project.entries.filter(e => e.status === 'incomplete').length;

    div.innerHTML = `
      <h4>${escapeHtml(project.name)}</h4>
      <p class="muted">Responsable: ${escapeHtml(project.owner)}</p>
      <p class="muted">${total} ficha(s) · ${incomplete} incompleta(s)</p>
    `;

    div.addEventListener('click', () => {
      state.selectedProjectId = project.id;
      state.editingEntryId = null;
      resetEntryForm();
      showEntryForm(false);
      render();
    });

    els.projectList.appendChild(div);
  });
}

function renderProjectHeader() {
  const project = getSelectedProject();
  const enabled = Boolean(project);

  els.btnNewEntry.disabled = !enabled;
  els.btnBulkGenerate.disabled = !enabled;
  els.btnExportCsv.disabled = !enabled;
  els.btnDeleteProject.disabled = !enabled;

  if (!project) {
    els.currentProjectTitle.textContent = 'Selecciona o crea un proyecto';
    els.currentProjectMeta.textContent = 'Cada proyecto conserva nombre y responsable para todas las fichas.';
    els.dashboard.classList.add('hidden');
    return;
  }

  els.currentProjectTitle.textContent = project.name;
  els.currentProjectMeta.textContent = `Responsable: ${project.owner}`;
  els.dashboard.classList.remove('hidden');
}

function renderStats() {
  const project = getSelectedProject();
  if (!project) return;

  const total = project.entries.length;
  const complete = project.entries.filter(e => e.status === 'complete').length;
  const incomplete = total - complete;
  const updatedAt = project.entries
    .map(e => e.updatedAt)
    .filter(Boolean)
    .sort()
    .pop();

  els.statTotal.textContent = String(total);
  els.statComplete.textContent = String(complete);
  els.statIncomplete.textContent = String(incomplete);
  els.statUpdated.textContent = updatedAt ? new Date(updatedAt).toLocaleString('es-CO') : '-';
}

function renderEntries() {
  const project = getSelectedProject();
  if (!project) return;

  const filter = els.filterStatus.value;
  const entries = [...project.entries]
    .filter(entry => (filter === 'all' ? true : entry.status === filter))
    .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

  if (!entries.length) {
    els.entriesList.className = 'entries-list empty-list';
    els.entriesList.textContent = filter === 'all'
      ? 'Este proyecto aún no tiene fichas.'
      : 'No hay fichas con ese filtro.';
    return;
  }

  els.entriesList.className = 'entries-list';
  els.entriesList.innerHTML = '';

  entries.forEach(entry => {
    const fragment = els.entryCardTemplate.content.cloneNode(true);
    const card = fragment.querySelector('.entry-card');
    const statusIndicator = fragment.querySelector('.status-indicator');
    const code = fragment.querySelector('.entry-code');
    const meta = fragment.querySelector('.entry-meta');
    const tags = fragment.querySelector('.entry-tags');
    const observation = fragment.querySelector('.entry-observation');

    statusIndicator.classList.add(entry.status);
    statusIndicator.textContent = entry.status === 'complete' ? '✓' : '!';
    code.textContent = entry.code;
    meta.textContent = `${formatDate(entry.fecha)} · Lote: ${entry.lote || '-'} · Estrato: ${entry.estrato || '-'}`;

    const tagValues = [
      entry.resultado,
      entry.modo,
      entry.recoleccionMaterial,
      entry.claseMaterial,
      entry.sitio && `Sitio: ${entry.sitio}`,
      entry.cantidad !== '' && entry.cantidad !== null && entry.cantidad !== undefined ? `Cantidad: ${entry.cantidad}` : '',
    ].filter(Boolean);

    tagValues.forEach(value => {
      const span = document.createElement('span');
      span.className = 'tag';
      span.textContent = value;
      tags.appendChild(span);
    });

    observation.textContent = entry.observaciones ? `Obs.: ${entry.observaciones}` : 'Sin observaciones registradas.';

    fragment.querySelector('.btn-edit').addEventListener('click', () => loadEntryIntoForm(entry.id));
    fragment.querySelector('.btn-duplicate').addEventListener('click', () => duplicateEntry(entry.id));
    fragment.querySelector('.btn-delete').addEventListener('click', () => deleteEntry(entry.id));

    els.entriesList.appendChild(fragment);
  });
}

function render() {
  const project = getSelectedProject();

  if (!project && state.data.projects.length) {
    state.selectedProjectId = state.data.projects[0].id;
  }

  renderProjects();
  renderProjectHeader();

  if (getSelectedProject()) {
    renderStats();
    renderEntries();
  }
}

function createProject(name, owner) {
  const project = {
    id: uid('project'),
    name: name.trim(),
    owner: owner.trim(),
    createdAt: new Date().toISOString(),
    entries: [],
  };

  state.data.projects.unshift(project);
  state.selectedProjectId = project.id;
  saveState();
  render();
}

function collectFormData() {
  return {
    fecha: els.fecha.value,
    resultado: els.resultado.value,
    color: els.color.value.trim(),
    areaMedidas: els.areaMedidas.value.trim(),
    sitio: els.sitio.value.trim(),
    cuadriculaSector: els.cuadriculaSector.value.trim(),
    lote: els.lote.value.trim(),
    nivelProfundidad: els.nivelProfundidad.value.trim(),
    estrato: els.estrato.value.trim(),
    modo: els.modo.value,
    recoleccionMaterial: els.recoleccionMaterial.value,
    claseMaterial: els.claseMaterial.value,
    cantidad: els.cantidad.value === '' ? '' : Number(els.cantidad.value),
    observaciones: els.observaciones.value.trim(),
  };
}

function createEntry(data) {
  const project = getSelectedProject();
  if (!project) return;

  const entryNumber = project.entries.length + 1;
  const entry = {
    id: uid('entry'),
    code: `FM-${String(entryNumber).padStart(3, '0')}`,
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  updateEntryDerivedState(entry);
  project.entries.unshift(entry);
  saveState();
  render();
}

function updateEntry(entryId, data) {
  const project = getSelectedProject();
  if (!project) return;
  const entry = project.entries.find(e => e.id === entryId);
  if (!entry) return;

  Object.assign(entry, data);
  updateEntryDerivedState(entry);
  saveState();
  render();
}

function loadEntryIntoForm(entryId) {
  const project = getSelectedProject();
  if (!project) return;
  const entry = project.entries.find(e => e.id === entryId);
  if (!entry) return;

  state.editingEntryId = entry.id;
  els.entryId.value = entry.id;
  els.fecha.value = entry.fecha || today();
  els.resultado.value = entry.resultado || '';
  els.color.value = entry.color || '';
  els.areaMedidas.value = entry.areaMedidas || '';
  els.sitio.value = entry.sitio || '';
  els.cuadriculaSector.value = entry.cuadriculaSector || '';
  els.lote.value = entry.lote || '';
  els.nivelProfundidad.value = entry.nivelProfundidad || '';
  els.estrato.value = entry.estrato || '';
  els.modo.value = entry.modo || '';
  els.recoleccionMaterial.value = entry.recoleccionMaterial || '';
  els.claseMaterial.value = entry.claseMaterial || '';
  els.cantidad.value = entry.cantidad ?? '';
  els.observaciones.value = entry.observaciones || '';

  els.formTitle.textContent = `Editando ${entry.code}`;
  els.editingBadge.classList.remove('hidden');
  showEntryForm(true);
}

function deleteEntry(entryId) {
  const project = getSelectedProject();
  if (!project) return;

  const ok = confirm('¿Eliminar esta ficha?');
  if (!ok) return;

  project.entries = project.entries.filter(e => e.id !== entryId);
  if (state.editingEntryId === entryId) {
    resetEntryForm();
    showEntryForm(false);
  }
  saveState();
  render();
}

function duplicateEntry(entryId) {
  const project = getSelectedProject();
  if (!project) return;
  const entry = project.entries.find(e => e.id === entryId);
  if (!entry) return;

  const copy = { ...entry };
  delete copy.id;
  copy.code = undefined;
  copy.createdAt = undefined;
  copy.updatedAt = undefined;

  createEntry(copy);
}

function createBulkEntries(baseData, count) {
  for (let i = 0; i < count; i += 1) {
    createEntry({
      fecha: baseData.fecha || '',
      resultado: '',
      color: '',
      areaMedidas: '',
      sitio: baseData.sitio || '',
      cuadriculaSector: baseData.cuadriculaSector || '',
      lote: '',
      nivelProfundidad: '',
      estrato: '',
      modo: baseData.modo || '',
      recoleccionMaterial: baseData.recoleccionMaterial || '',
      claseMaterial: baseData.claseMaterial || '',
      cantidad: '',
      observaciones: '',
    });
  }
}

function deleteSelectedProject() {
  const project = getSelectedProject();
  if (!project) return;

  const ok = confirm(`¿Eliminar el proyecto "${project.name}" y todas sus fichas?`);
  if (!ok) return;

  state.data.projects = state.data.projects.filter(p => p.id !== project.id);
  state.selectedProjectId = state.data.projects[0]?.id || null;
  resetEntryForm();
  showEntryForm(false);
  saveState();
  render();
}

function exportCsv() {
  const project = getSelectedProject();
  if (!project || !project.entries.length) {
    alert('Este proyecto no tiene fichas para exportar.');
    return;
  }

  const headers = [
    'codigo', 'proyecto', 'responsable', 'fecha', 'resultado', 'color', 'areaMedidas',
    'sitio', 'cuadriculaSector', 'lote', 'nivelProfundidad', 'estrato', 'modo',
    'recoleccionMaterial', 'claseMaterial', 'cantidad', 'observaciones', 'estado'
  ];

  const rows = project.entries.map(entry => [
    entry.code,
    project.name,
    project.owner,
    entry.fecha,
    entry.resultado,
    entry.color,
    entry.areaMedidas,
    entry.sitio,
    entry.cuadriculaSector,
    entry.lote,
    entry.nivelProfundidad,
    entry.estrato,
    entry.modo,
    entry.recoleccionMaterial,
    entry.claseMaterial,
    entry.cantidad,
    entry.observaciones,
    entry.status,
  ]);

  const csv = [headers, ...rows]
    .map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugify(project.name)}_fichas.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

els.projectForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = els.projectName.value.trim();
  const owner = els.projectOwner.value.trim();
  if (!name || !owner) return;

  createProject(name, owner);
  els.projectForm.reset();
});

els.btnNewEntry.addEventListener('click', () => {
  resetEntryForm();
  showEntryForm(true);
});

els.entryForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = collectFormData();

  if (state.editingEntryId) {
    updateEntry(state.editingEntryId, data);
  } else {
    createEntry(data);
  }

  resetEntryForm();
  showEntryForm(false);
});

els.btnCancelEdit.addEventListener('click', () => {
  resetEntryForm();
  showEntryForm(false);
});

els.filterStatus.addEventListener('change', renderEntries);
els.btnDeleteProject.addEventListener('click', deleteSelectedProject);
els.btnExportCsv.addEventListener('click', exportCsv);

els.btnBulkGenerate.addEventListener('click', () => {
  els.bulkFecha.value = today();
  els.bulkSitio.value = '';
  els.bulkCuadriculaSector.value = '';
  els.bulkModo.value = '';
  els.bulkRecoleccionMaterial.value = '';
  els.bulkClaseMaterial.value = '';
  els.bulkCount.value = 5;
  els.bulkDialog.showModal();
});

function closeBulkDialog() {
  els.bulkDialog.close();
}

els.closeBulkDialog.addEventListener('click', closeBulkDialog);
els.cancelBulkDialog.addEventListener('click', closeBulkDialog);

els.bulkForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const count = Number(els.bulkCount.value);
  if (!count || count < 1) {
    alert('Indica una cantidad válida de fichas.');
    return;
  }

  createBulkEntries({
    fecha: els.bulkFecha.value,
    sitio: els.bulkSitio.value.trim(),
    cuadriculaSector: els.bulkCuadriculaSector.value.trim(),
    modo: els.bulkModo.value,
    recoleccionMaterial: els.bulkRecoleccionMaterial.value,
    claseMaterial: els.bulkClaseMaterial.value,
  }, count);

  closeBulkDialog();
});

(function seedIfEmpty() {
  if (state.data.projects.length) {
    state.selectedProjectId = state.data.projects[0].id;
    render();
    return;
  }

  const sampleProject = {
    id: uid('project'),
    name: 'Proyecto demo arqueología',
    owner: 'Responsable demo',
    createdAt: new Date().toISOString(),
    entries: [],
  };

  state.data.projects.push(sampleProject);
  state.selectedProjectId = sampleProject.id;

  const samples = [
    {
      fecha: today(),
      resultado: 'Positivo',
      color: 'Café',
      areaMedidas: '2x3 m',
      sitio: 'Sector Norte',
      cuadriculaSector: 'A-2',
      lote: 'L-01',
      nivelProfundidad: '20 cm',
      estrato: 'E1',
      modo: 'Monitoreo',
      recoleccionMaterial: 'Todo',
      claseMaterial: 'Ceramica',
      cantidad: 8,
      observaciones: 'Hallazgos superficiales dispersos.',
    },
    {
      fecha: today(),
      resultado: '',
      color: '',
      areaMedidas: '',
      sitio: 'Sector Norte',
      cuadriculaSector: 'A-3',
      lote: '',
      nivelProfundidad: '',
      estrato: '',
      modo: 'Raspado controlado',
      recoleccionMaterial: 'Diagnostico',
      claseMaterial: 'Liticos',
      cantidad: '',
      observaciones: '',
    },
  ];

  samples.forEach(sample => {
    const entry = {
      id: uid('entry'),
      code: `FM-${String(sampleProject.entries.length + 1).padStart(3, '0')}`,
      ...sample,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    updateEntryDerivedState(entry);
    sampleProject.entries.unshift(entry);
  });

  saveState();
  render();
})();
