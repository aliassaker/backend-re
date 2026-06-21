const express = require('express');
const {
  createHome,
  retrieveHomes,
  retrieveHomeDevices,
  addDeviceToHome,
  removeDeviceFromHome,
} = require('./homeController.js');
const { verifyToken, verifyHomeowner } = require('./authController.js');

const homeRouter = express.Router();

homeRouter.get('/', verifyToken, retrieveHomes);     // homeowner -> own homes, security/tech -> all homes
homeRouter.post('/', verifyHomeowner, createHome);   // homeowner creates a home
// homeId / homeDeviceId now come from req.body instead of the url params
homeRouter.get('/devices', verifyToken, retrieveHomeDevices);
homeRouter.post('/devices', verifyHomeowner, addDeviceToHome);
homeRouter.delete('/devices', verifyHomeowner, removeDeviceFromHome);
// updating a device's status/settings now lives in techRoutes.js (PATCH /api/v1/tech/devices)

module.exports = homeRouter;