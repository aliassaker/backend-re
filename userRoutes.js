const express = require('express');
const { createUser, retrieveAllUsers } = require('./userController.js');
const { verifyHomeowner } = require('./authController.js');

const userRouter = express.Router();

userRouter.use(verifyHomeowner);

userRouter.route('/')
  .get(retrieveAllUsers)   // homeowner views all users
  .post(createUser);       // homeowner creates a new user

module.exports = userRouter;
