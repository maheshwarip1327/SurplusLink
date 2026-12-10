const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const userRoutes = require('./Routes/userRoutes');
const resourceRoutes = require('./Routes/resourceRoutes');
const requestRoutes = require('./Routes/requestRoutes');
const adminRoutes = require('./Routes/adminRoutes');
const volunteerRoutes = require('./Routes/volunteerRoutes');
const reportRoutes = require('./Routes/reportRoutes');

const app = express();

app.use(express.json());
app.use(helmet());
app.use(cors());

app.use(userRoutes);
app.use(resourceRoutes);
app.use(requestRoutes);
app.use(adminRoutes);
app.use(volunteerRoutes);
app.use(reportRoutes);

app.get('/', (req, res) => {
    res.status(200).send({ "message": "SurplusLink Backend Is Running" });
});

app.use((req, res) => {
    res.status(404).send({ "message": "Route Not Found" });
});

module.exports = app;
