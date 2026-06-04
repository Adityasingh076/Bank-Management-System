const express = require("express")
const middleware = require("../middleware/auth.middleware")
const accountController = require("../controller/account.controller")
const router = express.Router();

//* POST /api/account/ - Create a new account for the authenticated user */
router.post("/", middleware.authMiddleware , accountController.createAccount)

//* GET /api/account/ - Get account details for the authenticated user */
router.get("/", middleware.authMiddleware , accountController.getAccountDetails)

//* GET /api/account/balance/:id - Get account balance for the authenticated user */
router.get("/balance/:id", middleware.authMiddleware , accountController.getAccountBalance)

module.exports = router;