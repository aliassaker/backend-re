const { app } = require('./index.js');
const db_access = require('./db.js');
const db = db_access.db;

const PORT = process.env.PORT || 3000;

// Tables created in order to respect foreign key dependencies:
// USER + DEVICE first, then HOME, then HOME_DEVICE + SECURITY_REQUEST, then LOG
db.serialize(() => {
  db.run(db_access.createUserTable, (err) => {
    if (err) console.log('Error creating USER table:', err.message);
    else console.log('USER table ready.');
  });

  db.run(db_access.createDeviceTable, (err) => {
    if (err) console.log('Error creating DEVICE table:', err.message);
    else console.log('DEVICE table ready.');
  });

  db.run(db_access.createHomeTable, (err) => {
    if (err) console.log('Error creating HOME table:', err.message);
    else console.log('HOME table ready.');
  });

  db.run(db_access.createHomeDeviceTable, (err) => {
    if (err) console.log('Error creating HOME_DEVICE table:', err.message);
    else console.log('HOME_DEVICE table ready.');
  });

  db.run(db_access.createSecurityRequestTable, (err) => {
    if (err) console.log('Error creating SECURITY_REQUEST table:', err.message);
    else console.log('SECURITY_REQUEST table ready.');
  });

  db.run(db_access.createLogTable, (err) => {
    if (err) console.log('Error creating LOG table:', err.message);
    else console.log('LOG table ready.');
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
