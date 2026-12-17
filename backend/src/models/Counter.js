import mongoose from 'mongoose';

// One tiny document per sequence, e.g. { _id: 'uhid-2026', seq: 17 }.
const counterSchema = new mongoose.Schema({
  _id: { type: String },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

/**
 * Returns the next number of a named sequence: 1, 2, 3, ...
 * findOneAndUpdate + $inc is a single atomic operation inside MongoDB, so two patients
 * registering at the same instant can never receive the same number.
 */
export async function nextSequence(name) {
  const doc = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return doc.seq;
}

export default Counter;
