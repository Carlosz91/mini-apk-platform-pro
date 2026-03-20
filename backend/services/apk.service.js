const fs = require('fs');
const path = require('path');
const {
  createApkData,
  moveUploadedFile,
  normalizeTags
} = require('./apk-upload.service');
const { normalizeEnvironment } = require('../utils/apk-environment.util');
const { normalizeProject } = require('../utils/apk-project.util');

const uploadsRoot = path.join(__dirname, '..', 'uploads');
const dataRoot = path.join(__dirname, '..', 'data');
const apksFilePath = path.join(dataRoot, 'apks.json');

const ensureDataFile = () => {
  fs.mkdirSync(dataRoot, { recursive: true });

  if (!fs.existsSync(apksFilePath)) {
    fs.writeFileSync(apksFilePath, '[]', 'utf8');
  }
};

const readStoredApks = () => {
  ensureDataFile();

  try {
    return JSON.parse(fs.readFileSync(apksFilePath, 'utf8'));
  } catch (error) {
    return [];
  }
};

const writeStoredApks = (apkList) => {
  ensureDataFile();
  fs.writeFileSync(apksFilePath, JSON.stringify(apkList, null, 2), 'utf8');
};

const createApkKey = (apk) => `${apk.project}::${apk.environment}::${apk.filename}`;
const normalizeVersion = (version) => String(version || '').trim();

const inferEnvironmentFromFilename = (filename) => {
  const normalizedFilename = filename.toLowerCase();

  if (normalizedFilename.includes('prod')) return 'prod';
  if (normalizedFilename.includes('stg') || normalizedFilename.includes('stage')) return 'stg';

  return 'dev';
};

const inferVersionFromFilename = (filename) => {
  const match = filename.match(/(?:^|[^\d])v?(\d+(?:\.\d+){0,3})(?:[^\d]|$)/i);
  return match ? match[1] : 'Sin version';
};

const buildDiskApk = ({ project, environment, filename, stats, nested }) => ({
  id: stats.mtimeMs,
  name: filename.replace(/^\d+-/, ''),
  project,
  environment,
  version: inferVersionFromFilename(filename),
  tags: [],
  changelog: '',
  filename,
  url: nested
    ? `/uploads/${project}/${environment}/${filename}`
    : `/uploads/${filename}`,
  date: stats.mtime.toISOString()
});

const readUploadsFromDisk = () => {
  if (!fs.existsSync(uploadsRoot)) {
    return [];
  }

  const apksFromFolders = [];
  const projectEntries = fs.readdirSync(uploadsRoot, { withFileTypes: true });

  projectEntries.forEach((projectEntry) => {
    if (projectEntry.isFile()) {
      const filename = projectEntry.name;
      const stats = fs.statSync(path.join(uploadsRoot, filename));

      apksFromFolders.push(
        buildDiskApk({
          project: 'default',
          environment: inferEnvironmentFromFilename(filename),
          filename,
          stats,
          nested: false
        })
      );
      return;
    }

    if (!projectEntry.isDirectory()) {
      return;
    }

    const project = normalizeProject(projectEntry.name);
    const projectPath = path.join(uploadsRoot, projectEntry.name);
    const environmentEntries = fs.readdirSync(projectPath, { withFileTypes: true });

    environmentEntries.forEach((environmentEntry) => {
      if (!environmentEntry.isDirectory()) {
        return;
      }

      const environment = normalizeEnvironment(environmentEntry.name);
      const environmentPath = path.join(projectPath, environmentEntry.name);
      const fileEntries = fs.readdirSync(environmentPath, { withFileTypes: true });

      fileEntries.forEach((fileEntry) => {
        if (!fileEntry.isFile()) {
          return;
        }

        const filename = fileEntry.name;
        const stats = fs.statSync(path.join(environmentPath, filename));

        apksFromFolders.push(
          buildDiskApk({
            project,
            environment,
            filename,
            stats,
            nested: true
          })
        );
      });
    });
  });

  return apksFromFolders;
};

const mergeApkLists = (...apkLists) => {
  const apkMap = new Map();

  apkLists
    .flat()
    .forEach((apk) => {
      apkMap.set(createApkKey(apk), {
        ...apk,
        tags: normalizeTags(apk.tags),
        changelog: String(apk.changelog || '').trim()
      });
    });

  return Array.from(apkMap.values()).sort(
    (first, second) => new Date(first.date) - new Date(second.date)
  );
};

let apks = mergeApkLists(readUploadsFromDisk(), readStoredApks());

const saveApk = (apk) => {
  apks.push(apk);
  writeStoredApks(apks);
  return apk;
};

const getAll = ({ environment, project, version } = {}) => {
  const normalizedEnvironment = environment
    ? normalizeEnvironment(environment)
    : null;
  const normalizedProject = project
    ? normalizeProject(project)
    : null;
  const normalizedVersion = version
    ? normalizeVersion(version)
    : null;

  return apks.filter((apk) => {
    if (normalizedEnvironment && apk.environment !== normalizedEnvironment) {
      return false;
    }

    if (normalizedProject && apk.project !== normalizedProject) {
      return false;
    }

    if (normalizedVersion && normalizeVersion(apk.version) !== normalizedVersion) {
      return false;
    }

    return true;
  });
};

const getLatest = (filters) => {
  const apkList = getAll(filters);

  if (apkList.length === 0) return null;
  return apkList[apkList.length - 1];
};

const getVersions = ({ environment, project } = {}) => {
  const versions = getAll({ environment, project })
    .map((apk) => normalizeVersion(apk.version))
    .filter(Boolean);

  return Array.from(new Set(versions)).sort((first, second) =>
    second.localeCompare(first, undefined, { numeric: true, sensitivity: 'base' })
  );
};

module.exports = {
  createApkData,
  moveUploadedFile,
  saveApk,
  getAll,
  getLatest,
  getVersions
};
