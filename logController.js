const { db } = require('./db.js');

// returns every log entry, homeowner only
const retrieveAllLogs = (req, res) => {
  const query = `
    SELECT L.ID, L.USER_ID, U.EMAIL, L.ACTION, L.CREATED_AT
    FROM LOG L
    JOIN USER U ON L.USER_ID = U.ID
    ORDER BY L.CREATED_AT DESC
  `;
  // JOIN brings in the email from the USER table so we know who did each action
  // L and U are aliases to avoid writing the full table name every time
  // ORDER BY DESC means newest logs come first

  db.all(query, (err, rows) => { // db.all returns all matching rows as an array
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error retrieving logs' });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Logs retrieved successfully',
      results: rows.length,
      data: rows,
    });
  });
};

// returns logs for a specific user, access control is done here not in the route
const retrieveLogsForUser = (req, res) => {
  const requestedId = req.params.id; // the id in the url /logs/user/:id
  const currentUser = req.user; // the logged in user from the jwt token

  const isHomeowner = currentUser.role === 'homeowner'; // true if homeowner
  const isSelf = String(currentUser.id) === String(requestedId); // true if requesting their own logs, String() to avoid type mismatch

  if (!isHomeowner && !isSelf) { // if neither homeowner nor requesting own logs, block it
    return res.status(403).json({
      status: 'fail',
      message: 'Access denied: cannot view logs for other users',
    });
  }

  const query = `
    SELECT L.ID, L.USER_ID, U.EMAIL, L.ACTION, L.CREATED_AT
    FROM LOG L
    JOIN USER U ON L.USER_ID = U.ID
    WHERE L.USER_ID = ${requestedId}
    ORDER BY L.CREATED_AT DESC
  `; // same query as above but filtered to one user with WHERE

  db.all(query, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error retrieving user logs' });
    }

    return res.status(200).json({
      status: 'success',
      message: 'User logs retrieved successfully',
      results: rows.length,
      data: rows,
    });
  });
};

// any logged in user can add a log entry
const createLog = (req, res) => {
  const userId = req.user.id; // comes from the decoded jwt token, not the body
  const { action } = req.body || {}; // the || {} is so it doesnt crash if body is empty

  if (!action) {
    return res.status(400).json({ status: 'fail', message: 'action is required' });
  }

  const query = `INSERT INTO LOG (USER_ID, ACTION) VALUES (${userId}, '${action}')`;

  db.run(query, function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error creating log' });
    }

    return res.status(201).json({
      status: 'success',
      message: 'Log created',
      data: { id: this.lastID, userId, action }, // this.lastID is the id of the new log row
    });
  });
};

module.exports = { retrieveAllLogs, retrieveLogsForUser, createLog };
