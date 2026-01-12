// Comprehensive fix for rating functionality

// 1. Fix the AuthContext to ensure proper rating updates
const fixAuthContext = `
  // Rate a movie
  const rateMovie = async (movieId, rating) => {
    try {
      const res = await axios.post(\`/api/users/ratings/\${movieId}\`, { rating });
      // Update user ratings in global state
      if (res.data.success) {
        dispatch({
          type: 'UPDATE_USER',
          payload: { ratings: res.data.ratings }
        });
        return { success: true, ratings: res.data.ratings };
      } else {
        return { success: false, message: 'Failed to rate movie' };
      }
    } catch (err) {
      console.error('Rate movie error:', err.message);
      return { success: false, message: err.message };
    }
  };
`;

// 2. Fix the MyCollection component to properly handle rated movies
const fixMyCollection = `
  // Get rated movies - improved version
  const getRatedMovies = useCallback(() => {
    const allMovies = getAllMovies();
    return allMovies.filter(movie => {
      // Check if the movie has a valid rating greater than 0
      const rating = movie.user_rating;
      return rating && typeof rating === 'number' && rating > 0;
    });
  }, [getAllMovies]);

  // Handle rating dialog
  const handleRatingOpen = (movie) => {
    setSelectedMovie(movie);
    setRating(movie.user_rating || 0);
    setOpenRatingDialog(true);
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
        
        // Update the selected movie
        setSelectedMovie(prev => ({ ...prev, user_rating: rating }));
        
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
`;

// 3. Fix the EnhancedMovieCard component
const fixEnhancedMovieCard = `
  // Update local rating state when movie prop changes
  useEffect(() => {
    setRating(movie.user_rating || 0);
  }, [movie.user_rating]);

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
      setRatingError(null);
      // Save rating to backend
      const response = await rateMovie(movie.id, rating);
      
      if (response && response.success) {
        // Update local state
        setRating(rating);
        // Notify parent with the updated movie object
        if (onRate) {
          onRate({ ...movie, user_rating: rating });
        }
        // Close dialog
        setShowRatingDialog(false);
      } else {
        throw new Error('Rating update failed');
      }
    } catch (error) {
      console.error('Error submitting rating:', error);
      setRatingError('Failed to submit rating. Please try again.');
    }
  };
`;

// 4. Fix the backend route
const fixBackendRoute = `
  // @route   POST api/users/ratings/:id
  // @desc    Rate a movie
  // @access  Private
  router.post(
    '/ratings/:id',
    [
      auth,
      check('rating', 'Rating must be between 1 and 10').isInt({ min: 1, max: 10 })
    ],
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      try {
        const user = await User.findById(req.user.id);
        
        // Check if user has already rated this movie
        const ratingIndex = user.ratings.findIndex(
          (item) => item.movie === req.params.id
        );
        
        if (ratingIndex > -1) {
          // Update existing rating
          user.ratings[ratingIndex].rating = req.body.rating;
          user.ratings[ratingIndex].date = Date.now();
        } else {
          // Add new rating
          user.ratings.push({
            movie: req.params.id,
            rating: req.body.rating
          });
        }
        
        await user.save();
        
        // Return success response with updated ratings
        res.json({ success: true, ratings: user.ratings });
      } catch (err) {
        console.error('Rate movie error:', err.message);
        res.status(500).json({ msg: 'Server Error' });
      }
    }
  );
`;

console.log("Rating functionality fix prepared:");
console.log("1. AuthContext fix:", fixAuthContext);
console.log("2. MyCollection fix:", fixMyCollection);
console.log("3. EnhancedMovieCard fix:", fixEnhancedMovieCard);
console.log("4. Backend route fix:", fixBackendRoute);

export { fixAuthContext, fixMyCollection, fixEnhancedMovieCard, fixBackendRoute };