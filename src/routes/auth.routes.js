const express = require('express');
const authcontroller = require('../controller/auth.controller')

const router = express.Router();

/* /api/auth/register*/
router.post("/register", authcontroller.register)
/*/api/auth/login */
router.post("/login",authcontroller.login)

// /api/auth/logout
router.post("/logout", authcontroller.logout)



module.exports = router;