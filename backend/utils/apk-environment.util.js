const VALID_ENVIRONMENTS = ['dev', 'stg', 'prod'];
const DEFAULT_ENVIRONMENT = 'dev';

const normalizeEnvironment = (environment) => {
  const normalized = String(environment || DEFAULT_ENVIRONMENT).trim().toLowerCase();

  if (!VALID_ENVIRONMENTS.includes(normalized)) {
    return DEFAULT_ENVIRONMENT;
  }

  return normalized;
};

module.exports = {
  VALID_ENVIRONMENTS,
  DEFAULT_ENVIRONMENT,
  normalizeEnvironment
};
