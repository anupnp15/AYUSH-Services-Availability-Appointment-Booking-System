const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema(
  {
    weekday: { type: Number, min: 0, max: 6, required: true }, // 0=Sun
    slots: [{ type: String }], // "09:00-10:00"
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    specialization: { type: String, required: true },
    centerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Center', required: true },
    availability: [availabilitySchema],
    onLeave: { type: Boolean, default: false },
    leaveDates: [{ type: String }], // YYYY-MM-DD specific leave days
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);
