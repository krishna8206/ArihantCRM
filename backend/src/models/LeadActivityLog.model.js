const mongoose = require('mongoose');

const leadActivityLogSchema = new mongoose.Schema(
  {
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      required: true,
      index: true,
    },
    activityType: {
      type: String,
      enum: [
        'CREATED',
        'STAGE_CHANGED',
        'CATEGORY_CHANGED',
        'FIRST_RESPONSE',
        'FOLLOW_UP_ADDED',
        'COMMUNICATION',
        'ORDER_CREATED',
        'UPDATED',
      ],
      required: true,
    },
    fromStage: {
      type: String,
      default: null,
    },
    toStage: {
      type: String,
      default: null,
    },
    durationInPreviousStageMinutes: {
      type: Number,
      default: 0,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LeadActivityLog', leadActivityLogSchema);
