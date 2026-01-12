import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Button, 
  Box, 
  Typography, 
  Rating as MuiRating,
  Alert
} from '@mui/material';
import { useAuth } from '../../context/AuthContext';

const RatingComponent = ({ movie, open, onClose, onRatingUpdate }) => {
  const { rateMovie, isAuthenticated } = useAuth();
  const [rating, setRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Update rating when movie changes
  useEffect(() => {
    if (movie && movie.user_rating) {
      setRating(movie.user_rating);
    } else {
      setRating(0);
    }
  }, [movie]);

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      setError('Please login to rate movies');
      return;
    }

    if (rating === 0) {
      setError('Please select a rating');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await rateMovie(movie.id, rating);
      
      if (response && response.success) {
        // Notify parent component of the rating update
        if (onRatingUpdate) {
          onRatingUpdate(movie.id, rating);
        }
        onClose();
      } else {
        throw new Error(response?.message || 'Failed to submit rating');
      }
    } catch (err) {
      console.error('Error submitting rating:', err);
      setError(err.message || 'Failed to submit rating. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Rate Movie</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        )}
        {movie && (
          <Box sx={{ textAlign: 'center', py: 2 }}>
            <Typography variant="h6" gutterBottom>
              {movie.title}
            </Typography>
            <MuiRating
              value={rating}
              onChange={(event, newValue) => {
                setRating(newValue);
                setError(null);
              }}
              size="large"
              max={10}
              precision={0.5}
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {rating}/10
            </Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button 
          onClick={handleSubmit} 
          variant="contained" 
          disabled={loading || rating === 0}
        >
          {loading ? 'Submitting...' : 'Submit Rating'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RatingComponent;