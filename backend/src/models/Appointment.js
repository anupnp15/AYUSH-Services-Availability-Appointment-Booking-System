const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    centerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Center', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: String, required: true }, // ISO date string YYYY-MM-DD
    timeSlot: { type: String, required: true }, // "09:00-10:00"
    status: { type: String, enum: ['booked', 'cancelled'], default: 'booked' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Appointment', appointmentSchema);

