import React, { useState, useEffect } from 'react';
import { Container, Box, Typography, Button, CircularProgress, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import axios from 'axios';
import MovieSlider from '../components/movies/MovieSlider';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { isAuthenticated } = useAuth();
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [popularMovies, setPopularMovies] = useState([]);
  const [topRatedMovies, setTopRatedMovies] = useState([]);
  const [upcomingMovies, setUpcomingMovies] = useState([]);
  const [bollywoodMovies, setBollywoodMovies] = useState([]);
  const [personalizedRecommendations, setPersonalizedRecommendations] = useState([]);
  const [featuredMovie, setFeaturedMovie] = useState(null);
  const [mixedPopularMovies, setMixedPopularMovies] = useState([]);
  const [mixedTopRatedMovies, setMixedTopRatedMovies] = useState([]);
  const [mixedTrendingMovies, setMixedTrendingMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIndustry, setSelectedIndustry] = useState('');
  
  // Function to fetch movies
  const fetchMovies = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch all movie categories in parallel
      const [
        trendingRes,
        popularRes,
        topRatedRes,
        upcomingRes,
        bollywoodRes
      ] = await Promise.all([
        axios.get('/api/movies/trending'),
        axios.get('/api/movies/popular'),
        axios.get('/api/movies/top_rated'),
        axios.get('/api/movies/upcoming'),
        axios.get('/api/movies/discover?language=hi&region=IN') // Fixed Bollywood movies with region=IN
      ]);
      
      // Process the results (same as in fetchMovies)
      // Process trending movies
      const trendingData = trendingRes.data?.results || trendingRes.data || [];
      const trendingMoviesArray = Array.isArray(trendingData) ? trendingData : [];
      setTrendingMovies(trendingMoviesArray);

      // Set featured movie from trending (prefer Bollywood if available)
      const bollywoodTrending = Array.isArray(trendingMoviesArray) ? trendingMoviesArray.filter(movie => 
        movie?.original_language === 'hi'
      ) : [];
      
      if (bollywoodTrending.length > 0) {
        // Select a Bollywood movie as featured if available
        const randomIndex = Math.floor(Math.random() * Math.min(3, bollywoodTrending.length));
        setFeaturedMovie(bollywoodTrending[randomIndex]);
      } else if (trendingMoviesArray && trendingMoviesArray.length > 0) {
        // Fallback to any trending movie
        const randomIndex = Math.floor(Math.random() * Math.min(5, trendingMoviesArray.length));
        setFeaturedMovie(trendingMoviesArray[randomIndex]);
      } else {
        setFeaturedMovie(null);
      }

      // Process popular movies
      const popularData = popularRes.data?.results || popularRes.data || [];
      const safePopularData = Array.isArray(popularData) ? popularData : [];
      setPopularMovies(safePopularData);

      // Process top rated movies
      const topRatedData = topRatedRes.data?.results || topRatedRes.data || [];
      const safeTopRatedData = Array.isArray(topRatedData) ? topRatedData : [];
      setTopRatedMovies(safeTopRatedData);

      // Process upcoming movies
      const upcomingData = upcomingRes.data?.results || upcomingRes.data || [];
      const safeUpcomingData = Array.isArray(upcomingData) ? upcomingData : [];
      setUpcomingMovies(safeUpcomingData);

      // Process Bollywood movies
      const bollywoodData = bollywoodRes.data?.results || bollywoodRes.data || [];
      const safeBollywoodData = Array.isArray(bollywoodData) ? bollywoodData : [];
      setBollywoodMovies(safeBollywoodData);

      // Ensure all data is properly formatted as arrays before proceeding
      const safeTrendingData = Array.isArray(trendingMoviesArray) ? trendingMoviesArray : [];

      // Function to mix Bollywood and international movies
      const mixMovies = (internationalMovies, bollywoodMovies, bollywoodPercentage = 0.6) => {
        if (!Array.isArray(internationalMovies) || !Array.isArray(bollywoodMovies)) {
          return internationalMovies || [];
        }
        
        const totalMovies = internationalMovies.length;
        const bollywoodCount = Math.floor(totalMovies * bollywoodPercentage);
        const internationalCount = totalMovies - bollywoodCount;
        
        // Take a mix of both types
        const mixedMovies = [
          ...bollywoodMovies.slice(0, bollywoodCount),
          ...internationalMovies.slice(0, internationalCount)
        ];
        
        // Shuffle the array to mix them properly
        for (let i = mixedMovies.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [mixedMovies[i], mixedMovies[j]] = [mixedMovies[j], mixedMovies[i]];
        }
        
        return mixedMovies;
      };

      // Create mixed movie lists
      setMixedPopularMovies(mixMovies(safePopularData, safeBollywoodData, 0.6));
      setMixedTopRatedMovies(mixMovies(safeTopRatedData, safeBollywoodData, 0.6));
      setMixedTrendingMovies(mixMovies(safeTrendingData, safeBollywoodData, 0.6));

      // Fetch personalized recommendations if authenticated
      if (isAuthenticated) {
    try {
      axios.get('/api/recommendations')
        .then(async (recommendationsRes) => {
          setPersonalizedRecommendations(Array.isArray(recommendationsRes.data.movies) ? recommendationsRes.data.movies : []);
        });
    } catch (err) {
      console.error("Error fetching recommendations:", err);
        }
      }
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching movies:', err);
      setError('Failed to fetch movies. ' + (err.message || 'Please try again later.'));
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch of movies
    fetchMovies();
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  return (
    <Container maxWidth="xl">
      
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Box sx={{ mt: 4, textAlign: 'center' }}>
          <Typography variant="h5" color="error" gutterBottom>
            {error}
          </Typography>
          <Button variant="contained" onClick={() => fetchMovies()}>
            Try Again
          </Button>
        </Box>
      ) : (
        <>
          {/* Hero Section with Featured Movie */}
          {featuredMovie && (
            <Box className="hero-section" sx={{ mb: 4, position: 'relative', height: '500px', borderRadius: '8px', overflow: 'hidden' }}>
              <Box 
                className="hero-backdrop"
                sx={{
                  backgroundImage: `url(https://image.tmdb.org/t/p/original${featuredMovie.backdrop_path})`,
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    background: 'linear-gradient(to right, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.1) 100%)'
                  }
                }}
              />
              <Box className="hero-content" sx={{ position: 'relative', zIndex: 1, p: 4, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', maxWidth: '50%' }}>
                <Typography variant="h3" component="h1" gutterBottom sx={{ color: 'white', textShadow: '1px 1px 3px rgba(0,0,0,0.7)' }}>
                  {featuredMovie.title}
                </Typography>
                <Typography variant="body1" paragraph sx={{ color: 'white', textShadow: '1px 1px 2px rgba(0,0,0,0.7)' }}>
                  {featuredMovie.overview}
                </Typography>
                <Button 
                  variant="contained" 
                  color="primary" 
                  size="large"
                  href={`/movie/${featuredMovie.id}`}
                  sx={{ alignSelf: 'flex-start', mt: 2 }}
                >
                  View Details
                </Button>
              </Box>
            </Box>
          )}

          {/* Personalized Recommendations */}
          {isAuthenticated && Array.isArray(personalizedRecommendations) && personalizedRecommendations.length > 0 && (
            <Box sx={{ mb: 6 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h4" component="h2">
                  Recommended for You
                </Typography>
              </Box>
              <MovieSlider 
                movies={personalizedRecommendations} 
                loading={loading} 
              />
            </Box>
          )}
          
          {/* Trending Movies (Mixed) */}
          <MovieSlider 
            title="Trending Now" 
            movies={mixedTrendingMovies} 
            loading={loading} 
            error={error} 
          />
          
          {/* Bollywood Movies */}
          <MovieSlider 
            title="Bollywood Hits" 
            movies={bollywoodMovies} 
            loading={loading} 
          />
          
          {/* Recommended Movies (Mixed) */}
          <MovieSlider 
            title="Recommended Movies" 
            movies={mixedPopularMovies} 
            loading={loading} 
          />
          
          {/* Top Rated Movies (Mixed) */}
          <MovieSlider 
            title="Top Rated Movies" 
            movies={mixedTopRatedMovies} 
            loading={loading} 
          />
          
          {/* Upcoming Movies */}
          <MovieSlider 
            title="Coming Soon" 
            movies={upcomingMovies} 
            loading={loading} 
          />
        </>
      )}
    </Container>
  );
};

export default Home;