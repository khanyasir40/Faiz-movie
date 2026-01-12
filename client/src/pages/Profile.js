import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Container,
  Typography,
  Box,
  Avatar,
  Grid,
  Paper,
  CircularProgress,
  Button,
  TextField,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Alert,
  InputAdornment,
  IconButton
} from '@mui/material';
import { Edit, Visibility, VisibilityOff, Lock } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const { user, loading, updateProfile } = useAuth();
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openPasswordDialog, setOpenPasswordDialog] = useState(false);
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    avatar: ''
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  
  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        email: user.email || '',
        avatar: user.avatar || ''
      });
    }
  }, [user]);
  
  const handleOpenEditDialog = () => {
    setOpenEditDialog(true);
  };
  
  const handleCloseEditDialog = () => {
    setOpenEditDialog(false);
  };
  
  const handleProfileChange = (e) => {
    setProfileData({
      ...profileData,
      [e.target.name]: e.target.value
    });
  };
  
  const handleSubmitProfile = async () => {
    try {
      const result = await updateProfile(profileData);
      if (result && result.success) {
        handleCloseEditDialog();
      } else {
        console.error('Profile update failed:', result);
        alert('Failed to update profile. Please try again.');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Error updating profile. Please try again later.');
    }
  };
  
  // Password change handlers
  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value
    });
  };
  
  const toggleShowPassword = () => {
    setShowPassword(!showPassword);
  };
  
  const validatePasswordForm = () => {
    const errors = {};
    
    if (!passwordData.currentPassword) {
      errors.currentPassword = 'Current password is required';
    }
    
    if (!passwordData.newPassword) {
      errors.newPassword = 'New password is required';
    } else if (passwordData.newPassword.length < 6) {
      errors.newPassword = 'Password must be at least 6 characters';
    }
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    
    // Clear previous errors
    setPasswordErrors({});
    setPasswordSuccess('');
    
    if (validatePasswordForm()) {
      try {
        // Call API to change password with axios for better error handling
        const response = await axios.put('/api/users/password', {
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        }, {
          headers: {
            'Content-Type': 'application/json',
            'x-auth-token': localStorage.getItem('token')
          }
        });
        
        // If we reach here, the request was successful
        setPasswordSuccess('Password updated successfully');
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        setTimeout(() => {
          setOpenPasswordDialog(false);
          setPasswordSuccess('');
        }, 2000);
      } catch (error) {
        // Improved error handling with axios
        if (error.response && error.response.data) {
          const data = error.response.data;
          console.error('Password update failed:', data);
          
          if (data.errors && Array.isArray(data.errors)) {
            const errorObj = {};
            data.errors.forEach(err => {
              if (err.param === 'currentPassword') errorObj.currentPassword = err.msg;
              else if (err.param === 'newPassword') errorObj.newPassword = err.msg;
              else errorObj.currentPassword = err.msg;
            });
            setPasswordErrors(errorObj);
          } else if (data.msg && data.msg.includes('Password')) {
            setPasswordErrors({ currentPassword: data.msg });
          } else if (data.msg) {
            setPasswordErrors({ 
              currentPassword: data.msg
            });
          } else {
            setPasswordErrors({ 
              currentPassword: 'Failed to update password. Please check your current password and try again.'
            });
          }
        } else {
          console.error('Password change error:', error);
          // Clear the error after a short delay to allow user to retry
          setPasswordErrors({ 
            currentPassword: 'Server error occurred. Please try again in a moment or contact support if the issue persists.'
          });
          
          // Automatically clear error message after 5 seconds
          setTimeout(() => {
            setPasswordErrors({});
          }, 5000);
        }
      }
    }
  };
  
  // Generate initials for avatar
  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase();
  };
  
  if (loading || !user) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  return (
    <Container sx={{ py: 4 }}>
      <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item>
            {user.avatar ? (
              <Avatar 
                src={user.avatar} 
                alt={user.name} 
                sx={{ width: 100, height: 100 }}
              />
            ) : (
              <Avatar 
                sx={{ 
                  width: 100, 
                  height: 100, 
                  bgcolor: 'primary.main',
                  fontSize: '2rem'
                }}
              >
                {getInitials(user.name)}
              </Avatar>
            )}
          </Grid>
          <Grid item xs>
            <Typography variant="h4" gutterBottom>
              {user.name}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {user.email}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Member since {new Date(user.date).toLocaleDateString()}
            </Typography>
          </Grid>
          <Grid item>
            <Box display="flex" flexDirection="column" gap={1}>
              <Button
                variant="outlined"
                startIcon={<Edit />}
                onClick={handleOpenEditDialog}
              >
                Edit Profile
              </Button>
              <Button
                variant="outlined"
                color="secondary"
                startIcon={<Lock />}
                onClick={() => setOpenPasswordDialog(true)}
              >
                Change Password
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>
      
      {/* Profile Information Section */}
      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
          Profile Information
        </Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle1" color="text.secondary">
              Full Name
            </Typography>
            <Typography variant="body1" sx={{ mb: 2 }}>
              {user.name}
            </Typography>
            
            <Typography variant="subtitle1" color="text.secondary">
              Email Address
            </Typography>
            <Typography variant="body1" sx={{ mb: 2 }}>
              {user.email}
            </Typography>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle1" color="text.secondary">
              Member Since
            </Typography>
            <Typography variant="body1" sx={{ mb: 2 }}>
              {new Date(user.date).toLocaleDateString()}
            </Typography>
            
            <Typography variant="subtitle1" color="text.secondary">
              Account Status
            </Typography>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Active
            </Typography>
          </Grid>
        </Grid>
      </Paper>
      
      {/* Edit Profile Dialog */}
      <Dialog open={openEditDialog} onClose={() => setOpenEditDialog(false)}>
        <DialogTitle>Edit Profile</DialogTitle>
        <form onSubmit={handleSubmitProfile}>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              name="name"
              label="Name"
              type="text"
              fullWidth
              variant="outlined"
              value={profileData.name}
              onChange={handleProfileChange}
            />
            <TextField
              margin="dense"
              name="email"
              label="Email"
              type="email"
              fullWidth
              variant="outlined"
              value={profileData.email}
              onChange={handleProfileChange}
            />
            <TextField
              margin="dense"
              name="avatar"
              label="Avatar URL"
              type="text"
              fullWidth
              variant="outlined"
              value={profileData.avatar}
              onChange={handleProfileChange}
              helperText="Enter a URL for your profile picture"
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenEditDialog(false)}>Cancel</Button>
            <Button type="submit" variant="contained" color="primary">
              Save
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog open={openPasswordDialog} onClose={() => setOpenPasswordDialog(false)}>
        <DialogTitle>Set New Password</DialogTitle>
        <form onSubmit={handlePasswordSubmit}>
          <DialogContent>
            {passwordSuccess && (
              <Alert severity="success" sx={{ mb: 2 }}>
                {passwordSuccess}
              </Alert>
            )}
            <TextField
              autoFocus
              margin="dense"
              name="currentPassword"
              label="Current Password"
              type={showPassword ? "text" : "password"}
              fullWidth
              variant="outlined"
              value={passwordData.currentPassword}
              onChange={handlePasswordChange}
              error={!!passwordErrors.currentPassword}
              helperText={passwordErrors.currentPassword}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={toggleShowPassword} edge="end">
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              margin="dense"
              name="newPassword"
              label="New Password"
              type={showPassword ? "text" : "password"}
              fullWidth
              variant="outlined"
              value={passwordData.newPassword}
              onChange={handlePasswordChange}
              error={!!passwordErrors.newPassword}
              helperText={passwordErrors.newPassword}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={toggleShowPassword} edge="end">
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              margin="dense"
              name="confirmPassword"
              label="Confirm New Password"
              type={showPassword ? "text" : "password"}
              fullWidth
              variant="outlined"
              value={passwordData.confirmPassword}
              onChange={handlePasswordChange}
              error={!!passwordErrors.confirmPassword}
              helperText={passwordErrors.confirmPassword}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={toggleShowPassword} edge="end">
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenPasswordDialog(false)}>Cancel</Button>
            <Button type="submit" variant="contained" color="primary">
              Update Password
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Container>
  );
};

export default Profile;