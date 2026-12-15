import mongoose from "mongoose";
import bcrypt from "bcrypt";

const userSchema = new mongoose.Schema({
	name: {
		type: String,
		required: true,
		trim: true,
	},
	email: {
		type: String,
		required: true,
		unique: true,
		lowercase: true,
		trim: true,
		immutable: true,
	},
	password: {
		type: String,
		required: false,
		minlength: 8,
	},
	isVerified: {
		type: Boolean,
		default: false,
	},
	googleId: String,
	OTPcode: String,
	OTPexpiry: Date,
	OTPlastSendAt: Date,
	resetPasswordToken: String,
	resetPasswordExpires: Date,
	resetPasswordlastSendAt: Date,
}, 
{
	timestamps: true,
})

userSchema.pre("save", async function () {
	if (!this.isModified("password") || !this.password)
		return;
	const salt = await bcrypt.genSalt(10);
	this.password = await bcrypt.hash(this.password, salt);
})

userSchema.methods.comparePassword = async function (inputPassword) {
	if (!this.password || !inputPassword) return false;
	return await bcrypt.compare(inputPassword, this.password);
}

userSchema.methods.compareOTP = async function (inputCode) {
	if (!this.OTPcode || !inputCode) return false;
	return await bcrypt.compare(inputCode, this.OTPcode);
}
const User = mongoose.model("User", userSchema);
export default User;
