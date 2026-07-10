const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    serviceName: { type: String, required: true },
    category: {
      type: String,
      enum: ['Ayurveda', 'Yoga', 'Siddha', 'Unani', 'Homeopathy'],
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Service', serviceSchema);

