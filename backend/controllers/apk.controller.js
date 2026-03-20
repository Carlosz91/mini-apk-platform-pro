const {
  createApkData,
  moveUploadedFile,
  saveApk,
  getAll,
  getLatest,
  getVersions
} = require('../services/apk.service');
const { normalizeEnvironment } = require('../utils/apk-environment.util');
const { normalizeProject } = require('../utils/apk-project.util');

const withAbsoluteUrl = (req, apk) => ({
  ...apk,
  url: apk.url.startsWith('http')
    ? apk.url
    : `${req.protocol}://${req.get('host')}${apk.url}`
});

exports.uploadApk = (req, res) => {
  try {
    const file = req.file;
    const {
      version,
      environment,
      project,
      tags,
      changelog
    } = req.body;

    if (!file) return res.status(400).json({ message: 'Archivo requerido' });

    const normalizedEnvironment = normalizeEnvironment(
      req.uploadEnvironment || environment
    );
    const normalizedProject = normalizeProject(req.uploadProject || project);
    const movedFile = moveUploadedFile({
      file,
      project: normalizedProject,
      environment: normalizedEnvironment
    });

    const apkData = createApkData({
      file: movedFile,
      version,
      project: normalizedProject,
      environment: normalizedEnvironment,
      tags,
      changelog,
      protocol: req.protocol,
      host: req.get('host')
    });

    saveApk(apkData);

    res.json({ message: 'APK subida correctamente', apk: withAbsoluteUrl(req, apkData) });
  } catch (error) {
    res.status(500).json({ message: 'Error al subir APK', error });
  }
};

exports.getApks = (req, res) => {
  const { environment, project, version } = req.query;
  res.json(
    getAll({ environment, project, version }).map((apk) => withAbsoluteUrl(req, apk))
  );
};

exports.getLatestApk = (req, res) => {
  const { environment, project, version } = req.query;
  const latest = getLatest({ environment, project, version });
  if (!latest) return res.status(404).json({ message: 'No hay APKs disponibles' });
  res.json(withAbsoluteUrl(req, latest));
};

exports.getVersions = (req, res) => {
  const { environment, project } = req.query;
  res.json(getVersions({ environment, project }));
};
