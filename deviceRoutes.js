const express = require('express');
const { retrieveDevices, createDevice } = require('./deviceController.js');
const { verifyToken, verifyHomeowner } = require('./authController.js');

const deviceRouter = express.Router();

deviceRouter.get('/', verifyToken, retrieveDevices);
deviceRouter.post('/', verifyHomeowner, createDevice);
// device on/off control now lives in techRoutes.js (/api/v1/tech/control) - tech only

module.exports = deviceRouter;