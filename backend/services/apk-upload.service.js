const fs = require('fs');
const path = require('path');

const normalizeTags = (tags) => {
  if (Array.isArray(tags)) {
    return tags.filter(Boolean);
  }

  return String(tags || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
};

const buildFileUrl = ({ protocol, host, project, environment, filename }) =>
  `${protocol}://${host}/uploads/${project}/${environment}/${filename}`;

const moveUploadedFile = ({ file, project, environment }) => {
  const finalDirectory = path.join(__dirname, '..', 'uploads', project, environment);
  const currentPath = file.path;
  const finalPath = path.join(finalDirectory, file.filename);

  fs.mkdirSync(finalDirectory, { recursive: true });
  fs.renameSync(currentPath, finalPath);

  return {
    ...file,
    destination: finalDirectory,
    path: finalPath
  };
};

const createApkData = ({
  file,
  version,
  protocol,
  host,
  project,
  environment,
  tags,
  changelog
}) => ({
  id: Date.now(),
  name: file.originalname,
  project,
  environment,
  version: version || '1.0.0',
  tags: normalizeTags(tags),
  changelog: String(changelog || '').trim(),
  filename: file.filename,
  url: buildFileUrl({ protocol, host, project, environment, filename: file.filename }),
  date: new Date()
});

module.exports = {
  createApkData,
  moveUploadedFile,
  normalizeTags
};
