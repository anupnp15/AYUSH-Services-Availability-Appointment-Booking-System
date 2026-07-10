const router = require('express').Router();
const User = require('../models/User');
const Center = require('../models/Center');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const { auth, authorize } = require('../middleware/auth');

router.get('/', auth(true), authorize('admin'), async (_req, res, next) => {
  try {
    const users = await User.find({}).select('name email role createdAt updatedAt');
    res.json(users);
  } catch (e) {
    next(e);
  }
});

// Admin: delete a user and cascading related data
router.delete('/:id', auth(true), authorize('admin'), async (req, res, next) => {
  try {
    const id = req.params.id;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'Not found' });
    // delete user appointments
    await Appointment.deleteMany({ userId: id });
    // if center owner, delete their centers and related data
    if (user.role === 'center') {
      const centers = await Center.find({ owner: id }).select('_id');
      const cids = centers.map(c => c._id);
      if (cids.length) {
        await Doctor.deleteMany({ centerId: { $in: cids } });
        await Appointment.deleteMany({ centerId: { $in: cids } });
        await Center.deleteMany({ _id: { $in: cids } });
      }
    }
    await User.findByIdAndDelete(id);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
