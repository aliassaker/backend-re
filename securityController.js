const { db } = require('./db.js');

// security submits a request to access an area
const requestAccess = (req, res) => {
  const { area } = req.body || {}; // the || {} stops it from crashing if body is undefined
  const securityUserId = req.user.id; // id from the jwt token

  if (!area) {
    return res.status(400).json({ status: 'fail', message: 'area is required' });
  }

  const query = `
    INSERT INTO SECURITY_REQUEST (USER_ID, AREA, APPROVED, CREATED_AT)
    VALUES (${securityUserId}, '${area}', NULL, datetime('now'))
  `;
  // APPROVED starts as NULL meaning pending, homeowner hasnt reviewed it yet
  // datetime('now') is a sqlite function that inserts the current timestamp

  db.run(query, function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error creating security request' });
    }

    return res.status(201).json({
      status: 'success',
      message: 'Security access request created',
      data: { id: this.lastID, securityUserId, area, approved: null }, // approved is null until homeowner reviews it
    });
  });
};

// homeowner gets all the security requests to review
const getAllRequests = (req, res) => {
  const query = `SELECT * FROM SECURITY_REQUEST`; // * means select all columns

  db.all(query, (err, rows) => { // db.all to get all rows
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error retrieving requests' });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Security requests retrieved',
      results: rows.length,
      data: rows,
    });
  });
};

// homeowner approves or denies a specific request
const approveRequest = (req, res) => {
  const { requestId, approved } = req.body || {};

  if (typeof requestId === 'undefined' || typeof approved === 'undefined') { // typeof check because 0 and false are valid values but would fail a regular if check
    return res.status(400).json({ status: 'fail', message: 'requestId and approved are required' });
  }

  const approvedValue = approved ? 1 : 0; // sqlite doesnt have booleans, 1 = approved, 0 = denied

  const query = `
    UPDATE SECURITY_REQUEST SET APPROVED = ${approvedValue}, REVIEWED_AT = datetime('now')
    WHERE ID = ${requestId}
  `; // UPDATE changes the existing row, also records when it was reviewed

  db.run(query, function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error updating request' });
    }

    if (this.changes === 0) { // 0 means no row had that id
      return res.status(404).json({ status: 'fail', message: 'Security request not found' });
    }

    return res.status(200).json({
      status: 'success',
      message: `Request ${approved ? 'approved' : 'denied'} successfully`, // ternary to pick the right word
    });
  });
};

// security opens the gate only if their request was approved
const openGate = (req, res) => {
  const { requestId } = req.body || {};

  if (typeof requestId === 'undefined') {
    return res.status(400).json({ status: 'fail', message: 'requestId is required' });
  }

  const query = `SELECT * FROM SECURITY_REQUEST WHERE ID = ${requestId}`; // fetch the request first to check its status

  db.get(query, (err, request) => { // db.get returns one row
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Database error' });
    }

    if (!request) { // no row found with that id
      return res.status(404).json({ status: 'fail', message: 'Security request not found' });
    }

    if (request.APPROVED !== 1) { // strictly checks for 1, NULL and 0 both fail this check
      return res.status(403).json({ status: 'fail', message: 'Access not approved' });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Gate opened successfully',
      data: { area: request.AREA, openedAt: new Date().toISOString() }, // toISOString gives a standard readable date format
    });
  });
};

module.exports = { requestAccess, getAllRequests, approveRequest, openGate };
