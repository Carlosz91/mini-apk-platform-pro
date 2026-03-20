const API = 'http://localhost:3000/api/apk';
const TOKEN = 'MI_TOKEN_SECRETO';
const statusMessage = document.getElementById('statusMessage');
const latestLabel = document.getElementById('latest');
const totalApks = document.getElementById('totalApks');
const totalVersions = document.getElementById('totalVersions');
const activeScope = document.getElementById('activeScope');
const uploadButton = document.getElementById('uploadButton');
const refreshButton = document.getElementById('refreshButton');
const apkList = document.getElementById('apkList');

function getTypedProject() {
  return document.getElementById('projectFilter').value.trim().toLowerCase();
}

function getSelectedProject() {
  const uploadProject = document.getElementById('project').value.trim().toLowerCase();
  return uploadProject || 'default';
}

function getProjectFilter() {
  return getTypedProject();
}

function getSelectedEnvironment() {
  return document.getElementById('environment').value;
}

function getSelectedVersionFilter() {
  return document.getElementById('versionFilter').value.trim();
}

function setStatus(message, tone = 'ok') {
  statusMessage.className = tone === 'warn' ? 'status-warn' : 'status-ok';
  statusMessage.innerText = message;
}

function setLoadingState(isLoading) {
  uploadButton.disabled = isLoading;
  refreshButton.disabled = isLoading;
}

function formatDate(value) {
  return new Date(value).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function updateSummary({ project, environment, version, total, versions }) {
  totalApks.innerText = String(total);
  totalVersions.innerText = String(versions.length);
  activeScope.innerText = `${project || 'todos'} / ${environment.toUpperCase()} / ${version || 'todas'}`;
}

async function uploadApk() {
  const fileInput = document.getElementById('fileInput');
  const project = getSelectedProject();
  const versionInput = document.getElementById('version');
  const tagsInput = document.getElementById('tags');
  const changelogInput = document.getElementById('changelog');
  const environment = getSelectedEnvironment();

  const file = fileInput.files[0];
  const version = versionInput.value;
  const tags = tagsInput.value;
  const changelog = changelogInput.value;

  if (!file) {
    setStatus('Selecciona un archivo APK antes de subir.', 'warn');
    return;
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('project', project);
  formData.append('version', version);
  formData.append('tags', tags);
  formData.append('changelog', changelog);
  formData.append('environment', environment);

  setLoadingState(true);
  setStatus(`Subiendo APK a ${project} / ${environment.toUpperCase()}...`);

  try {
    const response = await fetch(`${API}/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: formData
    });

    if (!response.ok) {
      throw new Error('No se pudo completar la subida');
    }

    document.getElementById('projectFilter').value = project;
    document.getElementById('environmentFilter').value = environment;
    fileInput.value = '';
    versionInput.value = '';
    tagsInput.value = '';
    changelogInput.value = '';

    setStatus(`APK subida correctamente a ${project} / ${environment.toUpperCase()}.`);
    await refreshCurrentSelection();
  } catch (error) {
    setStatus('La subida fallo. Revisa el backend o el token.', 'warn');
  } finally {
    setLoadingState(false);
  }
}

async function loadVersions({ project = '', environment = 'dev' } = {}) {
  const query = new URLSearchParams({ environment });

  if (project) {
    query.set('project', project);
  }

  const res = await fetch(`${API}/versions?${query.toString()}`);
  const versions = await res.json();
  const versionFilter = document.getElementById('versionFilter');
  const currentValue = versionFilter.value;

  versionFilter.innerHTML = '<option value="">Todas las versiones</option>';

  versions.forEach((version) => {
    const option = document.createElement('option');
    option.value = version;
    option.innerText = version;
    versionFilter.appendChild(option);
  });

  if (versions.includes(currentValue)) {
    versionFilter.value = currentValue;
  }

  return versions;
}

function renderGroupedApks(apkData) {
  const groups = new Map();

  apkList.innerHTML = '';

  if (apkData.length === 0) {
    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';
    emptyState.innerText = 'No hay APKs para este filtro.';
    apkList.appendChild(emptyState);
    return;
  }

  apkData.forEach((apk) => {
    const groupKey = `${apk.project}::${apk.environment}::${apk.version}`;

    if (!groups.has(groupKey)) {
      groups.set(groupKey, {
        project: apk.project,
        environment: apk.environment,
        version: apk.version,
        items: []
      });
    }

    groups.get(groupKey).items.push(apk);
  });

  Array.from(groups.values())
    .reverse()
    .forEach((group) => {
      const groupCard = document.createElement('article');
      const groupHeader = document.createElement('div');
      const groupTitle = document.createElement('div');
      const title = document.createElement('strong');
      const meta = document.createElement('span');
      const files = document.createElement('div');

      groupCard.className = 'history-group';
      groupHeader.className = 'history-group-header';
      groupTitle.className = 'history-group-title';
      files.className = 'history-files';

      title.innerText = `${group.project} / ${group.environment.toUpperCase()} / v${group.version}`;
      meta.className = 'history-meta';
      meta.innerText = `${group.items.length} archivo(s) en esta version`;
      groupTitle.appendChild(title);
      groupTitle.appendChild(meta);
      groupHeader.appendChild(groupTitle);
      groupCard.appendChild(groupHeader);

      group.items
        .slice()
        .reverse()
        .forEach((apk) => {
          const fileCard = document.createElement('div');
          const fileInfo = document.createElement('div');
          const fileTitle = document.createElement('strong');
          const fileDate = document.createElement('span');
          const fileNotes = document.createElement('span');
          const tagRow = document.createElement('div');
          const link = document.createElement('a');

          fileCard.className = 'file-card';
          fileTitle.className = 'file-title';
          fileDate.className = 'file-date';
          fileNotes.className = 'file-notes';
          tagRow.className = 'tag-row';
          link.className = 'download-link';

          fileTitle.innerText = apk.name;
          fileDate.innerText = formatDate(apk.date);
          fileInfo.appendChild(fileTitle);
          fileInfo.appendChild(fileDate);

          if (apk.changelog) {
            fileNotes.innerText = apk.changelog;
            fileInfo.appendChild(fileNotes);
          }

          if (Array.isArray(apk.tags) && apk.tags.length > 0) {
            apk.tags.forEach((tag) => {
              const chip = document.createElement('span');
              chip.className = 'tag-chip';
              chip.innerText = tag;
              tagRow.appendChild(chip);
            });

            fileInfo.appendChild(tagRow);
          }

          link.href = apk.url;
          link.target = '_blank';
          link.rel = 'noreferrer';
          link.innerText = 'Descargar';

          fileCard.appendChild(fileInfo);
          fileCard.appendChild(link);
          files.appendChild(fileCard);
        });

      groupCard.appendChild(files);
      apkList.appendChild(groupCard);
    });
}

async function loadApks({ project = '', environment = 'dev', version = '' } = {}) {
  const query = new URLSearchParams({ environment });

  if (project) {
    query.set('project', project);
  }

  if (version) {
    query.set('version', version);
  }

  const res = await fetch(`${API}/list?${query.toString()}`);
  const data = await res.json();
  renderGroupedApks(data);
  return data;
}

async function loadLatest({ project = '', environment = 'dev', version = '' } = {}) {
  const query = new URLSearchParams({ environment });

  if (project) {
    query.set('project', project);
  }

  if (version) {
    query.set('version', version);
  }

  const res = await fetch(`${API}/latest?${query.toString()}`);
  const latest = document.getElementById('latest');
  const projectLabel = project || 'todos';
  const versionLabel = version || 'todas';

  if (!res.ok) {
    latestLabel.innerText = 'Sin resultados';
    setStatus(`Sin APK para ${projectLabel} / ${environment.toUpperCase()} / ${versionLabel}.`, 'warn');
    return;
  }

  const data = await res.json();
  latestLabel.innerText = `${data.project} / ${data.environment.toUpperCase()} / v${data.version}`;
  setStatus(`Ultima APK: ${data.name}`);
}

async function refreshCurrentSelection() {
  const project = getProjectFilter();
  const environment = document.getElementById('environmentFilter').value;
  const version = getSelectedVersionFilter();
  const versions = await loadVersions({ project, environment });
  const apkData = await loadApks({ project, environment, version });

  updateSummary({
    project,
    environment,
    version,
    total: apkData.length,
    versions
  });
  await loadLatest({ project, environment, version });
}

document.getElementById('environmentFilter').addEventListener('change', refreshCurrentSelection);
document.getElementById('projectFilter').addEventListener('input', refreshCurrentSelection);
document.getElementById('versionFilter').addEventListener('change', refreshCurrentSelection);
refreshButton.addEventListener('click', refreshCurrentSelection);

refreshCurrentSelection();
