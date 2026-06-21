const bcrypt = require('bcryptjs');
const { db } = require('./db.js');

const retrieveAllUsers = (req, res) => {
  const query = `SELECT ID, EMAIL, ROLE FROM USER`;

  db.all(query, (err, rows) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: 'Error retrieving users' });
    }
    return res.status(200).json({
      status: 'success',
      message: 'Users retrieved successfully',
      results: rows.length,
      data: rows,
    });
  });
};

const createUser = (req, res) => {
  const { email, role, password } = req.body;
  const allowedRoles = ['homeowner', 'security', 'tech'];

  if (!email || !role || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ message: `Role must be one of: ${allowedRoles.join(', ')}` });
  }

  bcrypt.hash(password, 10, (err, hashedPassword) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error hashing password.');
    }

    const query = `INSERT INTO USER (EMAIL, ROLE, PASSWORD) VALUES ('${email}', '${role}', '${hashedPassword}')`;

    db.run(query, function (err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint')) {
          return res.status(400).send('Email already exists.');
        }
        console.error(err);
        return res.status(500).send('Database error.');
      }

      return res.status(201).json({
        status: 'success',
        message: 'User created successfully',
        data: { id: this.lastID, email, role },
      });
    });
  });
};

module.exports = { createUser, retrieveAllUsers };
