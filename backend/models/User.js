const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")

const UserSchema = new mongoose.Schema({
  username:   { type: String, required: true, unique: true, trim: true },
  email:      { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:   { type: String, required: true },
  role:       { type: String, enum: ["admin", "student"], default: "student" },
  // Student-specific
  studentId:  { type: String, default: "" },
  department: { type: String, default: "" },
  // Admin-specific
  adminCode:  { type: String, default: "" }, // stored hashed for reference
  createdAt:  { type: Date, default: Date.now },
})

UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next()
  this.password = await bcrypt.hash(this.password, 10)
  next()
})

UserSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password)
}

module.exports = mongoose.model("User", UserSchema)
