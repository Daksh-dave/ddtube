const healthcheck = require("../controllers/healthcheck.controller")

const Router = require("express").Router
const router = Router()

router.route("/healthcheck").get(healthcheck)

module.exports = router

