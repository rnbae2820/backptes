import mongoose from 'mongoose';

const petSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    type: {
        type: String,
        required: true,
        enum: ['perro', 'gato', 'ave', 'conejo', 'otro']
    },
    breed: {
        type: String,
        trim: true
    },
    age: {
        type: Number,
        min: 0
    },
    color: {
        type: String,
        trim: true
    },
    size: {
        type: String,
        enum: ['pequeño', 'mediano', 'grande'],
        required: true
    },
    gender: {
        type: String,
        enum: ['macho', 'hembra'],
        required: true
    },
    distinguishingMarks: [{
        type: String,
        trim: true
    }],
    lastSeen: {
        address: String,
        coordinates: {
            lat: Number,
            lng: Number
        },
        date: Date
    },
    status: {
        type: String,
        enum: ['perdido', 'encontrado', 'devuelto', 'en_casa'],
        default: 'en_casa'
    },
    photos: [{
        type: String
    }],
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    isPublished: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Create indexes
petSchema.index({ ownerId: 1 });
petSchema.index({ status: 1 });
petSchema.index({ type: 1 });
petSchema.index({ 'lastSeen.coordinates': '2dsphere' });

export default mongoose.model('Pet', petSchema);