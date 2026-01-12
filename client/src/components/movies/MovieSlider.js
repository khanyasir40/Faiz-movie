import React from 'react';
import { Box, Typography, CircularProgress } from '@mui/material';
import Slider from 'react-slick';
import MovieCard from './MovieCard';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';

const MovieSlider = ({ title, movies, loading, error }) => {
  // Ensure we have a valid array of movies
  const safeMovies = Array.isArray(movies) ? movies : [];
  
  // Remove duplicates based on movie ID
  const uniqueMovies = safeMovies.filter((movie, index, self) => 
    index === self.findIndex(m => m.id === movie.id)
  );
  
  const settings = {
    dots: false,
    infinite: uniqueMovies.length > 5,
    speed: 500,
    slidesToShow: 5,
    slidesToScroll: 1,
    responsive: [
      {
        breakpoint: 1200,
        settings: {
          slidesToShow: 4,
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 960,
        settings: {
          slidesToShow: 3,
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 600,
        settings: {
          slidesToShow: 2,
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 480,
        settings: {
          slidesToShow: 1,
          slidesToScroll: 1,
        },
      },
    ],
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ py: 4 }}>
        <Typography color="error" align="center">
          {error}
        </Typography>
      </Box>
    );
  }

  if (!uniqueMovies.length) {
    return null;
  }

  return (
    <Box sx={{ py: 4 }}>
      {title && (
        <Typography variant="h4" component="h2" gutterBottom>
          {title}
        </Typography>
      )}
      <Slider {...settings}>
        {uniqueMovies.map((movie) => (
          <Box key={movie.id || movie._id} sx={{ px: 1 }}>
            <MovieCard movie={movie} />
          </Box>
        ))}
      </Slider>
    </Box>
  );
};

export default MovieSlider;