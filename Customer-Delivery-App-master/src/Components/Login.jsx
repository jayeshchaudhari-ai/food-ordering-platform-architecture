import React from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useDispatch } from "react-redux";
import { login } from "../ReduxWork/UserSlice";
import { API_BASE_URL } from "../config";

const Login = () => {
  let navigate = useNavigate();
  let dispatcher = useDispatch();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let fData = new FormData(e.target)
      let logData = Object.fromEntries(fData.entries())
      let response = await axios.post(`${API_BASE_URL}/dologin`, logData);

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('userData', JSON.stringify(response.data.data));

      dispatcher(login(response.data.data))
      navigate("/");

    } catch (error) {
      console.log(error)
      alert("Login Failed. Please check your credentials.");
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f7fafd 0%, #e3f0ff 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      py: { xs: 0.5, sm: 2 },
      px: { xs: 1, sm: 0 },
    }}>
      <Box
        sx={{
          width: { xs: "90%", sm: "80%", md: 600 },
          background: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(18px)',
          borderRadius: 3,
          boxShadow: 16,
          border: '1.5px solid #e3e3e3',
          p: { xs: 1.2, sm: 3 },
          mx: { xs: 0.5, sm: 0 },
          mb: 8
        }}
      >
        <Typography variant="h6" color="primary" sx={{ mb: 0, textAlign: 'center', fontWeight: 700 }}>
          <b>Welcome To</b>
        </Typography>
        <Typography variant="h6" color="primary" sx={{ mb: 3, textAlign: 'center', fontWeight: 700 }}>
          <b>New Regal Palace</b>
        </Typography>
        <Typography variant="h6" color="success" sx={{ mb: 3, textAlign: 'center', fontWeight: 700 }}>
          <b>LOGIN TO EXPLORE</b>
        </Typography>

        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            type="email"
            label="Email"
            name="email"
            variant="outlined"
            sx={{
              mb: 2,
              bgcolor: '#f7fafd',
              borderRadius: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2
              }
            }}
            required
          />
          <TextField
            fullWidth
            type="password"
            label="Password"
            name="password"
            variant="outlined"
            sx={{
              mb: 2,
              bgcolor: '#f7fafd',
              borderRadius: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2
              }
            }}
            required
          />
          <Button
            type="submit"
            variant="contained"
            fullWidth
            sx={{
              borderRadius: 2,
              background: 'linear-gradient(135deg,rgb(0, 68, 255) 0%,rgb(0, 170, 255) 100%)',
              fontWeight: 600,
              py: 1
            }}
          >
            Login
          </Button>
        </form>
      </Box>
    </Box>
  );
};

export default Login;
