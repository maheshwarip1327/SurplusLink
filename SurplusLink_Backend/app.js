const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

//Getting Route Configuration
const userRoutes = require('./Routes/userRoutes');
const resourceRoutes = require('./Routes/resourceRoutes');
const requestRoutes = require('./Routes/requestRoutes');
const adminRoutes = require('./Routes/adminRoutes');
const volunteerRoutes = require('./Routes/volunteerRoutes');
const reportRoutes = require('./Routes/reportRoutes');

//Creating Server
const app = express();

//Applying middleware and Security to All Routes
app.use(express.json());
app.use(helmet());
app.use(cors());

//Routes
app.use("/api/users", userRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/volunteer", volunteerRoutes);
app.use("/api/reports", reportRoutes);

//Home Route
app.get('/', (req, res) => {
    res.status(200).send({ "message": "SurplusLink Backend Is Running" });
});

//Handling Invalid Routes
app.use((req, res) => {
    res.status(404).send({ "message": "Route Not Found" });
});

module.exports = app;
