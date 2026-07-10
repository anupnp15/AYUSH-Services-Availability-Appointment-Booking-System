const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Center = require('../models/Center');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const { auth } = require('../middleware/auth');

function sign(user) {
  const payload = { id: user._id, role: user.role };
  const secret = process.env.JWT_SECRET || 'devsecret';
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ message: 'Email already registered' });
    const user = await User.create({ name, email, password, role });
    const token = sign(user);
    res.status(201).json({ token, user: { id: user._id, name, email, role: user.role } });
  } catch (e) {
    next(e);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    const ok = await user.comparePassword(password);
    if (!ok) return res.status(400).json({ message: 'Invalid credentials' });
    const token = sign(user);
    res.json({ token, user: { id: user._id, name: user.name, email, role: user.role } });
  } catch (e) {
    next(e);
  }
});

router.get('/me', auth(true), async (req, res) => {
  const user = await User.findById(req.user.id);
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role });
});

module.exports = router;

// delete own account (any role)
router.delete('/me', auth(true), async (req, res, next) => {
  try {
    const id = req.user.id;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'Not found' });
    await Appointment.deleteMany({ userId: id });
    if (user.role === 'center') {
      const centers = await Center.find({ owner: id }).select('_id');
      const cids = centers.map((c) => c._id);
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
