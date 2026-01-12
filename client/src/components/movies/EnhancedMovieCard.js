import React, { useState, useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardMedia,
  Typography,
  Box,
  Chip,
  IconButton,
  Tooltip,
  Button,
  Rating,
  Collapse,
  CardActions as MuiCardActions,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress
} from '@mui/material';
import {
  Star,
  Delete,
  Visibility,
  ExpandMore,
  ExpandLess,
  CalendarToday,
  AccessTime,
  TrendingUp,
  Error as ErrorIcon
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import MovieService from '../../services/movieService';

const EnhancedMovieCard = ({ movie, collectionType, onRemove, onRate, onRatingUpdate }) => {
  const { isAuthenticated, rateMovie } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [showRatingDialog, setShowRatingDialog] = useState(false);
  const [rating, setRating] = useState(movie.user_rating || 0);
  const [ratingError, setRatingError] = useState(null);
  const [movieDetails, setMovieDetails] = useState(movie);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [hasError, setHasError] = useState(!!movie.error);

  // Update local rating state when movie prop changes
  useEffect(() => {
    setRating(movie.user_rating || 0);
  }, [movie.user_rating]);

  // Fetch full movie details if we only have basic info (like for rated movies)
  useEffect(() => {
    const fetchDetails = async () => {
      // If we only have basic info (id and user_rating) and no title, fetch full details
      if (movie.id && !movie.title && movie.user_rating) {
        setLoadingDetails(true);
        try {
          const details = await MovieService.getMovieById(movie.id);
          if (details) {
            // Preserve the user rating
            details.user_rating = movie.user_rating;
            setMovieDetails(details);
          }
        } catch (error) {
          console.error('Error fetching movie details:', error);
          setHasError(true);
        } finally {
          setLoadingDetails(false);
        }
      } else if (movie.id) {
        // Use the provided movie object
        setMovieDetails(movie);
      }
    };

    fetchDetails();
  }, [movie]);

  const handleRatingSubmit = async () => {
    if (rating === 0) {
      setRatingError('Please select a rating between 1 and 10');
      return;
    }
    
    if (!isAuthenticated) {
      setRatingError('Please login to rate movies');
      return;
    }
    
    try {
      const response = await rateMovie(movieDetails.id, rating);
      
      if (response && response.success) {
        // Update the local state
        setMovieDetails(prev => ({ ...prev, user_rating: rating }));
        
        // Update the original movie prop to maintain consistency
        // This helps when the component is used in lists
        if (movie && movie.id === movieDetails.id) {
          movie.user_rating = rating;
        }
        
        // Notify parent component if callback provided
        if (onRatingUpdate) {
          onRatingUpdate({ ...movieDetails, user_rating: rating });
        }
        
        // Close dialog
        setShowRatingDialog(false);
        setRatingError(null);
      } else {
        setRatingError('Failed to submit rating. Please try again.');
      }
    } catch (error) {
      console.error('Rating submission error:', error);
      setRatingError('Failed to submit rating. Please try again.');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    return new Date(dateString).getFullYear();
  };

  const formatRuntime = (minutes) => {
    if (!minutes) return 'Unknown';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const truncateText = (text, maxLength = 100) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const handleImageError = (e) => {
    e.target.src = 'https://via.placeholder.com/300x450?text=No+Image';
  };

  // If we're still loading details for a rated movie
  if (loadingDetails) {
    return (
      <Card sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Card>
    );
  }

  // If we have an error
  if (hasError) {
    return (
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <CardContent sx={{ flexGrow: 1 }}>
          <Box sx={{ textAlign: 'center', py: 2 }}>
            <ErrorIcon sx={{ fontSize: 48, color: 'error.main', mb: 1 }} />
            <Typography variant="h6" color="error.main" gutterBottom>
              Movie Not Found
            </Typography>
            <Typography variant="body2" color="text.secondary">
              ID: {movieDetails.id}
            </Typography>
          </Box>
        </CardContent>
        <MuiCardActions sx={{ justifyContent: 'flex-end', p: 1 }}>
          <Tooltip title="Remove">
            <IconButton 
              size="small" 
              onClick={() => onRemove && onRemove(movieDetails.id)}
              color="error"
            >
              <Delete />
            </IconButton>
          </Tooltip>
        </MuiCardActions>
      </Card>
    );
  }

  return (
    <>
      <Card 
        sx={{ 
          height: '100%', 
          display: 'flex', 
          flexDirection: 'column',
          transition: 'transform 0.2s, box-shadow 0.2s',
          '&:hover': {
            transform: 'translateY(-4px)',
            boxShadow: 6
          }
        }}
      >
        {/* Movie Poster */}
        <CardMedia
          component="img"
          height="300"
          image={
            movieDetails.poster_path 
              ? `https://image.tmdb.org/t/p/w500${movieDetails.poster_path}`
              : 'https://via.placeholder.com/300x450?text=No+Image'
          }
          alt={movieDetails.title || 'Movie Poster'}
          sx={{ objectFit: 'cover' }}
          onError={handleImageError}
        />
        
        {/* Rating Badge */}
        {movieDetails.vote_average && !isNaN(movieDetails.vote_average) && !hasError && (
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              bgcolor: 'rgba(0,0,0,0.8)',
              color: 'white',
              borderRadius: '50%',
              width: 40,
              height: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.8rem',
              fontWeight: 'bold',
              backdropFilter: 'blur(4px)'
            }}
          >
            {parseFloat(movieDetails.vote_average).toFixed(1)}
          </Box>
        )}

        {/* Collection Type Badge - Only show if not "both" to avoid duplicate naming */}
        {collectionType !== 'both' && (
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              bgcolor: collectionType === 'favorites' ? 'primary.main' : 
                       collectionType === 'watchlist' ? 'secondary.main' : 
                       collectionType === 'rated' ? 'warning.main' : 'info.main',
              color: 'white',
              px: 1,
              py: 0.5,
              borderRadius: 1,
              fontSize: '0.7rem',
              fontWeight: 'bold',
              backdropFilter: 'blur(4px)',
              zIndex: 10,
            }}
          >
            {collectionType === 'favorites' ? 'FAVORITE' : 
             collectionType === 'watchlist' ? 'WATCHLIST' : 
             collectionType === 'rated' ? 'RATED' : collectionType.toUpperCase()}
          </Box>
        )}

        <CardContent sx={{ flexGrow: 1 }}>
          <Typography gutterBottom variant="h6" component="div" noWrap>
            {movieDetails.title || 'Untitled Movie'}
          </Typography>
          
          {/* Error Message */}
          {hasError && (
            <Alert severity="error" sx={{ mb: 1, py: 0.5 }}>
              <Typography variant="body2">
                Failed to load movie details. The movie may have been removed or is temporarily unavailable.
              </Typography>
            </Alert>
          )}
          
          {/* TMDB Rating */}
          {!hasError && (
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Rating 
                value={movieDetails.vote_average && !isNaN(movieDetails.vote_average) ? movieDetails.vote_average / 2 : 0} 
                precision={0.5} 
                readOnly 
                size="small"
              />
              <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                {movieDetails.vote_average && !isNaN(movieDetails.vote_average) ? parseFloat(movieDetails.vote_average).toFixed(1) : 'N/A'}/10
              </Typography>
            </Box>
          )}
          
          {/* User Rating (if available) */}
          {!hasError && movieDetails.user_rating && typeof movieDetails.user_rating === 'number' && movieDetails.user_rating > 0 && (
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Star sx={{ fontSize: '1rem', mr: 0.5, color: 'primary.main' }} />
              <Typography variant="body2" color="primary.main">
                Your Rating: {parseFloat(movieDetails.user_rating).toFixed(1)}/10
              </Typography>
            </Box>
          )}
          
          {/* Release Date */}
          {!hasError && (
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <CalendarToday sx={{ fontSize: '1rem', mr: 0.5, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary">
                {formatDate(movieDetails.release_date)}
              </Typography>
            </Box>
          )}

          {/* Runtime */}
          {!hasError && movieDetails.runtime && !isNaN(movieDetails.runtime) && (
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <AccessTime sx={{ fontSize: '1rem', mr: 0.5, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary">
                {formatRuntime(movieDetails.runtime)}
              </Typography>
            </Box>
          )}

          {/* Popularity */}
          {!hasError && movieDetails.popularity && !isNaN(movieDetails.popularity) && (
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <TrendingUp sx={{ fontSize: '1rem', mr: 0.5, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary">
                Popularity: {parseFloat(movieDetails.popularity).toFixed(1)}
              </Typography>
            </Box>
          )}
          
          {/* Genres */}
          {!hasError && movieDetails.genres && Array.isArray(movieDetails.genres) && movieDetails.genres.length > 0 && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
              {movieDetails.genres.slice(0, 2).map((genre, index) => (
                <Chip 
                  key={index} 
                  label={genre} 
                  size="small" 
                  sx={{ fontSize: '0.7rem' }} 
                />
              ))}
            </Box>
          )}
          
          {/* Overview */}
          {!hasError && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {truncateText(movieDetails.overview || 'No description available')}
            </Typography>
          )}

          {/* Expandable Details */}
          {!hasError && (
            <Collapse in={expanded} timeout="auto" unmountOnExit>
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  {movieDetails.overview || 'No description available'}
                </Typography>
                
                {/* Director */}
                {movieDetails.director && (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Director:</strong> {movieDetails.director}
                    </Typography>
                  </Box>
                )}

                {/* Cast */}
                {movieDetails.cast && Array.isArray(movieDetails.cast) && movieDetails.cast.length > 0 && (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Cast:</strong> {movieDetails.cast.slice(0, 3).map(person => person.name).join(', ')}
                      {movieDetails.cast.length > 3 && '...'}
                    </Typography>
                  </Box>
                )}
              </Box>
            </Collapse>
          )}
        </CardContent>

        <MuiCardActions sx={{ justifyContent: 'space-between', p: 1 }}>
          <Box>
            {/* Expand/Collapse Button */}
            {!hasError && (
              <Tooltip title={expanded ? "Show Less" : "Show More"}>
                <IconButton 
                  size="small" 
                  onClick={() => setExpanded(!expanded)}
                  color="primary"
                >
                  {expanded ? <ExpandLess /> : <ExpandMore />}
                </IconButton>
              </Tooltip>
            )}

            {/* Rate Movie Button */}
            <Tooltip title="Rate Movie">
              <IconButton 
                size="small" 
                onClick={() => {
                  setShowRatingDialog(true);
                  setRatingError(null);
                }}
                color="primary"
                disabled={hasError}
              >
                <Star />
              </IconButton>
            </Tooltip>

            {/* View Details Button */}
            <Tooltip title="View Details">
              <IconButton 
                size="small" 
                component={RouterLink} 
                to={`/movie/${movieDetails.id || movieDetails.tmdbId}`}
                color="primary"
                disabled={hasError}
              >
                <Visibility />
              </IconButton>
            </Tooltip>
          </Box>
          
          {/* Remove Button */}
          <Tooltip title={`Remove from ${collectionType === 'both' ? 'collections' : collectionType}`}>
            <IconButton 
              size="small" 
              onClick={() => onRemove && onRemove(movieDetails.id || movieDetails.tmdbId)}
              color="error"
            >
              <Delete />
            </IconButton>
          </Tooltip>
        </MuiCardActions>
      </Card>

      {/* Rating Dialog */}
      <Dialog open={showRatingDialog} onClose={() => setShowRatingDialog(false)}>
        <DialogTitle>Rate Movie</DialogTitle>
        <DialogContent>
          {ratingError && (
            <Alert severity="error" sx={{ mb: 2 }}>{ratingError}</Alert>
          )}
          {movieDetails && (
            <Box sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h6" gutterBottom>
                {movieDetails.title || 'Untitled Movie'}
              </Typography>
              <Rating
                value={rating}
                onChange={(event, newValue) => {
                  setRating(newValue);
                  setRatingError(null);
                }}
                size="large"
                max={10}
              />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {rating}/10
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowRatingDialog(false)}>Cancel</Button>
          <Button onClick={handleRatingSubmit} variant="contained" disabled={rating === 0}>
            Submit Rating
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default EnhancedMovieCard;