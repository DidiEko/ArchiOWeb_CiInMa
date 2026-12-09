import mongoose from 'mongoose';

const { Schema } = mongoose;

const roundResultSchema = new Schema(
    {
        miniGame: {
            type: Schema.Types.ObjectId,
            ref: 'MiniGame',
            required: true
        },
        scores: [{
            _id: false,
            player: {
                type: Schema.Types.ObjectId,
                ref: 'User',
                required: true
            },
            points: {
                type: Number,
                required: true,
                min: 0,
                validate: Number.isSafeInteger
            }
        }]
    },
    { _id: false }
);

const gameSchema = new Schema(
    {
        createdBy: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        players: [{
            type: Schema.Types.ObjectId,
            ref: 'User'
        }],
        miniGames: [{
            type: Schema.Types.ObjectId,
            ref: 'MiniGame'
        }],
        // Réglages choisis par le créateur, figés pour toute la partie.
        settings: {
            rounds: {
                type: Number,
                min: 1,
                max: 5,
                default: 1,
                validate: Number.isInteger
            },
            roundSeconds: {
                type: Number,
                min: 20,
                max: 60,
                default: 30,
                validate: Number.isInteger
            },
            board: {
                width: {
                    type: Number,
                    min: 6,
                    max: 20,
                    default: 10,
                    validate: Number.isInteger
                },
                height: {
                    type: Number,
                    min: 6,
                    max: 20,
                    default: 14,
                    validate: Number.isInteger
                }
            }
        },
        results: {
            type: [roundResultSchema],
            default: []
        },
        status: {
            type: String,
            enum: ['waiting', 'in_progress', 'finished'],
            default: 'waiting'
        }
    },
    { timestamps: true }
);

export default mongoose.model('Game', gameSchema);