const router = require('express').Router();
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Center = require('../models/Center');
const { auth, authorize } = require('../middleware/auth');

router.post('/book', auth(true), authorize('user', 'center', 'admin'), async (req, res, next) => {
  try {
    const { centerId, doctorId, date, timeSlot } = req.body;
    const doc = await Doctor.findById(doctorId);
    if (!doc) return res.status(404).json({ message: 'Doctor not found' });
    if (doc.onLeave) return res.status(409).json({ message: 'Doctor on leave' });
    if (Array.isArray(doc.leaveDates) && doc.leaveDates.includes(String(date))) {
      return res.status(409).json({ message: 'Doctor on leave that day' });
    }
    // naive slot conflict check
    const conflict = await Appointment.findOne({ doctorId, date, timeSlot, status: 'booked' });
    if (conflict) return res.status(409).json({ message: 'Time slot already booked' });
    const appt = await Appointment.create({
      userId: req.user.id,
      centerId,
      doctorId,
      date,
      timeSlot,
    });
    res.status(201).json(appt);
  } catch (e) {
    next(e);
  }
});

router.get('/my', auth(true), authorize('user', 'center', 'admin'), async (req, res, next) => {
  try {
    const filter = { userId: req.user.id };
    const appts = await Appointment.find(filter)
      .populate('centerId')
      .populate('doctorId');
    res.json(appts);
  } catch (e) {
    next(e);
  }
});

router.put('/:id/cancel', auth(true), authorize('user', 'center', 'admin'), async (req, res, next) => {
  try {
    const appt = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled' },
      { new: true }
    );
    if (!appt) return res.status(404).json({ message: 'Not found' });
    res.json(appt);
  } catch (e) {
    next(e);
  }
});

// public endpoint to fetch booked time slots for a doctor on a date
router.get('/booked', async (req, res, next) => {
  try {
    const { doctorId, date } = req.query;
    if (!doctorId || !date) return res.status(400).json({ message: 'doctorId and date are required' });
    const items = await Appointment.find({ doctorId, date, status: 'booked' }).select('timeSlot');
    const slots = items.map((i) => i.timeSlot);
    res.json({ doctorId, date, slots });
  } catch (e) {
    next(e);
  }
});

router.get('/center', auth(true), authorize('center', 'admin'), async (req, res, next) => {
  try {
    let centerIds;
    if (req.user.role === 'center') {
      const centers = await Center.find({ owner: req.user.id }).select('_id');
      centerIds = centers.map((c) => c._id);
    }
    const filter = req.user.role === 'admin' ? {} : { centerId: { $in: centerIds } };
    const appts = await Appointment.find(filter).populate('centerId').populate('doctorId').populate('userId');
    res.json(appts);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
