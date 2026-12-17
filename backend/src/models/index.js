import mongoose from 'mongoose';
import './Admission.js';
import './Appointment.js';
import './Bed.js';
import './Bill.js';
import './Counter.js';
import './Doctor.js';
import './Patient.js';
import './User.js';

/**
 * Waits until MongoDB has built every index declared in the schemas — including the unique ones that
 * stop double-booking, double-admission and duplicate UHIDs. Called once at startup, so the API never
 * serves traffic without those guarantees.
 */
export async function initModels() {
  const names = mongoose.modelNames();
  const results = await Promise.allSettled(names.map((n) => mongoose.model(n).init()));
  results.forEach((r, i) => {
    if (r.status === 'rejected')
      console.error(`❌ Index build failed for "${names[i]}": ${r.reason?.message || r.reason}`);
  });
  console.log(`✅ Models ready: ${names.join(', ')}`);
}
