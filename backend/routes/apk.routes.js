const express = require('express');
const router = express.Router();
const checkAuth = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const {
  uploadApk,
  getApks,
  getLatestApk,
  getVersions
} = require('../controllers/apk.controller');

router.post('/upload', checkAuth, upload.single('file'), uploadApk);
router.get('/list', getApks);
router.get('/latest', getLatestApk);
router.get('/versions', getVersions);

module.exports = router;
