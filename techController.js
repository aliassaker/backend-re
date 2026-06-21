const { db } = require('./db.js');

// moved from devicecontroller, only tech and homeowner can call this now
const controlDevice = (req, res) => {
  const { name, action } = req.body; // name and action come from the body not the url anymore
  const validActions = ['on', 'off', 'open', 'close']; // only these 4 are allowed
  if (!validActions.includes(action)) { // includes checks if action is in the array
    return res.status(400).json({ status: 'fail', message: 'Invalid action' });
  }
  const status = (action === 'on' || action === 'open') ? 'on' : 'off'; // map open/close to on/off for the db

  const query = `
    UPDATE HOME_DEVICE SET STATUS = ?
    WHERE DEVICE_ID IN (SELECT ID FROM DEVICE WHERE LOWER(NAME) LIKE LOWER(?))
  `;
  // UPDATE changes existing rows in the table
  // IN with a subquery finds all device ids whose name matches
  // LIKE with % on both sides matches anything that contains the word, e.g gate matches Front Gate
  // LOWER on both sides makes the search case insensitive

  db.run(query, [status, `%${name}%`], function (err) { // %name% adds the wildcards around the search word
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error controlling device' });
    }
    return res.status(200).json({
      status: 'success',
      message: `${name} set to ${status}`, // template literal to build the message dynamically
      data: { name, status },
    });
  });
};

// update a device settings or status, moved from homecontroller, tech only
const updateHomeDevice = (req, res) => {
  const { homeId, homeDeviceId, status, settings } = req.body;

  if (!status && !settings) { // at least one of them has to be sent
    return res.status(400).json({ status: 'fail', message: 'Provide status or settings to update' });
  }

  const updates = []; // build the set clause dynamically based on what was sent
  if (status) updates.push(`STATUS = '${status}'`); // only add status if it was sent
  if (settings) updates.push(`SETTINGS = '${JSON.stringify(settings)}'`); // JSON.stringify turns the object into a string for sqlite

  const updateQuery = `
    UPDATE HOME_DEVICE SET ${updates.join(', ')}
    WHERE ID = ${homeDeviceId} AND HOME_ID = ${homeId}
  `;
  // updates.join(', ') turns the array into a comma separated string like STATUS = 'on', SETTINGS = '{}'

  db.run(updateQuery, function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ status: 'fail', message: 'Error updating device' });
    }

    if (this.changes === 0) { // 0 changes means no row matched those ids
      return res.status(404).json({ status: 'fail', message: 'Device not found in this home' });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Device updated successfully',
    });
  });
};

module.exports = { controlDevice, updateHomeDevice };
