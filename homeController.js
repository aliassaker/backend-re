const { db } = require('./db.js'); // import the database connection

// creates a new home and links it to whoever is logged in
const createHome = (req, res) => {
  const { name } = req.body; // get the home name from the request body
  const homeownerId = req.user.id; // req.user was set by verifyToken from the jwt cookie

  if (!name) { // cant create a home without a name
    return res.status(400).json({ status: 'fail', message: 'Home name is required' });
  }

  const query = `INSERT INTO HOME (NAME, HOMEOWNER_ID) VALUES (?, ?)`; // ? placeholders are safer than putting values directly in the string

  db.run(query, [name, homeownerId], function (err) { // the array fills in the ? in order
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error creating home' });
    }

    return res.status(201).json({ // 201 means created
      status: 'success',
      message: 'Home created successfully',
      data: { id: this.lastID, name, homeownerId }, // this.lastID is the auto generated id of the new row
    });
  });
};

// returns homes based on who is asking
const retrieveHomes = (req, res) => {
  const { id, role } = req.user; // pull id and role from the decoded token

  const query =
    role === 'homeowner'
      ? `SELECT * FROM HOME WHERE HOMEOWNER_ID = ${id}` // homeowner only sees their own homes
      : `SELECT * FROM HOME`; // security and tech see all homes

  db.all(query, (err, rows) => { // db.all returns multiple rows as an array
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error retrieving homes' });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Homes retrieved successfully',
      results: rows.length, // how many homes were found
      data: rows,
    });
  });
};

// returns all devices in a specific home
const retrieveHomeDevices = (req, res) => {
  const { homeId } = req.body; // homeId comes from the body not the url

  const query = `
    SELECT HD.ID as homeDeviceId, D.ID as deviceId, D.NAME, D.TYPE, HD.STATUS, HD.SETTINGS
    FROM HOME_DEVICE HD
    JOIN DEVICE D ON HD.DEVICE_ID = D.ID
    WHERE HD.HOME_ID = ${homeId}
  `;
  // JOIN links HOME_DEVICE and DEVICE tables together using the DEVICE_ID column
  // without the join we would only get ids, not the actual device name and type
  // HD and D are just aliases to make the query shorter to write

  db.all(query, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error retrieving home devices' });
    }

    const data = rows.map((row) => ({ // map goes through each row and returns a new version of it
      ...row, // ... spread operator copies all existing fields
      SETTINGS: JSON.parse(row.SETTINGS || '{}'), // settings are stored as a json string in db, parse them back to an object
    }));

    return res.status(200).json({
      status: 'success',
      message: 'Home devices retrieved successfully',
      results: data.length,
      data,
    });
  });
};

// links an existing device to a home
const addDeviceToHome = (req, res) => {
  const { homeId, deviceId, status, settings } = req.body; // everything comes from the body

  if (!deviceId) {
    return res.status(400).json({ status: 'fail', message: 'deviceId is required' });
  }

  const settingsStr = JSON.stringify(settings || {}); // convert settings object to a string to store in sqlite
  const initialStatus = status || 'off'; // default status is off if nothing was sent

  const checkQuery = `SELECT * FROM HOME WHERE ID = ${homeId} AND HOMEOWNER_ID = ${req.user.id}`; // make sure this home belongs to the logged in user

  db.get(checkQuery, (err, home) => { // db.get returns one row, if nothing found home is undefined
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Database error' });
    }

    if (!home) { // home not found or doesnt belong to this user
      return res.status(403).json({ status: 'fail', message: 'Home not found or access denied' });
    }

    const insertQuery = `
      INSERT INTO HOME_DEVICE (HOME_ID, DEVICE_ID, STATUS, SETTINGS)
      VALUES (${homeId}, ${deviceId}, '${initialStatus}', '${settingsStr}')
    `; // HOME_DEVICE is the junction table that connects homes and devices

    db.run(insertQuery, function (err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ status: 'fail', message: 'Error adding device to home' });
      }

      return res.status(201).json({
        status: 'success',
        message: 'Device added to home successfully',
        data: { id: this.lastID, homeId, deviceId, status: initialStatus, settings: settings || {} },
      });
    });
  });
};

// removes a device from a home
const removeDeviceFromHome = (req, res) => {
  const { homeId, homeDeviceId } = req.body; // both ids from the body

  const checkQuery = `SELECT * FROM HOME WHERE ID = ${homeId} AND HOMEOWNER_ID = ${req.user.id}`; // same ownership check before doing anything

  db.get(checkQuery, (err, home) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Database error' });
    }

    if (!home) {
      return res.status(403).json({ status: 'fail', message: 'Home not found or access denied' });
    }

    const deleteQuery = `DELETE FROM HOME_DEVICE WHERE ID = ${homeDeviceId} AND HOME_ID = ${homeId}`; // delete the row from HOME_DEVICE

    db.run(deleteQuery, function (err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ status: 'fail', message: 'Error removing device' });
      }

      if (this.changes === 0) { // this.changes is how many rows were affected, 0 means nothing was deleted
        return res.status(404).json({ status: 'fail', message: 'Device not found in this home' });
      }

      return res.status(200).json({
        status: 'success',
        message: 'Device removed from home successfully',
      });
    });
  });
};

module.exports = {
  createHome,
  retrieveHomes,
  retrieveHomeDevices,
  addDeviceToHome,
  removeDeviceFromHome,
}; // export all functions so homeRoutes can use them
