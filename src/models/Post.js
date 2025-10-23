import mongoose from 'mongoose';

const postSchema = new mongoose.Schema({
    petId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pet',
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['perdido', 'encontrado', 'adopcion'],
        required: true
    },
    status: {
        type: String,
        enum: ['activo', 'resuelto', 'archivado'],
        default: 'activo'
    },
    reward: {
        type: Number,
        min: 0,
        default: 0
    },
    contactInfo: {
        phone: String,
        email: String,
        other: String
    },
    views: {
        type: Number,
        default: 0
    },
    isUrgent: {
        type: Boolean,
        default: false
    },
    expiresAt: {
        type: Date
    }
}, {
    timestamps: true
});

// Create indexes
postSchema.index({ petId: 1 });
postSchema.index({ userId: 1 });
postSchema.index({ type: 1, status: 1 });
postSchema.index({ createdAt: -1 });
postSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Post', postSchema);