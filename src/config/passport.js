import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import User from "../models/user.js";
import { Strategy as GoogleStrategy } from "passport-google-oauth2";

passport.use(
	new LocalStrategy(
		{
			usernameField: "email"
		},
		async (email, password, done) => {
			try {
				const user = await User.findOne({ email });
				if (!user) {
					return done(null, false, {
						message: 'Invalid email or password!',
					})
				}
				if (!user.password) {
					return done(null, false, {
						message: "This account was created with Google. Use 'Continue with Google', or set a password with 'Forgot password'.",
					});
				}
				const isMatchPass = await user.comparePassword(password);

				if (!isMatchPass) {
					return done(null, false, {
						message: 'Invalid email or password!',
					})
				}
				return done(null, user);
			} catch (error) {
				return done(error);
			}
		}
	)
)

passport.use(
	new GoogleStrategy(
		{
			clientID: process.env.CLIENT_GOOGLE_ID,
			clientSecret: process.env.CLIENT_GOOGLE_SECRET,
			callbackURL: process.env.GOOGLE_CALLBACK_URL || "https://email-reminder-app-production.up.railway.app/auth/google/callback",
		},
		async (accessToken, refreshToken, profile, done) => {
			try {
				const email = profile.emails?.[0]?.value?.toLowerCase();
				if (!email)
					return done(null, false, { message: "No email returned by Google" });

				const emailVerified = profile.email_verified ?? profile._json?.email_verified;

				let user = await User.findOne({ googleId: profile.id });
				if (user)
					return done(null, user);

				user = await User.findOne({ email });
				if (user) {
					if (!emailVerified)
						return done(null, false, { message: "Google email is not verified" });
					user.googleId = profile.id;
					user.isVerified = true;
					await user.save();
					return done(null, user);
				}

				const newUser = await User.create({
					googleId: profile.id,
					name: profile.displayName,
					email,
					isVerified: true,
				});
				return done(null, newUser);
			} catch (error) {
				return done(error, null);
			}
		}
	)
)

passport.serializeUser((user, done) => {
	done(null, user.id);
})

passport.deserializeUser(async (id, done) => {
	try {
		const user = await User.findById(id);
		done(null, user);
	} catch (error) {
		done(error);
	}
})

export default passport;