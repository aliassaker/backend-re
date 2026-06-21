const jwt = require('jsonwebtoken'); // used to create and verify tokens
const bcrypt = require('bcryptjs'); // used to hash and compare passwords
const { db } = require('./db.js'); // the sqlite database connection

// signs a jwt token with the user id and role inside it
// the secret key makes sure nobody can fake a token without knowing it
const signToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { // payload is id and role
    expiresIn: process.env.JWT_EXPIRES_IN, // token expires after this time (from .env)
  });
};

// these are the cookie flags required by the coursework
const COOKIE_OPTIONS = {
  httpOnly: true, // js on the page cant read the cookie, protects from xss
  secure: process.env.NODE_ENV === 'production', // only send over https in production
  sameSite: 'strict', // cookie wont be sent on cross site requests, protects from csrf
  maxAge: 7 * 24 * 60 * 60 * 1000, // how long the cookie lasts, this is 7 days in milliseconds
};

const signUp = (req, res) => {
  const email = req.body.email; // get email from the request body
  const password = req.body.password; // get password from the request body
  const allowedRoles = ['homeowner', 'security', 'tech']; // only these 3 roles are valid
  const role = allowedRoles.includes(req.body.role) ? req.body.role : 'homeowner'; // default to homeowner if role is invalid

  if (!email || !password) { // basic validation, both fields are required
    return res.status(400).send('Please provide email and password.');
  }

  bcrypt.hash(password, 10, (err, hashedPassword) => { // hash the password, 10 is the salt rounds (higher = more secure but slower)
    if (err) {
      console.error(err);
      return res.status(500).send('Error hashing password.');
    }

    const query = `INSERT INTO USER (EMAIL, ROLE, PASSWORD) VALUES ('${email}', '${role}', '${hashedPassword}')`; // store the hashed password not the real one

    db.run(query, function (err) { // db.run is used for insert update delete
      if (err) {
        if (err.message.includes('UNIQUE constraint')) { // this error means the email already exists in the db
          return res.status(400).send('Email already exists.');
        }
        console.error(err);
        return res.status(500).send('Database error.');
      }

      const token = signToken(this.lastID, role); // this.lastID is the id of the row that was just inserted
      res.cookie('token', token, COOKIE_OPTIONS); // put the token in a cookie not in the response body
      return res.status(201).json({ // 201 means something was created
        status: 'success',
        message: 'Registration successful',
        user: { id: this.lastID, email, role }, // send back user info but not the token
      });
    });
  });
};

const login = (req, res) => {
  const email = req.body.email;
  const password = req.body.password;

  if (!email || !password) {
    return res.status(400).send('Please provide email and password.');
  }

  const query = `SELECT * FROM USER WHERE EMAIL='${email}'`; // find the user by email

  db.get(query, (err, row) => { // db.get returns one row, if no user found row is undefined
    if (err) {
      console.log(err);
      return res.status(500).send('Database error');
    }

    if (!row) { // no user found with that email
      return res.status(401).send('Invalid credentials'); // 401 means unauthorized
    }

    bcrypt.compare(password, row.PASSWORD, (err, isMatch) => { // compare the plain text password against the stored hash
      if (err) {
        console.error(err);
        return res.status(500).send('Error verifying password.');
      }

      if (!isMatch) { // password doesnt match
        return res.status(401).send('Invalid credentials');
      }

      const token = signToken(row.ID, row.ROLE); // create a token with this users id and role
      res.cookie('token', token, COOKIE_OPTIONS); // set the cookie

      return res.status(200).json({ // 200 means ok
        message: 'Login successful',
        user: {
          id: row.ID,
          email: row.EMAIL,
          role: row.ROLE,
        },
      });
    });
  });
};

// middleware function, runs before the actual route handler
// reads the token from the cookie and verifies it
const verifyToken = (req, res, next) => {
  const token = req.cookies?.token; // the ?. means if cookies is undefined dont crash, just return undefined

  if (!token) { // no cookie means not logged in
    return res.status(403).send('Access denied: Not logged in'); // 403 means forbidden
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => { // decode and verify the token signature and expiry
    if (err) {
      return res.status(403).send('Invalid or expired token');
    }

    req.user = { id: decoded.id, role: decoded.role }; // attach the user info to the request so the next function can use it
    next(); // call next() to move on to the actual route handler
  });
};

// clears the cookie by setting it to empty with maxAge 0 so it expires immediately
const logout = (req, res) => {
  res.cookie('token', '', { httpOnly: true, sameSite: 'strict', maxAge: 0 });
  return res.status(200).json({ message: 'Logged out successfully' });
};

// each verify function below calls verifyToken first then checks the role
const verifyHomeowner = (req, res, next) => {
  verifyToken(req, res, () => { // run verifyToken first
    if (req.user.role !== 'homeowner') { // if not homeowner block it
      return res.status(403).send('Access denied: Homeowners only');
    }
    next();
  });
};

const verifySecurity = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role !== 'homeowner' && req.user.role !== 'security') { // both homeowner and security can pass
      return res.status(403).send('Access denied: Security or Homeowner role required');
    }
    next();
  });
};

const verifyTech = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role !== 'homeowner' && req.user.role !== 'tech') { // both homeowner and tech can pass
      return res.status(403).send('Access denied: Tech or Homeowner role required');
    }
    next();
  });
};

module.exports = { signToken, signUp, login, logout, verifyToken, verifyHomeowner, verifySecurity, verifyTech }; // export everything so other files can use them
