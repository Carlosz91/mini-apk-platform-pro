const DEFAULT_PROJECT = 'default';

const normalizeProject = (project) => {
  const normalized = String(project || DEFAULT_PROJECT)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-_]/g, '');

  return normalized || DEFAULT_PROJECT;
};

module.exports = {
  DEFAULT_PROJECT,
  normalizeProject
};
