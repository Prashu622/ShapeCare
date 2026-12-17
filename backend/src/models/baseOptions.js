// Shared schema options: createdAt/updatedAt timestamps, no duplicate "id" virtual,
// and no "__v" in API responses.
export const baseOptions = {
  timestamps: true,
  id: false,
  toJSON: { virtuals: true, versionKey: false },
  toObject: { virtuals: true, versionKey: false },
};
