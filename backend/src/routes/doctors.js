const router = require('express').Router();
const Doctor = require('../models/Doctor');
const Center = require('../models/Center');
const { auth, authorize } = require('../middleware/auth');

router.post('/', auth(true), authorize('center', 'admin'), async (req, res, next) => {
  try {
    const { name, specialization, centerId, availability = [] } = req.body;
    // ensure ownership if center role
    if (req.user.role === 'center') {
      const center = await Center.findOne({ _id: centerId, owner: req.user.id });
      if (!center) return res.status(403).json({ message: 'Not your center' });
    }
    const doc = await Doctor.create({ name, specialization, centerId, availability });
    res.status(201).json(doc);
  } catch (e) {
    next(e);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { centerId } = req.query;
    const filter = centerId ? { centerId } : {};
    const items = await Doctor.find(filter);
    res.json(items);
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const doc = await Doctor.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (e) {
    next(e);
  }
});

router.put('/:id', auth(true), authorize('center', 'admin'), async (req, res, next) => {
  try {
    const updates = req.body;
    // verify ownership for center role
    if (req.user.role === 'center') {
      const doc = await Doctor.findById(req.params.id);
      if (!doc) return res.status(404).json({ message: 'Not found' });
      const center = await Center.findOne({ _id: doc.centerId, owner: req.user.id });
      if (!center) return res.status(403).json({ message: 'Not your center' });
    }
    const updated = await Doctor.findByIdAndUpdate(req.params.id, updates, { new: true });
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

module.exports = router;

// add a specific leave date for a doctor
router.post('/:id/leave', auth(true), authorize('center', 'admin'), async (req, res, next) => {
  try {
    const { date } = req.body;
    if (!date) return res.status(400).json({ message: 'date is required (YYYY-MM-DD)' });
    const doc = await Doctor.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    if (req.user.role === 'center') {
      const center = await Center.findOne({ _id: doc.centerId, owner: req.user.id });
      if (!center) return res.status(403).json({ message: 'Not your center' });
    }
    const set = new Set(doc.leaveDates || []);
    set.add(String(date));
    doc.leaveDates = Array.from(set);
    await doc.save();
    res.json(doc);
  } catch (e) {
    next(e);
  }
});

// remove a specific leave date
router.delete('/:id/leave', auth(true), authorize('center', 'admin'), async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: 'date is required (YYYY-MM-DD)' });
    const doc = await Doctor.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    if (req.user.role === 'center') {
      const center = await Center.findOne({ _id: doc.centerId, owner: req.user.id });
      if (!center) return res.status(403).json({ message: 'Not your center' });
    }
    doc.leaveDates = (doc.leaveDates || []).filter((d) => d !== String(date));
    await doc.save();
    res.json(doc);
  } catch (e) {
    next(e);
  }
});
