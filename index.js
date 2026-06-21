const express = require('express'); // express is the framework that handles routing and requests
const cors = require('cors'); // cors lets the frontend talk to the backend from a different origin
const dotenv = require('dotenv'); // dotenv loads the .env file so we can use process.env
const path = require('path'); // path helps build file paths that work on any os

const authRouter = require('./authRoutes.js'); // login signup logout
const userRouter = require('./userRoutes.js'); // manage users
const deviceRouter = require('./deviceRoutes.js'); // list and add devices
const homeRouter = require('./homeRoutes.js'); // manage homes and their devices
const securityRouter = require('./securityRoutes.js'); // security access requests
const logRouter = require('./logRoutes.js'); // activity logs
const techRouter = require('./techRoutes.js'); // tech device control and updates

dotenv.config(); // read the .env file and load variables into process.env

const app = express(); // create the express app

app.use(cors({ origin: true, credentials: true })); // allow cookies to be sent with cross origin requests
app.use(express.json()); // parse the json body from incoming requests so req.body works

// manual cookie parser because cookie-parser isnt in the allowed packages
// splits the cookie header string into a key value object on req.cookies
app.use((req, res, next) => {
  req.cookies = {}; // start with empty cookies
  const header = req.headers.cookie || ''; // get the raw cookie string from the request header
  header.split(';').forEach(pair => { // each cookie is separated by a semicolon
    const idx = pair.indexOf('='); // find where the key ends and value starts
    if (idx > 0) {
      const key = pair.slice(0, idx).trim(); // everything before the = is the key
      const val = pair.slice(idx + 1).trim(); // everything after is the value
      req.cookies[key] = val; // store it
    }
  });
  next(); // done, move to the next middleware
});

// serve the frontend files from the same origin so cookies work without cors issues
app.use(express.static(path.join(__dirname, '../frontend')));

// register all the routers under their api paths
app.use('/api/v1/auth', authRouter); // all auth routes start with /api/v1/auth
app.use('/api/v1/users', userRouter);
app.use('/api/v1/devices', deviceRouter);
app.use('/api/v1/homes', homeRouter);
app.use('/api/v1/security', securityRouter);
app.use('/api/v1/logs', logRouter);
app.use('/api/v1/tech', techRouter);

module.exports = { app }; // export the app so server.js can start it
