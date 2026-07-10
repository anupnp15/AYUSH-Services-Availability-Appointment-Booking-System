const router = require('express').Router();
const Service = require('../models/Service');
const { auth, authorize } = require('../middleware/auth');

router.post('/', auth(true), authorize('center', 'admin'), async (req, res, next) => {
  try {
    const { serviceName, category } = req.body;
    const s = await Service.create({ serviceName, category });
    res.status(201).json(s);
  } catch (e) {
    next(e);
  }
});

router.get('/', async (_req, res, next) => {
  try {
    const all = await Service.find();
    res.json(all);
  } catch (e) {
    next(e);
  }
});

module.exports = router;

