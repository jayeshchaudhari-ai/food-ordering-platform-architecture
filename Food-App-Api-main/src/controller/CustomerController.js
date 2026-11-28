import { Customer } from "../models/CustomerSchema.js";
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken";

const generateToken = (customerId) => {
  return jwt.sign(
    { customerId },
    process.env.JWT_SECRET || '05748df7b0aff2fcc4b97a25fefc82e3597675a0f0ec1b77b02224621d1ce8743126b6885860557ee5b3358536dcc823f1801a06cae2808258b1dc8083899bbc',
    { expiresIn: '30d' }
  );
};



let addCustomer = async (req, res) => {
    try {
        let { CustomerPassword } = req.body
        // Strong password validation: min 8 chars, at least 1 letter and 1 number
        if (CustomerPassword) {
            const strongPasswordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
            if (!strongPasswordRegex.test(CustomerPassword)) {
                return res.status(400).json({
                    message: "Password must be at least 8 characters, contain at least 1 letter and 1 number."
                });
            }
            let salt = 10
            let incryptPass = await bcrypt.hash(CustomerPassword, salt)
            const addedCust = await Customer.create({ ...req.body, CustomerPassword: incryptPass, authMethod: 'password' })
            const token = generateToken(addedCust._id);
            console.log(addedCust)
            res.status(200).json({ data: addedCust, token })
        } else {
            // For OTP-based registration, password is not required
            const addedCust = await Customer.create({ ...req.body, authMethod: 'otp' })
            const token = generateToken(addedCust._id);
            console.log(addedCust)
            res.status(200).json({ data: addedCust, token })
        }
    } catch (error) {
        res.status(500).json(error)
        console.log(error)
    }
}

let getCustomerData = async (req, res) => {
    try {
        const CustomerData = await Customer.find()
        res.status(200).json(CustomerData)
    } catch (error) {
        res.status(500).json(error)
    }
    console.log("Data", req.body)
}



const isBlock = async (req, res) => {
    try {
        console.log("Request Body:", req.body);

        const blockedCustomer = await Customer.findByIdAndUpdate(
            req.body._id,
            { isBlock: req.body.isBlock },
            { new: true }
        );

        if (!blockedCustomer) {
            return res.status(404).json({ message: "Customer not found" });
        }

        res.status(200).json(blockedCustomer);
    } catch (error) {
        console.error("Error blocking/unblocking customer:", error);
        res.status(500).json({ message: "Internal Server Error", error });
    }
};



let deleteCustomerData = async (req, res) => {
    try {
        const deleteCustomer = await Customer.findByIdAndDelete(
            {
                _id: req.body.CustomID
            }
        )
        res.status(200).json(deleteCustomer)
    } catch (error) {
        res.status(500).json(error)
    }


}

const dologin = async (req, res) => {
    try {
        let { password, phoneNumber, CustomerMob, email } = req.body;
        // Prefer phone number login
        let logCustomer = null;
        if (phoneNumber || CustomerMob) {
            logCustomer = await Customer.findOne({ CustomerMob: phoneNumber || CustomerMob });
        } else if (email) {
            logCustomer = await Customer.findOne({ CustomerEmail: email });
        }

        if (!logCustomer) {
            // No user found - create new user with phone number and password
            if (phoneNumber || CustomerMob) {
                const phone = phoneNumber || CustomerMob;
                if (!password) {
                    return res.status(400).json({
                        message: "Password is required for new user registration",
                    });
                }
                // Strong password validation: min 8 chars, at least 1 letter and 1 number
                const strongPasswordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
                if (!strongPasswordRegex.test(password)) {
                    return res.status(400).json({
                        message: "Password must be at least 8 characters, contain at least 1 letter and 1 number."
                    });
                }
                // Hash the password
                let salt = 10;
                let hashedPassword = await bcrypt.hash(password, salt);

                // Create new user with phone and password, but incomplete profile
                const newUser = await Customer.create({
                    CustomerMob: phone,
                    CustomerPassword: hashedPassword,
                    authMethod: 'password',
                    isProfileComplete: false,
                    isBlock: false
                });

                const token = generateToken(newUser._id);

                return res.status(200).json({
                    message: "New user created. Please complete registration.",
                    data: newUser,
                    token,
                    isNewUser: true,
                    requiresProfileCompletion: true
                });
            } else {
                return res.status(404).json({
                    message: "Customer not found",
                });
            }
        }

        if (logCustomer.isBlock == true) {
            return res.status(403).json({
                message: "Access denied. Your account is blocked.",
            });
        }

        // Check if user has password (traditional auth) or uses OTP/Google auth
        if (logCustomer.CustomerPassword) {
            if (await bcrypt.compare(password, logCustomer.CustomerPassword)) {
                const token = generateToken(logCustomer._id);
                res.status(200).json({
                    message: "Login Successful",
                    data: logCustomer,
                    token,
                    isNewUser: false
                });
                console.log("DATA LOG", logCustomer);
            } else {
                res.status(401).json({
                    message: "Login Failed, Enter Valid Details",
                });
            }
        } else {
            // User registered via OTP or Google - redirect to OTP login
            res.status(401).json({
                message: "Please use OTP or Google login for this account",
            });
        }
    } catch (error) {
        console.error("Error during login:", error);
        res.status(500).json({
            message: "Internal Server Error",
            error,
        });
    }
};

// Update profile endpoint
const updateProfile = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Remove sensitive fields that shouldn't be updated via this endpoint
        delete updateData.CustomerPassword;
        delete updateData.CustomerMob; // Phone number should be updated separately
        delete updateData.isBlock;
        delete updateData.authMethod;

        // Check if email is being updated and if it's already taken
        if (updateData.CustomerEmail) {
            const existingUser = await Customer.findOne({
                CustomerEmail: updateData.CustomerEmail,
                _id: { $ne: id } // Exclude current user
            });

            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "Email already exists"
                });
            }
        }

        const updatedCustomer = await Customer.findByIdAndUpdate(
            id,
            {
                ...updateData,
                isProfileComplete: true // Mark profile as complete
            },
            { new: true }
        );

        if (!updatedCustomer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        res.status(200).json({
            success: true,
            userData: updatedCustomer,
            message: "Profile updated successfully"
        });
    } catch (error) {
        console.error("Error updating profile:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// Complete profile for password-based registration
const completePasswordRegistration = async (req, res) => {
    try {
        const { CustomerName, CustomerEmail, CustomerMob } = req.body;

        if (!CustomerName || !CustomerEmail || !CustomerMob) {
            return res.status(400).json({
                success: false,
                message: "Name, email, and phone number are required to complete registration"
            });
        }

        // Check if user exists and has incomplete profile
        const existingUser = await Customer.findOne({ CustomerMob: CustomerMob });

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // Check if email is already taken by another user
        const emailExists = await Customer.findOne({
            CustomerEmail: CustomerEmail,
            _id: { $ne: existingUser._id }
        });

        if (emailExists) {
            return res.status(400).json({
                success: false,
                message: "Email already exists"
            });
        }

        // Update user profile
        const updatedUser = await Customer.findByIdAndUpdate(
            existingUser._id,
            {
                CustomerName,
                CustomerEmail,
                isProfileComplete: true
            },
            { new: true }
        );

        res.status(200).json({
            success: true,
            userData: updatedUser,
            message: "Profile completed successfully"
        });
    } catch (error) {
        console.error("Error completing password registration:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

export { dologin, getCustomerData, addCustomer, isBlock, deleteCustomerData, updateProfile, completePasswordRegistration }