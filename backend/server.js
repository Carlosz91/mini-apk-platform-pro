const express = require('express');
const cors = require('cors');
const path = require('path');

const { PORT } = require('./config/config');
const apkRoutes = require('./routes/apk.routes');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/apk', apkRoutes);

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
