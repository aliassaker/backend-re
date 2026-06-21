const express = require('express');
const { requestAccess, getAllRequests, approveRequest, openGate } = require('./securityController.js');
const { verifyHomeowner, verifySecurity } = require('./authController.js');

const securityRouter = express.Router();

securityRouter.post('/request', verifySecurity, requestAccess);      // security or homeowner submits a request
securityRouter.get('/requests', verifyHomeowner, getAllRequests);     // homeowner views all requests
securityRouter.post('/approve', verifyHomeowner, approveRequest);    // homeowner approves or denies
securityRouter.post('/open', verifySecurity, openGate);              // security or homeowner opens gate

module.exports = securityRouter;
