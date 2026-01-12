import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Card,
  Alert,
  Button,
  IconButton,
  Tooltip,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Rating as MuiRating,
  Snackbar,
  AppBar,
  Toolbar
} from '@mui/material';
import {
  Favorite,
  Bookmark,
  Star,
  Movie,
  Refresh,
  ArrowBack
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import MovieService from '../services/movieService';
import EnhancedMovieCard from '../components/movies/EnhancedMovieCard';

const MyCollection = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, removeFromFavorites, removeFromWatchlist, rateMovie, loadUser } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [ratedMovies, setRatedMovies] = useState([]); // New state for rated movies
  const [loading, setLoading] = useState(false);
  const [openRatingDialog, setOpenRatingDialog] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [rating, setRating] = useState(0);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [viewMode, setViewMode] = useState('favorites');

  // Fetch movie details using MovieService
  const fetchMovieDetails = async (movieId) => {
    try {
      const result = await MovieService.getMovieById(movieId);
      return result;
    } catch (error) {
      console.error('Error fetching movie details:', error);
      return {
        id: movieId,
        title: `Movie ${movieId}`,
        overview: 'Failed to load movie details',
        poster_path: null,
        error: true
      };
    }
  };

  // Load user's collections with full movie details
  const loadUserCollections = useCallback(async () => {
    if (!isAuthenticated || !user) {
      // Reset collections when user is not authenticated
      setFavorites([]);
      setWatchlist([]);
      setRatedMovies([]);
      return;
    }

    setLoading(true);
    try {
      const favoritesWithDetails = [];
      const watchlistWithDetails = [];
      const ratedMoviesWithDetails = [];

      // Convert ratings array to a map for easier access
      const ratingsMap = {};
      if (user.ratings && Array.isArray(user.ratings)) {
        user.ratings.forEach(ratingObj => {
          // Ensure we're using the correct property name
          const movieId = ratingObj.movie;
          if (movieId) {
            ratingsMap[movieId] = ratingObj.rating;
          }
        });
      }

      // Fetch favorites details
      if (user.favorites && user.favorites.length > 0) {
        for (const movieId of user.favorites) {
          const details = await fetchMovieDetails(movieId);
          if (details) {
            // Add user rating if it exists
            if (ratingsMap[movieId]) {
              details.user_rating = ratingsMap[movieId];
            }
            favoritesWithDetails.push(details);
          }
        }
      }

      // Fetch watchlist details
      if (user.watchlist && user.watchlist.length > 0) {
        for (const movieId of user.watchlist) {
          const details = await fetchMovieDetails(movieId);
          if (details) {
            // Add user rating if it exists
            if (ratingsMap[movieId]) {
              details.user_rating = ratingsMap[movieId];
            }
            watchlistWithDetails.push(details);
          }
        }
      }

      // Create a set of all movie IDs that are in favorites or watchlist
      const collectionMovieIds = new Set([
        ...user.favorites || [],
        ...user.watchlist || []
      ]);

      // Fetch rated movies details (all rated movies, regardless of whether they're in collections)
      if (user.ratings && user.ratings.length > 0) {
        for (const ratingObj of user.ratings) {
          const movieId = ratingObj.movie;
          
          // Only fetch details if this movie isn't already in favorites or watchlist
          // (to avoid duplicates)
          if (!collectionMovieIds.has(movieId)) {
            const details = await fetchMovieDetails(movieId);
            if (details) {
              // Add user rating
              details.user_rating = ratingObj.rating;
              details.id = movieId; // Ensure the id is set correctly
              ratedMoviesWithDetails.push(details);
            }
          }
        }
      }

      setFavorites(favoritesWithDetails);
      setWatchlist(watchlistWithDetails);
      setRatedMovies(ratedMoviesWithDetails);
    } catch (error) {
      console.error('Error loading collections:', error);
      setSnackbar({
        open: true,
        message: 'Failed to load your collections. Please try again.',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  // Get all movies combined (merge favorites and watchlist, preserving ratings)
  const getAllMovies = useCallback(() => {
    // Create a map to store unique movies with their ratings
    const movieMap = new Map();
    
    // Add favorites to the map
    favorites.forEach(movie => {
      movieMap.set(movie.id, { ...movie, collectionType: 'favorites' });
    });
    
    // Add watchlist movies to the map (preserving any existing data from favorites)
    watchlist.forEach(movie => {
      if (movieMap.has(movie.id)) {
        // Movie exists in both, merge the data
        const existingMovie = movieMap.get(movie.id);
        const mergedMovie = { ...existingMovie, ...movie };
        // Make sure we keep the rating if it exists in either
        if (!mergedMovie.user_rating && existingMovie.user_rating) {
          mergedMovie.user_rating = existingMovie.user_rating;
        } else if (!mergedMovie.user_rating && movie.user_rating) {
          mergedMovie.user_rating = movie.user_rating;
        }
        // If both have ratings, prefer the higher one
        else if (existingMovie.user_rating && movie.user_rating) {
          mergedMovie.user_rating = Math.max(existingMovie.user_rating, movie.user_rating);
        }
        // Set collection type to both for movies in both collections
        mergedMovie.collectionType = 'both';
        movieMap.set(movie.id, mergedMovie);
      } else {
        // Movie only in watchlist
        movieMap.set(movie.id, { ...movie, collectionType: 'watchlist' });
      }
    });
    
    // Convert map back to array
    return Array.from(movieMap.values());
  }, [favorites, watchlist]);

  // Get rated movies - improved version
  const getRatedMovies = useCallback(() => {
    // Create a map of movie IDs to ratings for quick lookup
    const ratingsMap = {};
    if (user && user.ratings && Array.isArray(user.ratings)) {
      user.ratings.forEach(ratingObj => {
        ratingsMap[ratingObj.movie] = ratingObj.rating;
      });
    }
    
    // Combine all movies from favorites and watchlist
    const allMovies = [...favorites, ...watchlist];
    
    // Create a map to store unique movies with their ratings
    const movieMap = new Map();
    
    // Add all movies from favorites and watchlist to the map with their ratings
    allMovies.forEach(movie => {
      const movieId = movie.id || movie._id || movie.tmdbId;
      if (movieId && ratingsMap[movieId]) {
        movieMap.set(movieId, { 
          ...movie, 
          user_rating: ratingsMap[movieId],
          id: movieId,
          collectionType: 'rated'
        });
      }
    });
    
    // Also include rated movies that are in the ratedMovies state (those not in collections)
    ratedMovies.forEach(ratedMovie => {
      const movieId = ratedMovie.id;
      if (movieId && !movieMap.has(movieId)) {
        movieMap.set(movieId, { ...ratedMovie, collectionType: 'rated' });
      }
    });
    
    // Convert map back to array and filter for valid ratings
    return Array.from(movieMap.values()).filter(movie => {
      const rating = movie.user_rating;
      return rating && typeof rating === 'number' && rating > 0;
    });
  }, [user, favorites, watchlist, ratedMovies]);

  // Memoized rated movies count
  const ratedMoviesCount = useMemo(() => {
    return getRatedMovies().length;
  }, [getRatedMovies]);

  // Handle movie removal
  const handleRemoveMovie = async (movieId, collectionType) => {
    try {
      if (collectionType === 'favorites') {
        await removeFromFavorites(movieId);
        setFavorites(prev => prev.filter(movie => movie.id !== movieId));
      } else if (collectionType === 'watchlist') {
        await removeFromWatchlist(movieId);
        setWatchlist(prev => prev.filter(movie => movie.id !== movieId));
      } else if (collectionType === 'both') {
        // For movies in both collections, remove from both
        await removeFromFavorites(movieId);
        await removeFromWatchlist(movieId);
        setFavorites(prev => prev.filter(movie => movie.id !== movieId));
        setWatchlist(prev => prev.filter(movie => movie.id !== movieId));
      }
      setSnackbar({
        open: true,
        message: `Movie removed from ${collectionType === 'both' ? 'both collections' : collectionType}`,
        severity: 'success'
      });
    } catch (error) {
      console.error('Error removing movie:', error);
      setSnackbar({
        open: true,
        message: 'Failed to remove movie. Please try again.',
        severity: 'error'
      });
    }
  };

  // Handle rating dialog
  const handleRatingOpen = (movie) => {
    setSelectedMovie(movie);
    setRating(movie.user_rating || 0);
    setOpenRatingDialog(true);
  };

  // Handle rating update from child component
  const handleRatingUpdate = (updatedMovie) => {
    // Update favorites
    setFavorites(prev => 
      prev.map(movie => 
        movie.id === updatedMovie.id 
          ? { ...movie, user_rating: updatedMovie.user_rating } 
          : movie
      )
    );
    
    // Update watchlist
    setWatchlist(prev => 
      prev.map(movie => 
        movie.id === updatedMovie.id 
          ? { ...movie, user_rating: updatedMovie.user_rating } 
          : movie
      )
    );
    
    // Update rated movies
    setRatedMovies(prev => 
      prev.map(movie => 
        movie.id === updatedMovie.id 
          ? { ...movie, user_rating: updatedMovie.user_rating } 
          : movie
      )
    );
    
    // Update selected movie if it's the same
    if (selectedMovie && selectedMovie.id === updatedMovie.id) {
      setSelectedMovie(prev => ({ ...prev, user_rating: updatedMovie.user_rating }));
    }
  };

  
  const handleRatingSubmit = async () => {
    if (!selectedMovie || rating === 0) return;

    try {
      // Submit rating to backend
      const response = await rateMovie(selectedMovie.id, rating);
      
      if (response && response.success) {
        setSnackbar({
          open: true,
          message: 'Rating submitted successfully!',
          severity: 'success'
        });
        
        // Update UI immediately for all instances of this movie
        setFavorites(prev => 
          prev.map(movie => 
            movie.id === selectedMovie.id 
              ? { ...movie, user_rating: rating } 
              : movie
          )
        );
        
        setWatchlist(prev => 
          prev.map(movie => 
            movie.id === selectedMovie.id 
              ? { ...movie, user_rating: rating } 
              : movie
          )
        );
        
        setRatedMovies(prev => 
          prev.map(movie => 
            movie.id === selectedMovie.id 
              ? { ...movie, user_rating: rating } 
              : movie
          )
        );
        
        // Update the selected movie
        setSelectedMovie(prev => ({ ...prev, user_rating: rating }));
        
        // Add to rated movies list if not already there
        const isAlreadyRated = ratedMovies.some(movie => movie.id === selectedMovie.id);
        if (!isAlreadyRated) {
          setRatedMovies(prev => [
            ...prev,
            { ...selectedMovie, user_rating: rating }
          ]);
        }
        
        // Refresh user data to ensure consistency
        await loadUser();
        
        setOpenRatingDialog(false);
      } else {
        throw new Error('Rating update failed');
      }
    } catch (error) {
      console.error('Error submitting rating:', error);
      setSnackbar({
        open: true,
        message: 'Failed to submit rating. Please try again.',
        severity: 'error'
      });
    }
  };

  // Load collections on component mount and when user changes
  useEffect(() => {
    if (isAuthenticated && user) {
      loadUserCollections();
    }
  }, [isAuthenticated, user, loadUserCollections]);

  // Determine collection type for a movie based on current view mode
  const getMovieCollectionType = (movie) => {
    if (viewMode === 'favorites') {
      return 'favorites';
    }
    
    if (viewMode === 'watchlist') {
      return 'watchlist';
    }
    
    if (viewMode === 'rated') {
      // In rated view, we want to show all rated movies regardless of collection
      return 'rated';
    }
    
    const isInFavorites = favorites.some(fav => fav.id === movie.id);
    const isInWatchlist = watchlist.some(wl => wl.id === movie.id);
    
    if (isInFavorites && isInWatchlist) return 'both';
    if (isInFavorites) return 'favorites';
    if (isInWatchlist) return 'watchlist';
    // If movie is rated but not in favorites or watchlist, mark as rated
    if (movie.user_rating && typeof movie.user_rating === 'number' && movie.user_rating > 0) return 'rated';
    return 'unknown';
  };

  // Statistics Component
  const StatisticsCard = ({ title, value, color = 'primary' }) => (
    <Card sx={{ p: 2, textAlign: 'center' }}>
      <Typography variant="h4" color={`${color}.main`} gutterBottom>
        {value}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {title}
      </Typography>
    </Card>
  );

  // Get displayed movies based on current view mode
  const getDisplayedMovies = useCallback(() => {
    switch (viewMode) {
      case 'favorites':
        return favorites;
      case 'watchlist':
        return watchlist;
      case 'rated':
        return getRatedMovies();
      default:
        return getAllMovies();
    }
  }, [viewMode, favorites, watchlist, getAllMovies, getRatedMovies]);

  const displayedMovies = useMemo(() => getDisplayedMovies(), [getDisplayedMovies]);

  return (
    <Box>
      {/* Custom Header with Back Button */}
      <AppBar position="static" sx={{ mb: 4 }}>
        <Toolbar>
          <IconButton
            edge="start"
            color="inherit"
            onClick={() => navigate(-1)}
            sx={{ mr: 2 }}
          >
            <ArrowBack />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            My Collection
          </Typography>
          <Tooltip title="Refresh Collections">
            <IconButton onClick={loadUserCollections} disabled={loading} color="inherit">
              <Refresh />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg">
        {/* Favorites and Watchlist Section (Only for authenticated users) */}
        {isAuthenticated && (
          <Paper elevation={3} sx={{ p: 4 }}>
            {/* View Mode Buttons */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
              <Button
                variant={viewMode === 'favorites' ? 'contained' : 'outlined'}
                onClick={() => setViewMode('favorites')}
                startIcon={<Favorite />}
              >
                Favorites
              </Button>
              <Button
                variant={viewMode === 'watchlist' ? 'contained' : 'outlined'}
                onClick={() => setViewMode('watchlist')}
                startIcon={<Bookmark />}
              >
                Watchlist
              </Button>
              <Button
                variant={viewMode === 'rated' ? 'contained' : 'outlined'}
                onClick={() => setViewMode('rated')}
                startIcon={<Star />}
              >
                Rated ({ratedMoviesCount})
              </Button>
              {viewMode === 'rated' && (
                <Tooltip title="Refresh Rated Movies">
                  <IconButton onClick={loadUserCollections} disabled={loading}>
                    <Refresh />
                  </IconButton>
                </Tooltip>
              )}
            </Box>

            {/* Statistics */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={6} sm={3}>
                <StatisticsCard
                  title="Total Favorites"
                  value={favorites.length}
                  color="primary"
                />
              </Grid>
              <Grid item xs={6} sm={3}>
                <StatisticsCard
                  title="Watchlist Items"
                  value={watchlist.length}
                  color="secondary"
                />
              </Grid>
              <Grid item xs={6} sm={3}>
                <StatisticsCard
                  title="Rated Movies"
                  value={ratedMoviesCount}
                  color="warning"
                />
              </Grid>
            </Grid>

            {loading && <LinearProgress sx={{ mb: 2 }} />}

            {/* Movies Grid */}
            {displayedMovies.length > 0 ? (
              <Grid container spacing={3}>
                {displayedMovies.map((movie) => (
                  <Grid item key={movie.id} xs={12} sm={6} md={4} lg={3}>
                    <EnhancedMovieCard 
                      movie={movie} 
                      collectionType={getMovieCollectionType(movie)}
                      onRemove={(movieId) => handleRemoveMovie(movieId, getMovieCollectionType(movie))}
                      onRate={handleRatingOpen}
                      onRatingUpdate={handleRatingUpdate}
                    />
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {viewMode === 'rated' 
                    ? 'No Rated Movies Yet' 
                    : viewMode === 'favorites' 
                      ? 'No Favorites Yet' 
                      : viewMode === 'watchlist' 
                        ? 'Watchlist is Empty' 
                        : 'No Movies in Collection'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {viewMode === 'rated' 
                    ? 'Rate some movies to see them here.' 
                    : viewMode === 'favorites' 
                      ? 'Start adding movies to your favorites to see them here.' 
                      : viewMode === 'watchlist' 
                        ? 'Add movies to your watchlist to keep track of what you want to watch.' 
                        : 'Add movies to your collection to see them here.'}
                </Typography>
              </Box>
            )}
          </Paper>
        )}

        {/* Message for non-authenticated users */}
        {!isAuthenticated && (
          <Paper elevation={3} sx={{ p: 4 }}>
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body1">
                <strong>Login Required:</strong> To view your favorites and watchlist, please log in to your account.
              </Typography>
            </Alert>
          </Paper>
        )}

        {/* Rating Dialog */}
        <Dialog open={openRatingDialog} onClose={() => setOpenRatingDialog(false)}>
          <DialogTitle>Rate Movie</DialogTitle>
          <DialogContent>
            {selectedMovie && (
              <Box sx={{ textAlign: 'center', py: 2 }}>
                <Typography variant="h6" gutterBottom>
                  {selectedMovie.title}
                </Typography>
                <MuiRating
                  value={rating}
                  onChange={(event, newValue) => setRating(newValue)}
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
            <Button onClick={() => setOpenRatingDialog(false)}>Cancel</Button>
            <Button onClick={handleRatingSubmit} variant="contained" disabled={rating === 0}>
              Submit Rating
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar for notifications */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          <Alert 
            onClose={() => setSnackbar({ ...snackbar, open: false })} 
            severity={snackbar.severity}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Container>
    </Box>
  );
};

export default MyCollection;