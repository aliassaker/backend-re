const { db } = require('./db.js');

// Get all devices from the master DEVICE table
const retrieveDevices = (req, res) => {
  const query = `SELECT * FROM DEVICE`;

  db.all(query, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error retrieving devices' });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Devices retrieved successfully',
      results: rows.length,
      data: rows,
    });
  });
};

// Add a new device type to the master DEVICE table (homeowner only)
const createDevice = (req, res) => {
  const { name, type } = req.body;

  if (!name || !type) {
    return res.status(400).json({ status: 'fail', message: 'name and type are required' });
  }

  const query = `INSERT INTO DEVICE (NAME, TYPE) VALUES ('${name}', '${type}')`;

  db.run(query, function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error creating device' });
    }

    return res.status(201).json({
      status: 'success',
      message: 'Device created successfully',
      data: { id: this.lastID, name, type },
    });
  });
};

module.exports = { retrieveDevices, createDevice };
