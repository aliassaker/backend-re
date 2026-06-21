const express = require('express');
const { retrieveAllLogs, retrieveLogsForUser, createLog } = require('./logController.js');
const { verifyToken, verifyHomeowner } = require('./authController.js');

const logRouter = express.Router();

logRouter.use(verifyToken);

// GET /api/v1/logs -> homeowner only, returns every log
logRouter.get('/', verifyHomeowner, retrieveAllLogs);

// GET /api/v1/logs/user/:id -> own logs for normal users, any user's logs if homeowner
// (access check now lives in the controller, not here)
logRouter.get('/user/:id', retrieveLogsForUser);

// POST /api/v1/logs -> any logged in user can add a log entry
logRouter.post('/', createLog);

module.exports = logRouter;