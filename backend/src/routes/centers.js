const router = require('express').Router();
const Center = require('../models/Center');
const Service = require('../models/Service');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const { auth, authorize } = require('../middleware/auth');

router.post('/', auth(true), authorize('center', 'admin'), async (req, res, next) => {
  try {
    const { centerName, address, location, geo, services, verified, category } = req.body;
    const center = await Center.create({
      centerName,
      address,
      category,
      location,
      geo,
      services,
      verified: verified ?? false,
      owner: req.user.id,
    });
    res.status(201).json(center);
  } catch (e) {
    next(e);
  }
});

// Admin: list unverified centers
router.get('/unverified', auth(true), authorize('admin'), async (_req, res, next) => {
  try {
    const centers = await Center.find({ verified: { $ne: true } }).select('_id centerName category location verified');
    res.json(centers);
  } catch (e) {
    next(e);
  }
});

// Admin: list all centers with owner
router.get('/all', auth(true), authorize('admin'), async (_req, res, next) => {
  try {
    const centers = await Center.find({}).populate('owner', 'name email role').populate('services');
    res.json(centers);
  } catch (e) {
    next(e);
  }
});

router.get('/mine', auth(true), authorize('center', 'admin'), async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { owner: req.user.id };
    const centers = await Center.find(filter).populate('services');
    res.json(centers);
  } catch (e) {
    next(e);
  }
});

router.get('/', async (_req, res, next) => {
  try {
    const centers = await Center.find({ verified: true, disabled: { $ne: true } }).populate('services');
    res.json(centers);
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const center = await Center.findById(req.params.id).populate('services');
    if (!center) return res.status(404).json({ message: 'Not found' });
    const doctors = await Doctor.find({ centerId: center._id });
    res.json({ center, doctors });
  } catch (e) {
    next(e);
  }
});

router.put('/:id', auth(true), authorize('center', 'admin'), async (req, res, next) => {
  try {
    const updates = req.body;
    const center = await Center.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!center) return res.status(404).json({ message: 'Not found' });
    res.json(center);
  } catch (e) {
    next(e);
  }
});

// Admin: delete a center and cascading related data
router.delete('/:id', auth(true), authorize('admin'), async (req, res, next) => {
  try {
    const id = req.params.id;
    const center = await Center.findById(id);
    if (!center) return res.status(404).json({ message: 'Not found' });
    await Doctor.deleteMany({ centerId: id });
    await Appointment.deleteMany({ centerId: id });
    await Center.findByIdAndDelete(id);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const { q, category, lat, lng, radiusKm, today } = req.query;
    const filter = { verified: true, disabled: { $ne: true } };
    if (q) {
      filter.$text = { $search: q };
    }
    if (category) {
      filter.category = category;
    }
    if (lat && lng) {
      const radiusMeters = (Number(radiusKm) || 10) * 1000;
      filter.geo = {
        $near: {
          $geometry: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
          $maxDistance: radiusMeters,
        },
      };
    }
    let centers = await Center.find(filter).populate('services');
    if (today === 'true' || today === true) {
      const weekday = new Date().getDay();
      const ids = centers.map((c) => c._id);
      const docs = await Doctor.find({
        centerId: { $in: ids },
        'availability.weekday': weekday,
        $or: [{ onLeave: { $exists: false } }, { onLeave: false }],
      }).select('centerId');
      const allowed = new Set(docs.map((d) => String(d.centerId)));
      centers = centers.filter((c) => allowed.has(String(c._id)));
    }
    res.json(centers);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
