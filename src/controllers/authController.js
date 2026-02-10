// const usersDao = require('../dao/userDao');
// const bcrypt = require('bcryptjs');
// const jwt = require('jsonwebtoken');
// const { OAuth2Client } = require('google-auth-library');
// const emailService = require('../services/emailService');
// const { validationResult } = require('express-validator');
// const { ADMIN_ROLE, VIEWER_ROLE } = require('../utility/userRoles');



// const generateAccessToken = (user) =>
//   jwt.sign(
//     { userId: user._id, name: user.name, email: user.email, role: user.role || VIEWER_ROLE },
//     process.env.JWT_SECRET,
//     { expiresIn: "1h" } // change to "1m" for testing
//   );

// const generateRefreshToken = (user) =>
//   jwt.sign(
//     { email: user.email },
//     process.env.REFRESH_SECRET,
//     { expiresIn: "7d" }
//   );



// const authController = {


//   login: async (request, response) => {
//     try {
//       const errors = validationResult(request);
//       const { email, password } = request.body;

//       if (!errors.isEmpty()) {
//         return response.status(400).json({ errors: errors.array() });
//       }

//       const user = await usersDao.findByEmail(email);
//       // Ensure user object handles missing properties gracefully if user is null
//       if (!user) {
//         return response.status(401).json({ error: "Invalid credentials" });
//       }

//       user.role = user.role ? user.role : ADMIN_ROLE;
//       user.adminId = user.adminId ? user.adminId : user._id;

//       if (user.googleId && !user.password) {
//         return response.status(403).json({ error: "Please login using Google" });
//       }

//       const isPasswordMatch = await bcrypt.compare(password, user.password);

//       if (!isPasswordMatch) {
//         return response.status(401).json({ error: "Invalid credentials" });
//       }

//       const accessToken = generateAccessToken(user);
//       const refreshToken = generateRefreshToken(user);

//       response
//         .cookie("jwtToken", accessToken, {
//           httpOnly: true,
//           secure: false, // Set to true in production
//           sameSite: "strict",
//           maxAge: 60 * 60 * 1000
//         })
//         .cookie("refreshToken", refreshToken, {
//           httpOnly: true,
//           secure: false, // Set to true in production
//           sameSite: "strict",
//           maxAge: 7 * 24 * 60 * 60 * 1000
//         });

//       return response.status(200).json({
//         message: "Login successful",
//         user
//       });
//     } catch (error) {
//       console.error("Login error:", error);
//       return response.status(500).json({ message: "Internal server error", error: error.message });
//     }
//   },


//   register: async (request, response) => {
//     try {
//       const { name, email, password } = request.body;

//       if (!name || !email || !password) {
//         return response.status(400).json({ error: "All fields are required" });
//       }

//       const userExists = await usersDao.findByEmail(email);

//       if (userExists) {
//         return response.status(409).json({ error: "User already exists" });
//       }

//       const salt = await bcrypt.genSalt(10);
//       const hashedPassword = await bcrypt.hash(password, salt);

//       const newUser = await usersDao.create({
//         name,
//         email,
//         password: hashedPassword
//       });

//       return response.status(201).json({
//         message: "User registered successfully",
//         user: {
//           id: newUser._id,
//           name: newUser.name,
//           email: newUser.email
//         }
//       });
//     } catch (error) {
//       console.error("Register error:", error);
//       return response.status(500).json({ message: "Internal server error", error: error.message });
//     }
//   },


//   isUserLoggedIn: async (req, res) => {
//     try {
//       const accessToken = req.cookies?.jwtToken;


//       if (accessToken) {
//         try {
//           const decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
//           return res.status(200).json({
//             user: {
//               id: decoded.userId,
//               name: decoded.name,
//               email: decoded.email
//             }
//           });
//         } catch (err) {
//           // access token expired → try refresh token
//         }
//       }


//       const refreshToken = req.cookies?.refreshToken;
//       if (!refreshToken) {
//         return res.status(401).json({ message: "Not authenticated" });
//       }

//       const decodedRefresh = jwt.verify(
//         refreshToken,
//         process.env.REFRESH_SECRET
//       );

//       const user = await usersDao.findByEmail(decodedRefresh.email);

//       if (!user) {
//         return res.status(401).json({ message: "User not found" });
//       }


//       const newAccessToken = generateAccessToken(user);

//       res.cookie("jwtToken", newAccessToken, {
//         httpOnly: true,
//         secure: false,
//         sameSite: "strict",
//         maxAge: 60 * 60 * 1000
//       });

//       return res.status(200).json({
//         user: {
//           id: user._id,
//           name: user.name,
//           email: user.email
//         }
//       });

//     } catch (error) {
//       console.error("isUserLoggedIn error:", error);
//       return res.status(401).json({ message: "Session expired" });
//     }
//   },


//   logout: async (req, res) => {
//     try {
//       res
//         .clearCookie("jwtToken")
//         .clearCookie("refreshToken");

//       return res.json({ message: "Logout successful" });
//     } catch (error) {
//       console.error(error);
//       return res.status(500).json({ message: "Logout failed" });
//     }
//   },


//   googleSso: async (req, res) => {
//     try {
//       const { idToken, mode } = req.body; // mode: 'login' | 'register'

//       if (!idToken) {
//         return res.status(401).json({ message: "Invalid Google request" });
//       }

//       const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

//       const googleResponse = await client.verifyIdToken({
//         idToken,
//         audience: process.env.GOOGLE_CLIENT_ID
//       });

//       const payload = googleResponse.getPayload();
//       const { sub: googleId, name, email } = payload;

//       let user = await usersDao.findByEmail(email);

//       // Handle specifics based on mode
//       if (mode === 'login') {
//         if (!user) {
//           return res.status(404).json({ message: "User does not exist. Please register first." });
//         }
//       } else if (mode === 'register') {
//         if (user) {
//           return res.status(409).json({ message: "User already registered. Please login." });
//         }
//         // Create user if registering
//         user = await usersDao.create({ name, email, googleId });
//       } else {
//         // Fallback or legacy SSO (Auto-register)
//         if (!user) {
//           user = await usersDao.create({ name, email, googleId });
//         }
//       }

//       const accessToken = generateAccessToken(user);
//       const refreshToken = generateRefreshToken(user);

//       res
//         .cookie("jwtToken", accessToken, {
//           httpOnly: true,
//           secure: false,
//           sameSite: "strict",
//           maxAge: 60 * 60 * 1000
//         })
//         .cookie("refreshToken", refreshToken, {
//           httpOnly: true,
//           secure: false,
//           sameSite: "strict",
//           maxAge: 7 * 24 * 60 * 60 * 1000
//         });

//       return res.status(200).json({
//         message: "Google login successful",
//         user
//       });

//     } catch (error) {
//       console.error(error);
//       return res.status(500).json({ message: "Internal server error" });
//     }
//   },


//   resetPassword: async (req, res) => {
//     try {
//       const { email } = req.body;

//       if (!email) {
//         return res.status(400).json({ msg: "Email is required" });
//       }

//       const user = await usersDao.findByEmail(email);

//       if (!user) {
//         return res.status(404).json({ msg: "User not found" });
//       }

//       const now = Date.now();

//       if (
//         user.resetPasswordLastRequestedAt &&
//         now - user.resetPasswordLastRequestedAt.getTime() < 2 * 60 * 1000
//       ) {
//         return res.status(429).json({
//           msg: "Please wait 2 minutes before requesting again"
//         });
//       }

//       const otp = Math.floor(100000 + Math.random() * 900000).toString();

//       user.resetOtp = otp;
//       user.resetOtpExpiry = now + 10 * 60 * 1000;
//       user.resetPasswordLastRequestedAt = now;

//       await user.save();

//       res.status(200).json({ msg: "OTP sent to email" });

//       emailService
//         .send(email, "Password Reset OTP", `Your OTP is ${otp}`)
//         .catch(console.error);

//     } catch (error) {
//       console.error(error);
//       return res.status(500).json({ msg: "Internal server error" });
//     }
//   },


//   changePassword: async (request, response) => {
//     try {
//       const errors = validationResult(request);

//       if (!errors.isEmpty()) {
//         return response.status(400).json({ errors: errors.array() });
//       }

//       const { email, otp, newPassword } = request.body;

//       const user = await usersDao.findByEmail(email);

//       if (!user) {
//         return response.status(404).json({ msg: "User not found" });
//       }

//       if (
//         user.resetOtp !== otp ||
//         user.resetOtpExpiry < Date.now()
//       ) {
//         return response.status(400).json({ msg: "Invalid or expired OTP" });
//       }

//       const salt = await bcrypt.genSalt(10);
//       const hashedPassword = await bcrypt.hash(newPassword, salt);

//       user.password = hashedPassword;
//       user.resetOtp = undefined;
//       user.resetOtpExpiry = undefined;

//       await user.save();

//       return response.status(200).json({
//         msg: "Password updated successfully"
//       });

//     } catch (error) {
//       console.error("Change password error:", error);
//       return response.status(500).json({ msg: "Internal server error" });
//     }
//   }

// };

// module.exports = authController;

const usersDao = require('../dao/userDao');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const emailService = require('../services/emailService');
const { validationResult } = require('express-validator');
const { ADMIN_ROLE, VIEWER_ROLE } = require('../utility/userRoles');

/* ================= TOKEN HELPERS ================= */

const generateAccessToken = (user) =>
  jwt.sign(
    {
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role || VIEWER_ROLE
    },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

const generateRefreshToken = (user) =>
  jwt.sign(
    { email: user.email },
    process.env.REFRESH_SECRET,
    { expiresIn: '7d' }
  );

/* ================= CONTROLLER ================= */

const authController = {

  /* ========= LOGIN ========= */
  login: async (req, res) => {
    try {
      const errors = validationResult(req);
      const { email, password } = req.body;

      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const user = await usersDao.findByEmail(email);

      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      if (user.googleId && !user.password) {
        return res.status(403).json({ error: "Please login using Google" });
      }

      const isPasswordMatch = await bcrypt.compare(password, user.password);

      if (!isPasswordMatch) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // ✅ IMAGE LOGIC (CORRECT PLACE)
      user.role = user.role ? user.role : ADMIN_ROLE;
      user.adminId = user.adminId ? user.adminId : user._id;

      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      res
        .cookie("jwtToken", accessToken, {
          httpOnly: true,
          secure: false,
          sameSite: "strict",
          maxAge: 60 * 60 * 1000
        })
        .cookie("refreshToken", refreshToken, {
          httpOnly: true,
          secure: false,
          sameSite: "strict",
          maxAge: 7 * 24 * 60 * 60 * 1000
        });

      return res.status(200).json({
        message: "Login successful",
        user
      });

    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  /* ========= REGISTER ========= */
  register: async (req, res) => {
    try {
      const { name, email, password } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ error: "All fields are required" });
      }

      const userExists = await usersDao.findByEmail(email);

      if (userExists) {
        return res.status(409).json({ error: "User already exists" });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const newUser = await usersDao.create({
        name,
        email,
        password: hashedPassword,
        role: VIEWER_ROLE
      });

      return res.status(201).json({
        message: "User registered successfully",
        user: {
          id: newUser._id,
          name: newUser.name,
          email: newUser.email
        }
      });

    } catch (error) {
      console.error("Register error:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  /* ========= CHECK LOGIN ========= */
  isUserLoggedIn: async (req, res) => {
    try {
      const accessToken = req.cookies?.jwtToken;

      if (accessToken) {
        try {
          const decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
          return res.status(200).json({
            user: {
              id: decoded.userId,
              name: decoded.name,
              email: decoded.email,
              role: decoded.role
            }
          });
        } catch (err) {}
      }

      const refreshToken = req.cookies?.refreshToken;
      if (!refreshToken) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const decodedRefresh = jwt.verify(
        refreshToken,
        process.env.REFRESH_SECRET
      );

      const user = await usersDao.findByEmail(decodedRefresh.email);

      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      const newAccessToken = generateAccessToken(user);

      res.cookie("jwtToken", newAccessToken, {
        httpOnly: true,
        secure: false,
        sameSite: "strict",
        maxAge: 60 * 60 * 1000
      });

      return res.status(200).json({
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      });

    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: "Session expired" });
    }
  },

  /* ========= LOGOUT ========= */
  logout: async (req, res) => {
    res
      .clearCookie("jwtToken")
      .clearCookie("refreshToken");

    return res.json({ message: "Logout successful" });
  },

  /* ========= GOOGLE SSO ========= */
  googleSso: async (req, res) => {
    try {
      const { idToken, mode } = req.body;
      const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

      const ticket = await client.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID
      });

      const { sub: googleId, name, email } = ticket.getPayload();

      let user = await usersDao.findByEmail(email);

      if (mode === "login" && !user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (mode === "register" && user) {
        return res.status(409).json({ message: "User already exists" });
      }

      if (!user) {
        user = await usersDao.create({ name, email, googleId, role: VIEWER_ROLE });
      }

      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      res
        .cookie("jwtToken", accessToken, { httpOnly: true })
        .cookie("refreshToken", refreshToken, { httpOnly: true });

      return res.json({ message: "Google login successful", user });

    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Google login failed" });
    }
  },

  /* ========= RESET PASSWORD ========= */
  resetPassword: async (req, res) => {
    try {
      const { email } = req.body;
      const user = await usersDao.findByEmail(email);

      if (!user) {
        return res.status(404).json({ msg: "User not found" });
      }

      const otp = Math.floor(100000 + Math.random() * 900000).toString();

      user.resetOtp = otp;
      user.resetOtpExpiry = Date.now() + 10 * 60 * 1000;

      await user.save();

      emailService.send(email, "Password Reset OTP", `Your OTP is ${otp}`);

      return res.json({ msg: "OTP sent to email" });

    } catch (error) {
      console.error(error);
      return res.status(500).json({ msg: "Internal server error" });
    }
  },

  /* ========= CHANGE PASSWORD ========= */
  changePassword: async (req, res) => {
    try {
      const { email, otp, newPassword } = req.body;
      const user = await usersDao.findByEmail(email);

      if (!user || user.resetOtp !== otp || user.resetOtpExpiry < Date.now()) {
        return res.status(400).json({ msg: "Invalid or expired OTP" });
      }

      user.password = await bcrypt.hash(newPassword, 10);
      user.resetOtp = undefined;
      user.resetOtpExpiry = undefined;

      await user.save();

      return res.json({ msg: "Password updated successfully" });

    } catch (error) {
      console.error(error);
      return res.status(500).json({ msg: "Internal server error" });
    }
  }
};

module.exports = authController;
