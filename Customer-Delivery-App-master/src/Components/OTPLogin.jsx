import { Box, Button, TextField, Typography, Alert, Tabs, Tab, InputAdornment, IconButton, Fade, Paper, Container } from "@mui/material";
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { useDispatch } from "react-redux";
import { login } from "../ReduxWork/UserSlice";
import { API_BASE_URL } from "../config";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import PhoneIcon from '@mui/icons-material/Phone';
import PersonIcon from '@mui/icons-material/Person';
import EmailIcon from '@mui/icons-material/Email';
import LockIcon from '@mui/icons-material/Lock';
import LoginIcon from '@mui/icons-material/Login';
import AppRegistrationIcon from '@mui/icons-material/AppRegistration';

const OTPLogin = () => {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("register");
  const [registrationData, setRegistrationData] = useState({
    CustomerName: "",
    CustomerPassword: ""
  });
  const [showRegPassword, setShowRegPassword] = useState(false);
  // OTP login state
  const [loginMode, setLoginMode] = useState("password"); // 'password' or 'otp'
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpTimer, setOtpTimer] = useState(0);
  const [otpLoading, setOtpLoading] = useState(false);

  let navigate = useNavigate();
  let dispatcher = useDispatch();

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    setError("");
    setPhoneNumber("");
    setPassword("");
    setRegistrationData({
      CustomerName: "",
      CustomerEmail: "",
      CustomerPassword: ""
    });
  };

  const handlePasswordLogin = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      setError("Please enter a valid phone number");
      return;
    }
    if (!password) {
      setError("Please enter your password");
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const response = await axios.post(`${API_BASE_URL}/dologin`, {
        phoneNumber,
        password
      });
      if (response.data && response.data.data) {
        if (response.data.isNewUser && response.data.requiresProfileCompletion) {
          // New user created, show registration form to complete profile
          setActiveTab("register");
          setError("");
        } else {
          // Existing user login successful
          localStorage.setItem('token', response.data.token);
          localStorage.setItem('userData', JSON.stringify(response.data.data));
          dispatcher(login(response.data.data));
          navigate("/");
        }
      } else {
        setError(response.data.message || "Login failed");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegistrationSendOtp = async () => {
    if (!registrationData.CustomerName || !registrationData.CustomerPassword || !phoneNumber) {
      setError("Please enter your name, phone number, and password");
      return;
    }
    if (phoneNumber.length < 10) {
      setError("Please enter a valid 10-digit phone number");
      return;
    }
    // Strong password validation: min 8 chars, at least 1 letter and 1 number, symbols allowed
    const strongPasswordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/;
    if (!strongPasswordRegex.test(registrationData.CustomerPassword)) {
      setError("Password must be at least 8 characters, contain at least 1 letter and 1 number.");
      return;
    }
    setIsLoading(true);
    setError("");

    try {
      // 1. Check if user already exists
      const checkResponse = await axios.post(`${API_BASE_URL}/check-user`, { phoneNumber });
      if (checkResponse.data.exists) {
        setError("User already registered. Please login.");
        setTimeout(() => {
          setActiveTab("login");
          setLoginMode("otp");
          setError("");
        }, 1500);
        return;
      }

      // 2. Send OTP
      const response = await axios.post(`${API_BASE_URL}/send-otp`, { phoneNumber });
      if (response.data.success) {
        setOtpSent(true);
        setOtpTimer(60);
        setError("");
      } else {
        setError(response.data.message || "Failed to send OTP");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Failed to initiate registration");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyRegistrationOtp = async () => {
    if (!otp || otp.length < 4) {
      setError("Please enter the OTP");
      return;
    }
    setIsLoading(true);
    setError("");

    try {
      // 1. Verify OTP
      const verifyResponse = await axios.post(`${API_BASE_URL}/verify-otp`, { phoneNumber, otp });
      if (verifyResponse.data.success) {
        // 2. Complete Registration
        const completeResponse = await axios.post(`${API_BASE_URL}/complete-registration`, {
          CustomerName: registrationData.CustomerName,
          CustomerMob: phoneNumber,
          CustomerPassword: registrationData.CustomerPassword
        });

        if (completeResponse.data.success) {
          localStorage.setItem('token', completeResponse.data.token);
          localStorage.setItem('userData', JSON.stringify(completeResponse.data.userData));
          dispatcher(login(completeResponse.data.userData));
          navigate("/");
        } else {
          setError(completeResponse.data.message || "Registration failed after OTP verification");
        }
      } else {
        setError(verifyResponse.data.message || "Invalid OTP");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Registration failed. Please check OTP.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setRegistrationData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const resetForm = () => {
    setPhoneNumber("");
    setPassword("");
    setError("");
      CustomerName: ""
  };

  // OTP timer effect
  React.useEffect(() => {
    let timer;
    if (otpSent && otpTimer > 0) {
      timer = setTimeout(() => setOtpTimer(otpTimer - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [otpSent, otpTimer]);

  const handleSendOtp = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      setError("Please enter a valid phone number");
      return;
    }
    setOtpLoading(true);
    setError("");
    try {
      const response = await axios.post(`${API_BASE_URL}/send-otp`, { phoneNumber });
      if (response.data.success) {
        setOtpSent(true);
        setOtpTimer(60); // 60 seconds before resend
        setError("");
      } else {
        setError(response.data.message || "Failed to send OTP");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Failed to send OTP");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      setError("Please enter a valid phone number");
      return;
    }
    if (!otp || otp.length < 4) {
      setError("Please enter the OTP sent to your phone");
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const response = await axios.post(`${API_BASE_URL}/verify-otp`, { phoneNumber, otp });
      if (response.data.success) {
        if (response.data.isNewUser) {
          setActiveTab("register");
          setError("");
        } else {
          localStorage.setItem('token', response.data.token);
          localStorage.setItem('userData', JSON.stringify(response.data.userData));
          dispatcher(login(response.data.userData));
          navigate("/");
        }
      } else {
        setError(response.data.message || "OTP verification failed");
      }
    } catch (error) {
      setError(error.response?.data?.message || "OTP verification failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg,rgb(255, 255, 255) 0%,rgb(255, 255, 255) 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      py: { xs: 2, sm: 4 },
      px: { xs: 2, sm: 0 },
    }}>
      <Container maxWidth="sm" disableGutters>
        <Paper
          elevation={0}
          sx={{
            background: '#fff',
            borderRadius: { xs: 4, sm: 4 },
            boxShadow: '0 8px 40px rgba(0,0,0,0.08)',
            border: '1px solid rgba(0,0,0,0.05)',
            overflow: 'hidden',
            position: 'relative'
          }}
        >
          {/* Header Section */}
          <Box sx={{
            pt: 5,
            pb: 3,
            px: 3,
            textAlign: 'center',
            background: 'linear-gradient(180deg, rgba(25, 118, 210, 0.04) 0%, rgba(255,255,255,0) 100%)'
          }}>
            <Typography variant="h5" sx={{
              fontWeight: 800,
              color: '#1a1a1a',
              mb: 0.5,
              letterSpacing: '-0.5px'
            }}>
              Welcome to
            </Typography>
            <Typography variant="h4" sx={{
              fontWeight: 900,
              background: 'linear-gradient(135deg, #1976d2 0%, #0d47a1 100%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-1px',
              mb: 1
            }}>
              New Regal Palace
            </Typography>
            <Typography variant="body2" sx={{ color: '#666', fontWeight: 500 }}>
              {activeTab === 'login' ? 'Sign in to continue your delicious journey' : 'Create an account to start ordering'}
            </Typography>
          </Box>

          <Box sx={{ px: { xs: 3, sm: 5 }, pb: 5 }}>
            {/* Custom Tabs */}
            <Box sx={{
              display: 'flex',
              p: 0.5,
              bgcolor: '#f5f7fa',
              borderRadius: 3,
              mb: 4
            }}>
              <Button
                fullWidth
                onClick={(e) => handleTabChange(e, 'login')}
                startIcon={<LoginIcon />}
                sx={{
                  borderRadius: 2.5,
                  py: 1,
                  color: activeTab === 'login' ? '#1976d2' : '#666',
                  bgcolor: activeTab === 'login' ? '#fff' : 'transparent',
                  boxShadow: activeTab === 'login' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
                  fontWeight: 700,
                  textTransform: 'none',
                  transition: 'all 0.3s ease',
                  '&:hover': { bgcolor: activeTab === 'login' ? '#fff' : 'rgba(0,0,0,0.02)' }
                }}
              >
                Login
              </Button>
              <Button
                fullWidth
                onClick={(e) => handleTabChange(e, 'register')}
                startIcon={<AppRegistrationIcon />}
                sx={{
                  borderRadius: 2.5,
                  py: 1,
                  color: activeTab === 'register' ? '#1976d2' : '#666',
                  bgcolor: activeTab === 'register' ? '#fff' : 'transparent',
                  boxShadow: activeTab === 'register' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
                  fontWeight: 700,
                  textTransform: 'none',
                  transition: 'all 0.3s ease',
                  '&:hover': { bgcolor: activeTab === 'register' ? '#fff' : 'rgba(0,0,0,0.02)' }
                }}
              >
                Register
              </Button>
            </Box>

            {error && (
              <Fade in={!!error}>
                <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                  {error}
                </Alert>
              </Fade>
            )}

            {/* LOGIN TAB */}
            <Fade in={activeTab === "login"} timeout={300} unmountOnExit>
              <Box sx={{ display: activeTab === "login" ? "block" : "none" }}>
                {/* Login Mode Toggle */}
                <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
                  <Button
                    size="small"
                    variant={loginMode === 'password' ? 'contained' : 'outlined'}
                    onClick={() => { setLoginMode('password'); setOtpSent(false); setOtp(""); setError(""); }}
                    sx={{
                      flex: 1,
                      borderRadius: 2,
                      textTransform: 'none',
                      boxShadow: 'none',
                      borderColor: loginMode === 'password' ? 'primary.main' : '#e0e0e0',
                      color: loginMode === 'password' ? '#fff' : '#666'
                    }}
                  >
                    Password
                  </Button>
                  <Button
                    size="small"
                    variant={loginMode === 'otp' ? 'contained' : 'outlined'}
                    onClick={() => { setLoginMode('otp'); setOtpSent(false); setOtp(""); setError(""); }}
                    sx={{
                      flex: 1,
                      borderRadius: 2,
                      textTransform: 'none',
                      boxShadow: 'none',
                      borderColor: loginMode === 'otp' ? 'primary.main' : '#e0e0e0',
                      color: loginMode === 'otp' ? '#fff' : '#666'
                    }}
                  >
                    OTP
                  </Button>
                </Box>

                <TextField
                  fullWidth
                  label="Phone Number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  variant="outlined"
                  placeholder="Enter your 10-digit number"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <PhoneIcon sx={{ color: '#9e9e9e' }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    mb: 2.5,
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2.5,
                      bgcolor: '#f8f9fa',
                      '& fieldset': { borderColor: 'transparent' },
                      '&:hover fieldset': { borderColor: '#e0e0e0' },
                      '&.Mui-focused fieldset': { borderColor: '#1976d2' },
                      '&.Mui-focused': { bgcolor: '#fff' }
                    }
                  }}
                  inputProps={{ maxLength: 10 }}
                />

                {loginMode === 'password' && (
                  <>
                    <TextField
                      fullWidth
                      label="Password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      variant="outlined"
                      placeholder="Enter your password"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LockIcon sx={{ color: '#9e9e9e' }} />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowPassword((show) => !show)}
                              edge="end"
                              size="small"
                            >
                              {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                            </IconButton>
                          </InputAdornment>
                        )
                      }}
                      sx={{
                        mb: 4,
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2.5,
                          bgcolor: '#f8f9fa',
                          '& fieldset': { borderColor: 'transparent' },
                          '&:hover fieldset': { borderColor: '#e0e0e0' },
                          '&.Mui-focused fieldset': { borderColor: '#1976d2' },
                          '&.Mui-focused': { bgcolor: '#fff' }
                        }
                      }}
                    />
                    <Button
                      onClick={handlePasswordLogin}
                      variant="contained"
                      fullWidth
                      disabled={isLoading}
                      sx={{
                        borderRadius: 3,
                        background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
                        fontWeight: 700,
                        py: 1.8,
                        fontSize: '1rem',
                        textTransform: 'none',
                        boxShadow: '0 8px 20px rgba(25, 118, 210, 0.25)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: '0 12px 24px rgba(25, 118, 210, 0.3)'
                        }
                      }}
                    >
                      {isLoading ? "Signing In..." : "Sign In"}
                    </Button>
                  </>
                )}

                {loginMode === 'otp' && (
                  <>
                    {!otpSent ? (
                      <Button
                        onClick={handleSendOtp}
                        variant="contained"
                        fullWidth
                        disabled={otpLoading || phoneNumber.length !== 10 || otpTimer > 0}
                        sx={{
                          borderRadius: 3,
                          background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
                          fontWeight: 700,
                          py: 1.8,
                          fontSize: '1rem',
                          textTransform: 'none',
                          boxShadow: '0 8px 20px rgba(25, 118, 210, 0.25)',
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            transform: 'translateY(-2px)',
                            boxShadow: '0 12px 24px rgba(25, 118, 210, 0.3)'
                          }
                        }}
                      >
                        {otpLoading ? "Sending OTP..." : otpTimer > 0 ? `Resend OTP in ${otpTimer}s` : "Get OTP"}
                      </Button>
                    ) : (
                      <>
                        <TextField
                          fullWidth
                          label="Enter OTP"
                          value={otp}
                          onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          variant="outlined"
                          placeholder="Enter 6-digit code"
                          sx={{
                            mb: 3,
                            '& .MuiOutlinedInput-root': {
                              borderRadius: 2.5,
                              bgcolor: '#f8f9fa',
                              '& fieldset': { borderColor: 'transparent' },
                              '&:hover fieldset': { borderColor: '#e0e0e0' },
                              '&.Mui-focused fieldset': { borderColor: '#1976d2' },
                              '&.Mui-focused': { bgcolor: '#fff' }
                            }
                          }}
                          inputProps={{ maxLength: 6, style: { textAlign: 'center', letterSpacing: '4px', fontWeight: 700 } }}
                        />
                        <Button
                          onClick={handleVerifyOtp}
                          variant="contained"
                          fullWidth
                          disabled={isLoading}
                          sx={{
                            borderRadius: 3,
                            background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
                            fontWeight: 700,
                            py: 1.8,
                            fontSize: '1rem',
                            textTransform: 'none',
                            boxShadow: '0 8px 20px rgba(25, 118, 210, 0.25)',
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              transform: 'translateY(-2px)',
                              boxShadow: '0 12px 24px rgba(25, 118, 210, 0.3)'
                            }
                          }}
                        >
                          {isLoading ? "Verifying..." : "Verify & Login"}
                        </Button>
                        <Button
                          onClick={() => { setOtpSent(false); setOtp(""); setError(""); }}
                          variant="text"
                          fullWidth
                          sx={{ mt: 2, textTransform: 'none', color: '#666' }}
                        >
                          Change Phone Number
                        </Button>
                      </>
                    )}
                  </>
                )}
              </Box>
            </Fade>

            {/* REGISTER TAB */}
            <Fade in={activeTab === "register"} timeout={300} unmountOnExit>
              <Box sx={{ display: activeTab === "register" ? "block" : "none" }}>
                {!otpSent ? (
                  <>
                    <TextField
                      fullWidth
                      label="Phone Number"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      variant="outlined"
                      placeholder="Enter your 10-digit number"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PhoneIcon sx={{ color: '#9e9e9e' }} />
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        mb: 2.5,
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2.5,
                          bgcolor: '#f8f9fa',
                          '& fieldset': { borderColor: 'transparent' },
                          '&:hover fieldset': { borderColor: '#e0e0e0' },
                          '&.Mui-focused fieldset': { borderColor: '#1976d2' },
                          '&.Mui-focused': { bgcolor: '#fff' }
                        }
                      }}
                      inputProps={{ maxLength: 10 }}
                    />
                    <TextField
                      fullWidth
                      label="Full Name"
                      value={registrationData.CustomerName}
                      onChange={(e) => handleInputChange('CustomerName', e.target.value)}
                      variant="outlined"
                      placeholder="Enter your full name"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PersonIcon sx={{ color: '#9e9e9e' }} />
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        mb: 3,
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2.5,
                          bgcolor: '#f8f9fa',
                          '& fieldset': { borderColor: 'transparent' },
                          '&:hover fieldset': { borderColor: '#e0e0e0' },
                          '&.Mui-focused fieldset': { borderColor: '#1976d2' },
                          '&.Mui-focused': { bgcolor: '#fff' }
                        }
                      }}
                      required
                    />
                    <TextField
                      fullWidth
                      label="Password"
                      type={showRegPassword ? "text" : "password"}
                      value={registrationData.CustomerPassword}
                      onChange={(e) => handleInputChange('CustomerPassword', e.target.value)}
                      variant="outlined"
                      placeholder="Create a strong password"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LockIcon sx={{ color: '#9e9e9e' }} />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowRegPassword((show) => !show)}
                              edge="end"
                              size="small"
                            >
                              {showRegPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                            </IconButton>
                          </InputAdornment>
                        )
                      }}
                      sx={{
                        mb: 1,
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2.5,
                          bgcolor: '#f8f9fa',
                          '& fieldset': { borderColor: 'transparent' },
                          '&:hover fieldset': { borderColor: '#e0e0e0' },
                          '&.Mui-focused fieldset': { borderColor: '#1976d2' },
                          '&.Mui-focused': { bgcolor: '#fff' }
                        }
                      }}
                      required
                    />
                    <Typography variant="caption" sx={{ mb: 3, display: 'block', color: '#666', ml: 1 }}>
                      • Min 8 chars • At least 1 letter • At least 1 number
                    </Typography>
                    <Button
                      onClick={handleRegistrationSendOtp}
                      variant="contained"
                      fullWidth
                      disabled={isLoading || phoneNumber.length !== 10 || !registrationData.CustomerName || otpTimer > 0}
                      sx={{
                        borderRadius: 3,
                        background: 'linear-gradient(135deg, #2e7d32 0%, #1b5e20 100%)',
                        fontWeight: 700,
                        py: 1.8,
                        fontSize: '1rem',
                        textTransform: 'none',
                        boxShadow: '0 8px 20px rgba(46, 125, 50, 0.25)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: '0 12px 24px rgba(46, 125, 50, 0.3)'
                        }
                      }}
                    >
                      {isLoading ? "Sending OTP..." : otpTimer > 0 ? `Resend OTP in ${otpTimer}s` : "Get OTP"}
                    </Button>
                  </>
                ) : (
                  <>
                    <TextField
                      fullWidth
                      label="Enter OTP"
                      value={otp}
                      onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      variant="outlined"
                      placeholder="Enter 6-digit code"
                      sx={{
                        mb: 3,
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2.5,
                          bgcolor: '#f8f9fa',
                          '& fieldset': { borderColor: 'transparent' },
                          '&:hover fieldset': { borderColor: '#e0e0e0' },
                          '&.Mui-focused fieldset': { borderColor: '#1976d2' },
                          '&.Mui-focused': { bgcolor: '#fff' }
                        }
                      }}
                      inputProps={{ maxLength: 6, style: { textAlign: 'center', letterSpacing: '4px', fontWeight: 700 } }}
                    />
                    <Button
                      onClick={handleVerifyRegistrationOtp}
                      variant="contained"
                      fullWidth
                      disabled={isLoading}
                      sx={{
                        borderRadius: 3,
                        background: 'linear-gradient(135deg, #2e7d32 0%, #1b5e20 100%)',
                        fontWeight: 700,
                        py: 1.8,
                        fontSize: '1rem',
                        textTransform: 'none',
                        boxShadow: '0 8px 20px rgba(46, 125, 50, 0.25)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: '0 12px 24px rgba(46, 125, 50, 0.3)'
                        }
                      }}
                    >
                      {isLoading ? "Verifying..." : "Verify & Create Account"}
                    </Button>
                    <Button
                      onClick={() => { setOtpSent(false); setOtp(""); setError(""); }}
                      variant="text"
                      fullWidth
                      sx={{ mt: 2, textTransform: 'none', color: '#666' }}
                    >
                      Change Details
                    </Button>
                  </>
                )}
              </Box>
            </Fade>

            <Box sx={{ mt: 4, textAlign: 'center' }}>
              <Typography variant="caption" sx={{ color: '#999' }}>
                By continuing, you agree to our{' '}
                <Link to="/PolicyTabs" style={{ color: '#1976d2', textDecoration: 'none', fontWeight: 600 }}>
                  Terms of Service
                </Link>
                {' '}and{' '}
                <Link to="/PolicyTabs" style={{ color: '#1976d2', textDecoration: 'none', fontWeight: 600 }}>
                  Privacy Policy
                </Link>
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mt: 1, color: '#999' }}>
                Need help? Call <a href="tel:8308881445" style={{ color: '#666', textDecoration: 'none' }}>8308881445</a>
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default OTPLogin;
