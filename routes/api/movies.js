const express = require('express');
const router = express.Router();
const axios = require('axios');
const auth = require('../../middleware/auth');

const Movie = require('../../models/Movie');

// TMDB API configuration
const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// Mock data for when TMDB API is not available
const mockMovies = [
  {
    id: 1,
    title: "The Shawshank Redemption",
    overview: "Two imprisoned men bond over a number of years, finding solace and eventual redemption through acts of common decency.",
    poster_path: "/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg",
    backdrop_path: "/kXfqcdQKsToO0OUXHcrrNCHDBzO.jpg",
    release_date: "1994-09-22",
    vote_average: 9.3,
    vote_count: 24000,
    genres: ["Drama", "Crime"]
  },
  {
    id: 2,
    title: "The Godfather",
    overview: "The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant son.",
    poster_path: "/3bhkrj58Vtu7enYsRolD1fZdja1.jpg",
    backdrop_path: "/tmU7GeKVybMWFButWEGl2M4GeiP.jpg",
    release_date: "1972-03-14",
    vote_average: 9.2,
    vote_count: 18000,
    genres: ["Drama", "Crime"]
  },
  {
    id: 3,
    title: "The Dark Knight",
    overview: "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.",
    poster_path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
    backdrop_path: "/hkBaDkMWbLaf8B1lsWsKX7Ew3Xq.jpg",
    release_date: "2008-07-18",
    vote_average: 9.0,
    vote_count: 27000,
    genres: ["Action", "Crime", "Drama"]
  },
  {
    id: 4,
    title: "Pulp Fiction",
    overview: "The lives of two mob hitmen, a boxer, a gangster and his wife, and a pair of diner bandits intertwine in four tales of violence and redemption.",
    poster_path: "/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg",
    backdrop_path: "/suaEOtk1N1sgg2QM528GluxMcOt.jpg",
    release_date: "1994-10-14",
    vote_average: 8.9,
    vote_count: 20000,
    genres: ["Crime", "Drama"]
  },
  {
    id: 5,
    title: "Fight Club",
    overview: "An insomniac office worker and a devil-may-care soapmaker form an underground fight club that evolves into something much, much more.",
    poster_path: "/pB8BM7pdSp6B6Ih7QZ4NBzIPHda.jpg",
    backdrop_path: "/52AfXWuXCHn3UjD17rBruA9f5qb.jpg",
    release_date: "1999-10-15",
    vote_average: 8.8,
    vote_count: 22000,
    genres: ["Drama"]
  }
];

// Mock data for actors
const mockActors = [
  {
    id: 1,
    name: "Tom Hanks",
    profile_path: "/xndWFsBlClOJFRdhSt4NBzIPHda.jpg",
    known_for_department: "Acting",
    popularity: 30.528
  },
  {
    id: 2,
    name: "Leonardo DiCaprio",
    profile_path: "/wo2hJPN7EyfZxGs9ckXj7Jwb2uB.jpg",
    known_for_department: "Acting",
    popularity: 25.841
  },
  {
    id: 3,
    name: "Meryl Streep",
    profile_path: "/kI1OluWhLJk3pnRw7Bj2sgvNxmg.jpg",
    known_for_department: "Acting",
    popularity: 20.156
  }
];

// Mock data for actor movies
const mockActorMovies = [
  {
    id: 1,
    title: "Forrest Gump",
    overview: "A man with a low IQ has accomplished great things in his life and been present during significant historic events.",
    poster_path: "/yE5d3BUhE8hCnkMUJOo1QDoOGNz.jpg",
    release_date: "1994-07-06",
    vote_average: 8.5,
    vote_count: 23000
  },
  {
    id: 2,
    title: "Saving Private Ryan",
    overview: "Following the Normandy Landings, a group of U.S. soldiers go behind enemy lines to retrieve a paratrooper.",
    poster_path: "/miDoEMlYDJhOCvxlzI0wZqBs9Yt.jpg",
    release_date: "1998-07-24",
    vote_average: 8.2,
    vote_count: 13000
  }
];

// Add caching for better performance
const movieCache = new Map();
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

// Helper function to retry API calls with exponential backoff
const retryApiCall = async (fn, retries = 3, delay = 1000) => {
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === retries) {
        throw error;
      }
      console.log(`API call failed, retrying in ${delay}ms... (${i + 1}/${retries})`);
      await new Promise(resolve => setTimeout(resolve, delay));
      delay *= 2; // Exponential backoff
    }
  }
};

// Helper function to get movies from TMDB with caching
const getCachedMoviesFromAPI = async (endpoint, cacheKey) => {
  // Check if we have cached data
  if (movieCache.has(cacheKey)) {
    const cached = movieCache.get(cacheKey);
    if (Date.now() - cached.timestamp < CACHE_DURATION) {
      console.log('Returning cached data for:', cacheKey);
      return cached.data;
    } else {
      // Remove expired cache
      movieCache.delete(cacheKey);
    }
  }
  
  try {
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      console.log('TMDB API key not configured, using mock data');
      return mockMovies;
    }
    
    // Add timeout and retry logic for better network resilience
    const response = await retryApiCall(async () => {
      return await axios.get(`${TMDB_BASE_URL}${endpoint}?api_key=${TMDB_API_KEY}`, {
        timeout: 10000 // 10 second timeout
      });
    }, 3, 1000);
    const data = response.data.results || [];
    
    // Cache the data
    movieCache.set(cacheKey, {
      data: data,
      timestamp: Date.now()
    });
    
    return data;
  } catch (error) {
    console.error('TMDB API error:', error.message);
    console.log('Falling back to mock data');
    // Even with errors, we should still try to get real data if possible
    // Return mock data as fallback but log the detailed error
    return mockMovies;
  }
};

// Helper function to get movies from TMDB or fallback to mock data
const getMoviesFromAPI = async (endpoint) => {
  try {
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      console.log('TMDB API key not configured, using mock data');
      return mockMovies;
    }
    
    // Add timeout and retry logic for better network resilience
    const response = await retryApiCall(async () => {
      return await axios.get(`${TMDB_BASE_URL}${endpoint}?api_key=${TMDB_API_KEY}`, {
        timeout: 10000 // 10 second timeout
      });
    }, 3, 1000);
    return response.data.results || [];
  } catch (error) {
    console.error('TMDB API error:', error.message);
    console.log('Falling back to mock data');
    // Even with errors, we should still try to get real data if possible
    // Return mock data as fallback but log the detailed error
    return mockMovies;
  }
};

// @route   GET api/movies/popular
// @desc    Get popular movies
// @access  Public
router.get('/popular', async (req, res) => {
  const { page = 1, year, rating, language, region, director, cast } = req.query;
  
  console.log('Popular route parameters:', { page, year, rating, language, region, director, cast });
  
  try {
    // Build query parameters
    let queryParams = `?api_key=${TMDB_API_KEY}&page=${page}`;
    
    // Exclude adult content
    queryParams += '&include_adult=false';
    
    // Handle language filter
    // If region is India (IN), automatically set language to Hindi (hi)
    if (region === 'IN') {
      queryParams += '&with_original_language=hi';
      console.log('Setting language to Hindi for Bollywood');
    } else if (language) {
      queryParams += `&with_original_language=${language}`;
    } else if (region) {
      // When a specific region is selected but no language, filter by region only
      // This will show movies from that region in any language
      console.log('Filtering by region only:', region);
      queryParams += `&region=${region}`;
    } else {
      // Exclude Chinese, Japanese, and Korean movies but allow Hindi (Bollywood)
      // When no specific language is selected, include both en and hi
      queryParams += '&without_original_language=zh|ja|ko&with_original_language=en|hi';
    }
    
    if (year) {
      queryParams += `&year=${year}`;
    }
    
    if (rating) {
      queryParams += `&vote_average.gte=${rating}`;
    }
    
    console.log('TMDB API request URL:', `${TMDB_BASE_URL}/movie/popular${queryParams}`);
    
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      console.log('TMDB API key not configured, using mock data');
      // Mock pagination
      const pageSize = 24;
      const startIndex = (page - 1) * pageSize;
      const paginatedMovies = mockMovies.slice(startIndex, startIndex + pageSize);
      
      return res.json({
        results: paginatedMovies,
        page: parseInt(page),
        total_pages: Math.ceil(mockMovies.length / pageSize),
        total_results: mockMovies.length
      });
    }
    
    const response = await retryApiCall(async () => {
      return await axios.get(`${TMDB_BASE_URL}/movie/popular${queryParams}`, {
        timeout: 10000 // 10 second timeout
      });
    }, 3, 1000);
    
    // If director or cast filters are applied, we need to filter the results further
    let results = response.data.results || [];
    
    // Handle director filter
    if (director) {
      try {
        // Search for the director to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(director)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const directorId = personResponse.data.results[0].id;
          
          // Filter movies by this director
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if director is in the crew
              if (movieDetails.data.credits && movieDetails.data.credits.crew) {
                const isDirectedBy = movieDetails.data.credits.crew.some(
                  person => person.id === directorId && person.job === 'Director'
                );
                
                if (isDirectedBy) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for director:', personErr.message);
      }
    }
    
    // Handle cast filter
    if (cast) {
      try {
        // Search for the cast member to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(cast)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const castId = personResponse.data.results[0].id;
          
          // Filter movies by this cast member
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if cast member is in the cast
              if (movieDetails.data.credits && movieDetails.data.credits.cast) {
                const isCastIn = movieDetails.data.credits.cast.some(
                  person => person.id === castId
                );
                
                if (isCastIn) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for cast member:', personErr.message);
      }
    }
    
    // Return the filtered results
    res.json({
      ...response.data,
      results: results
    });
  } catch (err) {
    console.error(err.message);
    // Mock pagination for fallback
    const pageSize = 24;
    const startIndex = (page - 1) * pageSize;
    const paginatedMovies = mockMovies.slice(startIndex, startIndex + pageSize);
    
    res.json({
      results: paginatedMovies,
      page: parseInt(page),
      total_pages: Math.ceil(mockMovies.length / pageSize),
      total_results: mockMovies.length
    });
  }
});

// @route   GET api/movies/top_rated
// @desc    Get top rated movies
// @access  Public
router.get('/top_rated', async (req, res) => {
  const { page = 1, year, rating, language, region, director, cast } = req.query;
  
  console.log('Top rated route parameters:', { page, year, rating, language, region, director, cast });
  
  try {
    // Build query parameters
    let queryParams = `?api_key=${TMDB_API_KEY}&page=${page}`;
    
    // Exclude adult content
    queryParams += '&include_adult=false';
    
    // Handle language filter
    // If region is India (IN), automatically set language to Hindi (hi)
    if (region === 'IN') {
      queryParams += '&with_original_language=hi';
      console.log('Setting language to Hindi for Bollywood');
    } else if (language) {
      queryParams += `&with_original_language=${language}`;
    } else if (region) {
      // When a specific region is selected but no language, filter by region only
      // This will show movies from that region in any language
      console.log('Filtering by region only:', region);
      queryParams += `&region=${region}`;
    } else {
      // Exclude Chinese, Japanese, and Korean movies but allow Hindi (Bollywood)
      // When no specific language is selected, include both en and hi
      queryParams += '&without_original_language=zh|ja|ko&with_original_language=en|hi';
    }
    
    if (year) {
      queryParams += `&year=${year}`;
    }
    
    if (rating) {
      queryParams += `&vote_average.gte=${rating}`;
    }
    
    console.log('TMDB API request URL:', `${TMDB_BASE_URL}/movie/top_rated${queryParams}`);
    
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      console.log('TMDB API key not configured, using mock data');
      // Mock pagination
      const pageSize = 24;
      const startIndex = (page - 1) * pageSize;
      const paginatedMovies = mockMovies.slice(startIndex, startIndex + pageSize);
      
      return res.json({
        results: paginatedMovies,
        page: parseInt(page),
        total_pages: Math.ceil(mockMovies.length / pageSize),
        total_results: mockMovies.length
      });
    }
    
    const response = await retryApiCall(async () => {
      return await axios.get(`${TMDB_BASE_URL}/movie/top_rated${queryParams}`, {
        timeout: 10000 // 10 second timeout
      });
    }, 3, 1000);
    
    // If director or cast filters are applied, we need to filter the results further
    let results = response.data.results || [];
    
    // Handle director filter
    if (director) {
      try {
        // Search for the director to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(director)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const directorId = personResponse.data.results[0].id;
          
          // Filter movies by this director
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if director is in the crew
              if (movieDetails.data.credits && movieDetails.data.credits.crew) {
                const isDirectedBy = movieDetails.data.credits.crew.some(
                  person => person.id === directorId && person.job === 'Director'
                );
                
                if (isDirectedBy) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for director:', personErr.message);
      }
    }
    
    // Handle cast filter
    if (cast) {
      try {
        // Search for the cast member to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(cast)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const castId = personResponse.data.results[0].id;
          
          // Filter movies by this cast member
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if cast member is in the cast
              if (movieDetails.data.credits && movieDetails.data.credits.cast) {
                const isCastIn = movieDetails.data.credits.cast.some(
                  person => person.id === castId
                );
                
                if (isCastIn) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for cast member:', personErr.message);
      }
    }
    
    // Return the filtered results
    res.json({
      ...response.data,
      results: results
    });
  } catch (err) {
    console.error(err.message);
    // Mock pagination for fallback
    const pageSize = 24;
    const startIndex = (page - 1) * pageSize;
    const paginatedMovies = mockMovies.slice(startIndex, startIndex + pageSize);
    
    res.json({
      results: paginatedMovies,
      page: parseInt(page),
      total_pages: Math.ceil(mockMovies.length / pageSize),
      total_results: mockMovies.length
    });
  }
});

// @route   GET api/movies/upcoming
// @desc    Get upcoming movies
// @access  Public
router.get('/upcoming', async (req, res) => {
  const { page = 1, year, rating, language, region, director, cast } = req.query;
  
  console.log('Upcoming route parameters:', { page, year, rating, language, region, director, cast });
  
  try {
    // Build query parameters
    let queryParams = `?api_key=${TMDB_API_KEY}&page=${page}`;
    
    // Exclude adult content
    queryParams += '&include_adult=false';
    
    // Handle language filter
    // If region is India (IN), automatically set language to Hindi (hi)
    if (region === 'IN') {
      queryParams += '&with_original_language=hi';
      console.log('Setting language to Hindi for Bollywood');
    } else if (language) {
      queryParams += `&with_original_language=${language}`;
    } else if (region) {
      // When a specific region is selected but no language, filter by region only
      // This will show movies from that region in any language
      console.log('Filtering by region only:', region);
      queryParams += `&region=${region}`;
    } else {
      // Exclude Chinese, Japanese, and Korean movies but allow Hindi (Bollywood)
      // When no specific language is selected, include both en and hi
      queryParams += '&without_original_language=zh|ja|ko&with_original_language=en|hi';
    }
    
    if (year) {
      queryParams += `&year=${year}`;
    }
    
    if (rating) {
      queryParams += `&vote_average.gte=${rating}`;
    }
    
    console.log('TMDB API request URL:', `${TMDB_BASE_URL}/movie/upcoming${queryParams}`);
    
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      console.log('TMDB API key not configured, using mock data');
      // Mock pagination
      const pageSize = 24;
      const startIndex = (page - 1) * pageSize;
      const paginatedMovies = mockMovies.slice(startIndex, startIndex + pageSize);
      
      return res.json({
        results: paginatedMovies,
        page: parseInt(page),
        total_pages: Math.ceil(mockMovies.length / pageSize),
        total_results: mockMovies.length
      });
    }
    
    const response = await retryApiCall(async () => {
      return await axios.get(`${TMDB_BASE_URL}/movie/upcoming${queryParams}`, {
        timeout: 10000 // 10 second timeout
      });
    }, 3, 1000);
    
    // If director or cast filters are applied, we need to filter the results further
    let results = response.data.results || [];
    
    // Handle director filter
    if (director) {
      try {
        // Search for the director to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(director)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const directorId = personResponse.data.results[0].id;
          
          // Filter movies by this director
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if director is in the crew
              if (movieDetails.data.credits && movieDetails.data.credits.crew) {
                const isDirectedBy = movieDetails.data.credits.crew.some(
                  person => person.id === directorId && person.job === 'Director'
                );
                
                if (isDirectedBy) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for director:', personErr.message);
      }
    }
    
    // Handle cast filter
    if (cast) {
      try {
        // Search for the cast member to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(cast)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const castId = personResponse.data.results[0].id;
          
          // Filter movies by this cast member
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if cast member is in the cast
              if (movieDetails.data.credits && movieDetails.data.credits.cast) {
                const isCastIn = movieDetails.data.credits.cast.some(
                  person => person.id === castId
                );
                
                if (isCastIn) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for cast member:', personErr.message);
      }
    }
    
    // Return the filtered results
    res.json({
      ...response.data,
      results: results
    });
  } catch (err) {
    console.error(err.message);
    // Mock pagination for fallback
    const pageSize = 24;
    const startIndex = (page - 1) * pageSize;
    const paginatedMovies = mockMovies.slice(startIndex, startIndex + pageSize);
    
    res.json({
      results: paginatedMovies,
      page: parseInt(page),
      total_pages: Math.ceil(mockMovies.length / pageSize),
      total_results: mockMovies.length
    });
  }
});

// @route   GET api/movies/trending
// @desc    Get trending movies
// @access  Public
router.get('/trending', async (req, res) => {
  const { page = 1, year, rating, language, region, director, cast } = req.query;
  
  console.log('Trending route parameters:', { page, year, rating, language, region, director, cast });
  
  try {
    // Build query parameters
    let queryParams = `?api_key=${TMDB_API_KEY}&page=${page}`;
    
    // Exclude adult content
    queryParams += '&include_adult=false';
    
    // Handle language filter
    // If region is India (IN), automatically set language to Hindi (hi)
    if (region === 'IN') {
      queryParams += '&with_original_language=hi';
      console.log('Setting language to Hindi for Bollywood');
    } else if (language) {
      queryParams += `&with_original_language=${language}`;
    } else {
      // Exclude Chinese, Japanese, and Korean movies but allow Hindi (Bollywood)
      // When no specific language is selected, include both en and hi
      queryParams += '&without_original_language=zh|ja|ko&with_original_language=en|hi';
    }
    
    if (year) {
      queryParams += `&year=${year}`;
    }
    
    if (rating) {
      queryParams += `&vote_average.gte=${rating}`;
    }
    
    const cacheKey = `trending_${language || 'all'}_${region || 'all'}_${year || 'all'}_${rating || 'all'}`;
    console.log('TMDB API request URL:', `${TMDB_BASE_URL}/trending/movie/week${queryParams}`);
    
    const results = await getCachedMoviesFromAPI(`/trending/movie/week${queryParams}`, cacheKey) || [];
    
    // If director or cast filters are applied, we need to filter the results further
    
    // Handle director filter
    if (director) {
      try {
        // Search for the director to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(director)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const directorId = personResponse.data.results[0].id;
          
          // Filter movies by this director
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if director is in the crew
              if (movieDetails.data.credits && movieDetails.data.credits.crew) {
                const isDirectedBy = movieDetails.data.credits.crew.some(
                  person => person.id === directorId && person.job === 'Director'
                );
                
                if (isDirectedBy) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for director:', personErr.message);
      }
    }
    
    // Handle cast filter
    if (cast) {
      try {
        // Search for the cast member to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(cast)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const castId = personResponse.data.results[0].id;
          
          // Filter movies by this cast member
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if cast member is in the cast
              if (movieDetails.data.credits && movieDetails.data.credits.cast) {
                const isCastIn = movieDetails.data.credits.cast.some(
                  person => person.id === castId
                );
                
                if (isCastIn) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for cast member:', personErr.message);
      }
    }
    
    // Return the filtered results
    res.json({
      results: results,
      page: parseInt(page),
      total_pages: 1,
      total_results: results.length
    });
  } catch (err) {
    console.error(err.message);
    res.json(mockMovies);
  }
});

// @route   GET api/movies/search
// @desc    Search movies by title
// @access  Public
router.get('/search', async (req, res) => {
  const { query, page = 1, year, rating, language, region, director, cast } = req.query;
  console.log('Search route parameters:', { query, page, year, rating, language, region, director, cast });
  
  if (!query) {
    return res.status(400).json({ msg: 'Query parameter is required' });
  }
  try {
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      // Search in mock data
      let filteredMovies = mockMovies.filter(movie => 
        movie.title.toLowerCase().includes(query.toLowerCase()) ||
        movie.overview.toLowerCase().includes(query.toLowerCase())
      );
      
      // Apply additional filters
      if (year) {
        filteredMovies = filteredMovies.filter(movie => 
          movie.release_date && movie.release_date.startsWith(year)
        );
      }
      
      if (rating) {
        filteredMovies = filteredMovies.filter(movie => 
          movie.vote_average >= parseFloat(rating)
        );
      }
      
      if (language) {
        // In mock data, we don't have language, so this is just for demonstration
        console.log('Language filter applied:', language);
      }
      
      if (region) {
        // In mock data, we don't have region, so this is just for demonstration
        console.log('Region filter applied:', region);
      }
      
      // Mock pagination
      const pageSize = 24;
      const startIndex = (page - 1) * pageSize;
      const paginatedMovies = filteredMovies.slice(startIndex, startIndex + pageSize);
      
      return res.json({
        results: paginatedMovies,
        page: parseInt(page),
        total_pages: Math.ceil(filteredMovies.length / pageSize),
        total_results: filteredMovies.length
      });
    }
    
    // Build search URL with filters
    let searchUrl = `${TMDB_BASE_URL}/search/movie?api_key=${TMDB_API_KEY}&query=${query}&page=${page}`;
    
    // Exclude adult content
    searchUrl += '&include_adult=false';
    
    // Handle language filter
    // If region is India (IN), automatically set language to Hindi (hi)
    if (region === 'IN') {
      searchUrl += '&with_original_language=hi';
      console.log('Setting language to Hindi for Bollywood');
    } else if (language) {
      searchUrl += `&with_original_language=${language}`;
    } else if (region) {
      // When a specific region is selected but no language, filter by region only
      // This will show movies from that region in any language
      console.log('Filtering by region only:', region);
      searchUrl += `&region=${region}`;
    } else {
      // Exclude Chinese, Japanese, and Korean movies but allow Hindi (Bollywood)
      // When no specific language is selected, include both en and hi
      searchUrl += '&without_original_language=zh|ja|ko&with_original_language=en|hi';
    }
    
    if (year) {
      searchUrl += `&year=${year}`;
    }
    
    if (rating) {
      searchUrl += `&vote_average.gte=${rating}`;
    }
    
    console.log('TMDB API request URL:', searchUrl);
    
    const response = await retryApiCall(async () => {
      return await axios.get(searchUrl, {
        timeout: 10000 // 10 second timeout
      });
    }, 3, 1000);
    
    // If director or cast filters are applied, we need to filter the results further
    let results = response.data.results || [];
    
    // Handle director filter
    if (director) {
      try {
        // Search for the director to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(director)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const directorId = personResponse.data.results[0].id;
          
          // Filter movies by this director
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if director is in the crew
              if (movieDetails.data.credits && movieDetails.data.credits.crew) {
                const isDirectedBy = movieDetails.data.credits.crew.some(
                  person => person.id === directorId && person.job === 'Director'
                );
                
                if (isDirectedBy) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for director:', personErr.message);
      }
    }
    
    // Handle cast filter
    if (cast) {
      try {
        // Search for the cast member to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(cast)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const castId = personResponse.data.results[0].id;
          
          // Filter movies by this cast member
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if cast member is in the cast
              if (movieDetails.data.credits && movieDetails.data.credits.cast) {
                const isCastIn = movieDetails.data.credits.cast.some(
                  person => person.id === castId
                );
                
                if (isCastIn) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for cast member:', personErr.message);
      }
    }
    
    // Return the filtered results
    res.json({
      ...response.data,
      results: results
    });
  } catch (err) {
    console.error(err.message);
    // Fallback to mock data search with pagination
    const filteredMovies = mockMovies.filter(movie => 
      movie.title.toLowerCase().includes(query.toLowerCase())
    );
    
    // Mock pagination
    const pageSize = 24;
    const startIndex = (page - 1) * pageSize;
    const paginatedMovies = filteredMovies.slice(startIndex, startIndex + pageSize);
    
    res.json({
      results: paginatedMovies,
      page: parseInt(page),
      total_pages: Math.ceil(filteredMovies.length / pageSize),
      total_results: filteredMovies.length
    });
  }
});

// @route   GET api/movies/search/person
// @desc    Search people (actors) by name
// @access  Public
router.get('/search/person', async (req, res) => {
  const { query, page = 1 } = req.query;
  if (!query) {
    return res.status(400).json({ msg: 'Query parameter is required' });
  }
  try {
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      // Search in mock data
      const filteredActors = mockActors.filter(actor => 
        actor.name.toLowerCase().includes(query.toLowerCase())
      );
      return res.json({ results: filteredActors });
    }
    
    const response = await axios.get(
      `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${query}&page=${page}`
    );
    
    res.json(response.data);
  } catch (err) {
    console.error(err.message);
    // Fallback to mock data search
    const filteredActors = mockActors.filter(actor => 
      actor.name.toLowerCase().includes(query.toLowerCase())
    );
    res.json({ results: filteredActors });
  }
});

// @route   GET api/movies/person/:id/movies
// @desc    Get movies for a specific person (actor)
// @access  Public
router.get('/person/:id/movies', async (req, res) => {
  try {
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      return res.json({ cast: mockActorMovies });
    }
    
    const response = await axios.get(
      `${TMDB_BASE_URL}/person/${req.params.id}/movie_credits?api_key=${TMDB_API_KEY}`
    );
    
    res.json(response.data);
  } catch (err) {
    console.error(err.message);
    res.json({ cast: mockActorMovies });
  }
});

// @route   GET api/movies/genres/all
// @desc    Get all movie genres
// @access  Public
router.get('/genres/all', async (req, res) => {
  try {
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      return res.json([
        { id: 28, name: "Action" },
        { id: 12, name: "Adventure" },
        { id: 16, name: "Animation" },
        { id: 35, name: "Comedy" },
        { id: 80, name: "Crime" },
        { id: 99, name: "Documentary" },
        { id: 18, name: "Drama" },
        { id: 10751, name: "Family" },
        { id: 14, name: "Fantasy" },
        { id: 36, name: "History" },
        { id: 27, name: "Horror" },
        { id: 10402, name: "Music" },
        { id: 9648, name: "Mystery" },
        { id: 10749, name: "Romance" },
        { id: 878, name: "Science Fiction" },
        { id: 10770, name: "TV Movie" },
        { id: 53, name: "Thriller" },
        { id: 10752, name: "War" },
        { id: 37, name: "Western" }
      ]);
    }
    
    const response = await axios.get(
      `${TMDB_BASE_URL}/genre/movie/list?api_key=${TMDB_API_KEY}`
    );
    
    res.json(response.data.genres);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/movies/genre/:id
// @desc    Get movies by genre
// @access  Public
router.get('/genre/:id', async (req, res) => {
  const { page = 1, year, rating, language, region, director, cast } = req.query;
  
  console.log('Genre route parameters:', { page, year, rating, language, region, director, cast });
  console.log('Genre ID:', req.params.id);
  
  try {
    // Build query parameters
    let queryParams = `?api_key=${TMDB_API_KEY}&page=${page}&with_genres=${req.params.id}`;
    
    // Exclude adult content
    queryParams += '&include_adult=false';
    
    // Handle language filter
    // If region is India (IN), automatically set language to Hindi (hi)
    if (region === 'IN') {
      queryParams += '&with_original_language=hi';
      console.log('Setting language to Hindi for Bollywood');
    } else if (language) {
      queryParams += `&with_original_language=${language}`;
    } else {
      // Exclude Chinese, Japanese, and Korean movies but allow Hindi (Bollywood)
      // When no specific language is selected, include both en and hi
      queryParams += '&without_original_language=zh|ja|ko&with_original_language=en|hi';
    }
    
    if (year) {
      queryParams += `&year=${year}`;
    }
    
    if (rating) {
      queryParams += `&vote_average.gte=${rating}`;
    }
    
    // Add region filter to show movies from all industries
    if (region) {
      queryParams += `&region=${region}`;
    }
    
    console.log('TMDB API request URL:', `${TMDB_BASE_URL}/discover/movie${queryParams}`);
    
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      // Apply filters to mock data
      let filteredMovies = mockMovies.filter(movie => 
        movie.genres && movie.genres.some(g => g.toLowerCase().includes('action') || g.toLowerCase().includes('adventure'))
      );
      
      if (year) {
        filteredMovies = filteredMovies.filter(movie => 
          movie.release_date && movie.release_date.startsWith(year)
        );
      }
      
      if (rating) {
        filteredMovies = filteredMovies.filter(movie => 
          movie.vote_average >= parseFloat(rating)
        );
      }
      
      if (region) {
        // In mock data, we don't have region, so this is just for demonstration
        console.log('Region filter applied:', region);
      }
      
      // Mock pagination
      const pageSize = 24;
      const startIndex = (page - 1) * pageSize;
      const paginatedMovies = filteredMovies.slice(startIndex, startIndex + pageSize);
      
      return res.json({
        results: paginatedMovies,
        page: parseInt(page),
        total_pages: Math.ceil(filteredMovies.length / pageSize),
        total_results: filteredMovies.length
      });
    }
    
    const response = await retryApiCall(async () => {
      return await axios.get(`${TMDB_BASE_URL}/discover/movie${queryParams}`, {
        timeout: 10000 // 10 second timeout
      });
    }, 3, 1000);
    
    // If director or cast filters are applied, we need to filter the results further
    let results = response.data.results || [];
    
    // Handle director filter
    if (director) {
      try {
        // Search for the director to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(director)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const directorId = personResponse.data.results[0].id;
          
          // Filter movies by this director
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if director is in the crew
              if (movieDetails.data.credits && movieDetails.data.credits.crew) {
                const isDirectedBy = movieDetails.data.credits.crew.some(
                  person => person.id === directorId && person.job === 'Director'
                );
                
                if (isDirectedBy) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for director:', personErr.message);
      }
    }
    
    // Handle cast filter
    if (cast) {
      try {
        // Search for the cast member to get their ID
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(cast)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const castId = personResponse.data.results[0].id;
          
          // Filter movies by this cast member
          const filteredResults = [];
          for (const movie of results) {
            try {
              // Get movie details with credits
              const movieDetails = await axios.get(
                `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${TMDB_API_KEY}&append_to_response=credits`
              );
              
              // Check if cast member is in the cast
              if (movieDetails.data.credits && movieDetails.data.credits.cast) {
                const isCastIn = movieDetails.data.credits.cast.some(
                  person => person.id === castId
                );
                
                if (isCastIn) {
                  filteredResults.push(movie);
                }
              }
            } catch (movieErr) {
              console.error('Error fetching movie details:', movieErr.message);
              // If we can't fetch details, keep the movie to avoid false negatives
              filteredResults.push(movie);
            }
          }
          
          results = filteredResults;
        }
      } catch (personErr) {
        console.error('Error searching for cast member:', personErr.message);
      }
    }
    
    // Return the filtered results
    res.json({
      ...response.data,
      results: results
    });
  } catch (err) {
    console.error(err.message);
    // Mock pagination for fallback
    const pageSize = 24;
    const startIndex = (page - 1) * pageSize;
    const paginatedMovies = mockMovies.slice(startIndex, startIndex + pageSize);
    
    res.json({
      results: paginatedMovies,
      page: parseInt(page),
      total_pages: Math.ceil(mockMovies.length / pageSize),
      total_results: mockMovies.length
    });
  }
});

// @route   GET api/movies/discover
// @desc    Discover movies with various filters
// @access  Public
router.get('/discover', async (req, res) => {
  const { page = 1, year, rating, language, director, cast, genre, query, region } = req.query;
  
  console.log('Discover route parameters:', { page, year, rating, language, director, cast, genre, query, region });
  
  try {
    if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
      // Apply filters to mock data
      let filteredMovies = [...mockMovies];
      
      if (year) {
        filteredMovies = filteredMovies.filter(movie => 
          movie.release_date && movie.release_date.startsWith(year)
        );
      }
      
      if (rating) {
        filteredMovies = filteredMovies.filter(movie => 
          movie.vote_average >= parseFloat(rating)
        );
      }
      
      if (query) {
        filteredMovies = filteredMovies.filter(movie => 
          movie.title.toLowerCase().includes(query.toLowerCase()) ||
          movie.overview.toLowerCase().includes(query.toLowerCase())
        );
      }
      
      if (region) {
        // In mock data, we don't have region, so this is just for demonstration
        console.log('Region filter applied:', region);
      }
      
      // Mock pagination
      const pageSize = 24;
      const startIndex = (page - 1) * pageSize;
      const paginatedMovies = filteredMovies.slice(startIndex, startIndex + pageSize);
      
      return res.json({
        results: paginatedMovies,
        page: parseInt(page),
        total_pages: Math.ceil(filteredMovies.length / pageSize),
        total_results: filteredMovies.length
      });
    }
    
    // Build TMDB discover URL with filters
    let discoverUrl = `${TMDB_BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&page=${page}`;
    
    // Exclude adult content
    discoverUrl += '&include_adult=false';
    
    // Handle language filter
    // If region is India (IN), automatically set language to Hindi (hi)
    if (region === 'IN') {
      discoverUrl += '&with_original_language=hi';
      console.log('Setting language to Hindi for Bollywood');
    } else if (language) {
      discoverUrl += `&with_original_language=${language}`;
    } else if (region) {
      // When a specific region is selected but no language, filter by region only
      // This will show movies from that region in any language
      console.log('Filtering by region only:', region);
      discoverUrl += `&region=${region}`;
    } else {
      // Exclude Chinese, Japanese, and Korean movies but allow Hindi (Bollywood)
      // When no specific language is selected, include both en and hi
      discoverUrl += '&without_original_language=zh|ja|ko&with_original_language=en|hi';
    }
    
    if (year) {
      discoverUrl += `&year=${year}`;
    }
    
    if (rating) {
      discoverUrl += `&vote_average.gte=${rating}`;
    }
    
    if (genre) {
      discoverUrl += `&with_genres=${genre}`;
    }
    
    if (query) {
      discoverUrl += `&query=${encodeURIComponent(query)}`;
    }
    
    console.log('TMDB API request URL:', discoverUrl);
    
    // Handle director filter by using the with_crew parameter
    if (director) {
      // First, we need to find the person ID for the director
      try {
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(director)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const directorId = personResponse.data.results[0].id;
          discoverUrl += `&with_crew=${directorId}`;
        }
      } catch (personErr) {
        console.error('Error searching for director:', personErr.message);
      }
    }
    
    // Handle cast filter by using the with_cast parameter
    if (cast) {
      // First, we need to find the person ID for the cast member
      try {
        const personResponse = await axios.get(
          `${TMDB_BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(cast)}`
        );
        
        if (personResponse.data && personResponse.data.results && personResponse.data.results.length > 0) {
          // Get the first result (most relevant)
          const castId = personResponse.data.results[0].id;
          discoverUrl += `&with_cast=${castId}`;
        }
      } catch (personErr) {
        console.error('Error searching for cast member:', personErr.message);
      }
    }
    
    const response = await axios.get(discoverUrl);
    
    res.json(response.data);
  } catch (err) {
    console.error(err.message);
    // Mock pagination for fallback
    const pageSize = 24;
    const startIndex = (page - 1) * pageSize;
    const paginatedMovies = mockMovies.slice(startIndex, startIndex + pageSize);
    
    res.json({
      results: paginatedMovies,
      page: parseInt(page),
      total_pages: Math.ceil(mockMovies.length / pageSize),
      total_results: mockMovies.length
    });
  }
});

// @route   GET api/movies/:id
// @desc    Get movie by ID (MUST BE LAST to avoid conflicts)
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    // First check our database
    let movie = await Movie.findOne({ tmdbId: req.params.id });
    
    // If not in our database, fetch from TMDB API or use mock data
    if (!movie) {
      if (!TMDB_API_KEY || TMDB_API_KEY === 'your_tmdb_api_key_here') {
        // Return mock movie data
        const mockMovie = mockMovies.find(m => m.id.toString() === req.params.id) || mockMovies[0];
        return res.json({
          ...mockMovie,
          tmdbId: mockMovie.id,
          videos: { results: [] },
          similar: { results: mockMovies.filter(m => m.id !== mockMovie.id) }
        });
      }
      
      const response = await axios.get(
        `${TMDB_BASE_URL}/movie/${req.params.id}?api_key=${TMDB_API_KEY}&append_to_response=credits,videos,similar&language=en-US&region=US`
      );
      
      // Extract director from crew
      const director = response.data.credits.crew.find(
        (person) => person.job === 'Director'
      );
      
      // Extract cast (top 10) with full details
      const cast = response.data.credits.cast
        .slice(0, 10)
        .map((person) => ({
          id: person.id,
          name: person.name,
          character: person.character,
          profile_path: person.profile_path
        }));
      
      // Create movie object
      const movieData = {
        tmdbId: parseInt(response.data.id, 10) || 0,
        title: response.data.title,
        overview: response.data.overview,
        poster_path: response.data.poster_path,
        backdrop_path: response.data.backdrop_path,
        release_date: response.data.release_date,
        genres: response.data.genres.map((genre) => genre.name),
        runtime: response.data.runtime,
        vote_average: response.data.vote_average,
        vote_count: response.data.vote_count,
        popularity: response.data.popularity,
        director: director ? director.name : '',
        cast: cast
      };
      
      // Validate tmdbId before saving
      if (!movieData.tmdbId || isNaN(movieData.tmdbId)) {
        console.error('Invalid tmdbId:', response.data.id);
        return res.status(400).json({ msg: 'Invalid movie ID' });
      }
      
      // Save to our database for future requests
      movie = new Movie(movieData);
      await movie.save();
      
      // Add videos and similar movies to response
      movieData.videos = response.data.videos;
      movieData.similar = response.data.similar;
      
      return res.json(movieData);
    }
    
    // If movie is in our database, fetch additional data from TMDB API
    if (TMDB_API_KEY && TMDB_API_KEY !== 'your_tmdb_api_key_here') {
      const response = await axios.get(
        `${TMDB_BASE_URL}/movie/${req.params.id}?api_key=${TMDB_API_KEY}&append_to_response=videos,similar&language=en-US&region=US`
      );
      
      // Combine our database data with TMDB API data
      const movieData = movie.toObject();
      movieData.videos = response.data.videos;
      movieData.similar = response.data.similar;
      
      res.json(movieData);
    } else {
      // Return database movie with mock additional data
      const movieData = movie.toObject();
      movieData.videos = { results: [] };
      movieData.similar = { results: mockMovies.filter(m => m.id !== movie.tmdbId) };
      res.json(movieData);
    }
  } catch (err) {
    console.error(err.message);
    // Return mock movie as fallback
    const mockMovie = mockMovies.find(m => m.id.toString() === req.params.id) || mockMovies[0];
    res.json({
      ...mockMovie,
      tmdbId: mockMovie.id,
      videos: { results: [] },
      similar: { results: mockMovies.filter(m => m.id !== mockMovie.id) }
    });
  }
});

module.exports = router;