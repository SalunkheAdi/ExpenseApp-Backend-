const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: { type: String, required: false },
    adminEmail: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    membersEmail: [String],
    thumbnail: { type: String, required: false },
    paymentStatus: {
        amount: Number,
        currency: String,
        date: Date,
        isPaid: Boolean
    },
    isSettled: {
        type: Boolean,
        default: false
    },
    lastSettledAt: {
        type: Date,
        default: null
    }

});


module.exports = mongoose.model('Group', groupSchema);