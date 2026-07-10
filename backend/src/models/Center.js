const mongoose = require('mongoose');

const centerSchema = new mongoose.Schema(
  {
    centerName: { type: String, required: true, text: true },
    address: { type: String, required: true },
    category: {
      type: String,
      enum: ['Ayurveda', 'Yoga', 'Siddha', 'Unani', 'Homeopathy'],
      required: true,
    },
    location: {
      city: String,
      state: String,
      pincode: String,
    },
    geo: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], index: '2dsphere' }, // [lng, lat]
    },
    services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    verified: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

centerSchema.index({ 'location.city': 'text', 'location.state': 'text', centerName: 'text' });

module.exports = mongoose.model('Center', centerSchema);
