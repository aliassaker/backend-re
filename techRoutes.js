const express = require('express');
const { controlDevice, updateHomeDevice } = require('./techController.js');
const { verifyTech } = require('./authController.js');

const techRouter = express.Router();

techRouter.use(verifyTech);   // tech or homeowner only

techRouter.post('/control', controlDevice);     // tech toggles a device on/off
techRouter.patch('/devices', updateHomeDevice); // tech updates a device's status/settings

module.exports = techRouter;
