import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Container,
  Typography,
  Box,
  TextField,
  InputAdornment,
  IconButton,
  Grid,
  Pagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Paper,
  Button,
  Slider,
  Autocomplete,
  Alert
} from '@mui/material';
import { Search as SearchIcon, Clear } from '@mui/icons-material';
import MovieList from '../components/movies/MovieList';
import { debounce } from 'lodash';

const Search = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  const initialQuery = queryParams.get('query') || '';
  const initialPage = parseInt(queryParams.get('page')) || 1;
  const initialGenre = queryParams.get('genre') || '';
  const initialCategory = queryParams.get('category') || '';
  const initialYear = queryParams.get('year') || '';
  const initialRating = queryParams.get('rating') || '';
  const initialLanguage = queryParams.get('language') || '';
  const initialIndustry = queryParams.get('industry') || '';
  
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(0);
  const [genres, setGenres] = useState([]);
  const [selectedGenre, setSelectedGenre] = useState(initialGenre);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  // Removed actor search functionality
  const [year, setYear] = useState(initialYear);
  const [rating, setRating] = useState(initialRating);
  const [language, setLanguage] = useState(initialLanguage);
  const [industry, setIndustry] = useState(initialIndustry);
  const [director, setDirector] = useState('');
  const [cast, setCast] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Common languages
  const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'Hindi' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'ja', name: 'Japanese' },
    { code: 'ko', name: 'Korean' },
    { code: 'zh', name: 'Chinese' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'ru', name: 'Russian' },
    { code: 'ar', name: 'Arabic' }
  ];
  
  // Industries/regions
  const industries = [
    { code: '', name: 'All Industries' },
    { code: 'US', name: 'Hollywood (US)' },
    { code: 'IN', name: 'Bollywood (India)' },
    { code: 'GB', name: 'British (UK)' },
    { code: 'KR', name: 'Korean (South Korea)' },
    { code: 'JP', name: 'Japanese' },
    { code: 'FR', name: 'French' },
    { code: 'DE', name: 'German' },
    { code: 'IT', name: 'Italian' },
    { code: 'CN', name: 'Chinese' }
  ];
  
  // Categories
  const categories = [
    { id: '', name: 'All Categories' },
    { id: 'popular', name: 'Popular' },
    { id: 'top_rated', name: 'Top Rated' },
    { id: 'upcoming', name: 'Upcoming' },
    { id: 'trending', name: 'Trending' }
  ];

  // Memoize the genre options to prevent unnecessary re-renders
  const genreOptions = useMemo(() => {
    if (!Array.isArray(genres) || genres.length === 0) {
      return [<MenuItem key="no-genres" value="" disabled>No genres available</MenuItem>];
    }
    
    return genres.map((genre) => (
      <MenuItem key={genre.id} value={genre.id.toString()}>
        {genre.name}
      </MenuItem>
    ));
  }, [genres]);

  // Fetch genres on component mount
  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const { data } = await axios.get('/api/movies/genres/all');
        setGenres(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to fetch genres', err);
        setError('Failed to load genres. Please try again later.');
        setGenres([]);
      }
    };
    
    fetchGenres();
  }, []);

  // Fetch movies when URL search params change
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const query = params.get('query') || '';
    const category = params.get('category') || '';
    const genre = params.get('genre') || '';
    const currentPage = parseInt(params.get('page')) || 1;
    const yearParam = params.get('year') || '';
    const ratingParam = params.get('rating') || '';
    const languageParam = params.get('language') || '';
    const industryParam = params.get('industry') || '';
    const directorParam = params.get('director') || '';
    const castParam = params.get('cast') || '';

    console.log('URL Parameters:', {
      query,
      category,
      genre,
      currentPage,
      yearParam,
      ratingParam,
      languageParam,
      industryParam,
      directorParam,
      castParam
    });

    setSearchQuery(query);
    setSelectedCategory(category);
    setSelectedGenre(genre);
    // Removed actor search functionality
    setPage(currentPage);
    setYear(yearParam);
    setRating(ratingParam);
    setLanguage(languageParam);
    setIndustry(industryParam);
    setDirector(directorParam);
    setCast(castParam);

    const searchMovies = async () => {
      // If no search parameters are provided, default to popular movies
      if (!query && !genre && !category && !yearParam && !ratingParam && !languageParam && !industryParam && !directorParam && !castParam) {
        setLoading(true);
        setError(null);
        try {
          const { data } = await axios.get('/api/movies/category/popular', { params: { page: currentPage } });
          if (data.results) {
            setMovies(Array.isArray(data.results) ? data.results : []);
            setTotalPages(Math.min(data.total_pages || 1, 500));
          } else {
            setMovies(Array.isArray(data) ? data : []);
            setTotalPages(1);
          }
          setLoading(false);
        } catch (err) {
          console.error('Failed to fetch popular movies:', err);
          setError('Failed to fetch movies. Please check your connection and try again.');
          setMovies([]);
          setTotalPages(0);
          setLoading(false);
        }
        return;
      }
      
      setLoading(true);
      setError(null);

      try {
        let endpoint;
        const requestParams = { page: currentPage };
        
        if (query) {
          // Regular movie search with filters
          endpoint = `/api/movies/search`;
          requestParams.query = query;
        } else if (genre) {
          endpoint = `/api/movies/genre/${genre}`;
        } else if (category) {
          endpoint = `/api/movies/${category}`;
        } else {
          // Discover movies with filters
          endpoint = `/api/movies/discover`;
        }
        
        // Add filters to request params
        if (yearParam) requestParams.year = yearParam;
        if (ratingParam) requestParams.rating = ratingParam;
        // Only add language parameter if it's specifically selected
        // When no language is selected, we want both en and hi (handled by backend)
        if (languageParam) requestParams.language = languageParam;
        // Only add region parameter if it's not empty (not "All Industries")
        if (industryParam) requestParams.region = industryParam;
        if (directorParam) requestParams.director = directorParam;
        if (castParam) requestParams.cast = castParam;
        // Note: genre is already part of the URL for genre endpoint, but we still need to pass other filters
        
        console.log('Request to backend:', { endpoint, requestParams });
        
        const { data } = await axios.get(endpoint, { params: requestParams });
        
        // Handle both possible response formats
        if (data.results) {
          setMovies(Array.isArray(data.results) ? data.results : []);
          setTotalPages(Math.min(data.total_pages || 1, 500));
        } else {
          setMovies(Array.isArray(data) ? data : []);
          setTotalPages(1);
        }
        
        setLoading(false);
      } catch (err) {
        console.error('Failed to fetch movies:', err);
        setError('Failed to fetch movies. Please check your connection and try again.');
        setMovies([]);
        setTotalPages(0);
        setLoading(false);
      }
    };
    
    searchMovies();
  }, [location.search]);
  
  // Removed actor search functionality
  
  const updateUrl = (newParams) => {
    const params = new URLSearchParams();
    Object.entries(newParams).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    navigate(`/search?${params.toString()}`, { replace: true });
  };
  
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };
  
  // Create debounced search function
  const debouncedSearch = useRef(
    debounce((query) => {
      const params = new URLSearchParams(location.search);
      if (query) {
        params.set('query', query);
      } else {
        params.delete('query');
      }
      params.set('page', '1');
      navigate(`/search?${params.toString()}`);
    }, 500)
  ).current;
  
  // Use debounced search when typing
  useEffect(() => {
    if (searchQuery !== initialQuery) {
      debouncedSearch(searchQuery);
    }
  }, [searchQuery, debouncedSearch, initialQuery]);
  
  const handleClearSearch = () => {
    setSearchQuery('');
    updateUrl({ query: '' });
  };
  
  const handlePageChange = (event, value) => {
    const params = new URLSearchParams(location.search);
    params.set('page', value.toString());
    navigate(`/search?${params.toString()}`);
    window.scrollTo(0, 0);
  };
  
  const handleGenreChange = (event) => {
    const genreValue = event.target.value;
    setSelectedGenre(genreValue);
    
    // Preserve existing search parameters
    const params = new URLSearchParams(location.search);
    if (genreValue) {
      params.set('genre', genreValue);
    } else {
      params.delete('genre');
    }
    
    // Preserve all other parameters
    // If no language is selected, ensure we include both Hollywood and Bollywood
    // This is handled by the backend - we only send language if specifically selected
    if (language) {
      params.set('language', language);
    } else {
      params.delete('language');
    }
    if (industry) params.set('industry', industry);
    if (director) params.set('director', director);
    if (selectedCategory) params.set('category', selectedCategory);
    if (year) params.set('year', year);
    if (rating) params.set('rating', rating);
    if (searchQuery) params.set('query', searchQuery);
    
    // Reset page to 1 when changing genre
    params.set('page', '1');
    navigate(`/search?${params.toString()}`);
  };
  
  const handleCategoryChange = (event) => {
    const categoryValue = event.target.value;
    setSelectedCategory(categoryValue);
    
    // Preserve existing search parameters
    const params = new URLSearchParams(location.search);
    if (categoryValue) {
      params.set('category', categoryValue);
    } else {
      params.delete('category');
    }
    
    // Ensure all parameters are preserved when changing category
    // If no language is selected, ensure we include both Hollywood and Bollywood
    // This is handled by the backend - we only send language if specifically selected
    if (language) {
      params.set('language', language);
    } else {
      params.delete('language');
    }
    if (industry) params.set('industry', industry);
    if (selectedGenre) params.set('genre', selectedGenre);
    if (director) params.set('director', director);
    if (year) params.set('year', year);
    if (rating) params.set('rating', rating);
    if (searchQuery) params.set('query', searchQuery);
    
    // Reset page to 1 when changing category
    params.set('page', '1');
    navigate(`/search?${params.toString()}`);
  };
  
  // Removed actor search functionality
  // Removed unused functions: handleSearchTypeChange, searchMoviesByActor, handleDirectorChange
  
  // Handle industry change with special logic for Bollywood
  const handleIndustryChange = (event, newValue) => {
    const industryValue = newValue ? newValue.code : '';
    setIndustry(industryValue);
    
    // If Bollywood is selected, automatically set language to Hindi
    if (industryValue === 'IN') {
      setLanguage('hi');
    }
    
    // Preserve existing search parameters
    const params = new URLSearchParams(location.search);
    if (industryValue) {
      params.set('industry', industryValue);
    } else {
      params.delete('industry');
    }
    
    // Set language to Hindi for Bollywood, otherwise preserve existing language
    if (industryValue === 'IN') {
      params.set('language', 'hi');
    } else if (language && language !== 'hi') {
      params.set('language', language);
    } else if (!industryValue) {
      // When clearing industry, also clear language if it was auto-set for Bollywood
      params.delete('language');
    }
    
    // Preserve all other important filters
    if (selectedGenre) params.set('genre', selectedGenre);
    if (director) params.set('director', director);
    if (selectedCategory) params.set('category', selectedCategory);
    if (year) params.set('year', year);
    if (rating) params.set('rating', rating);
    if (searchQuery) params.set('query', searchQuery);
    
    // Reset page to 1 when changing industry
    params.set('page', '1');
    navigate(`/search?${params.toString()}`);
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    const params = {
      query: searchQuery,
      genre: selectedGenre,
      category: selectedCategory,
      year: year,
      rating: rating,
      language: language, // Will be removed if empty by the filter below
      industry: industry,
      director: director,
      cast: cast,
      page: '1'
    };
    
    // Remove empty parameters
    Object.keys(params).forEach(key => {
      if (!params[key]) delete params[key];
    });
    
    updateUrl(params);
  };
  
  const handleRatingChange = (event, newValue) => {
    setRating(newValue.toString());
    
    // Update URL immediately when rating changes
    const params = new URLSearchParams(location.search);
    if (newValue > 0) {
      params.set('rating', newValue.toString());
    } else {
      params.delete('rating');
    }
    
    // Preserve all other parameters
    if (year) params.set('year', year);
    if (language) params.set('language', language);
    if (industry) params.set('industry', industry);
    if (director) params.set('director', director);
    if (cast) params.set('cast', cast);
    if (selectedGenre) params.set('genre', selectedGenre);
    if (selectedCategory) params.set('category', selectedCategory);
    if (searchQuery) params.set('query', searchQuery);
    
    params.set('page', '1');
    navigate(`/search?${params.toString()}`);
  };
  
  const resetFilters = () => {
    setYear('');
    setRating('');
    setLanguage('');
    setIndustry('');
    setDirector('');
    setCast('');
    setSelectedGenre('');
    setSelectedCategory('');
    
    const params = new URLSearchParams(location.search);
    params.delete('year');
    params.delete('rating');
    params.delete('language');
    params.delete('industry');
    params.delete('director');
    params.delete('cast');
    params.delete('genre');
    params.delete('category');
    navigate(`/search?${params.toString()}`, { replace: true });
  };
  
  // Get page title based on category and search type
  const getPageTitle = () => {
    if (selectedCategory === 'popular') return 'Popular Movies';
    if (selectedCategory === 'top_rated') return 'Top Rated Movies';
    if (selectedCategory === 'upcoming') return 'Upcoming Movies';
    if (selectedCategory === 'trending') return 'Trending Movies';
    if (searchQuery) {
      return `Search Results for "${searchQuery}"`;
    }
    if (selectedGenre) {
      const genreName = genres.find(g => g.id.toString() === selectedGenre)?.name || 'Genre';
      return `${genreName} Movies`;
    }
    return 'Discover Movies';
  };

  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        {getPageTitle()}
      </Typography>
      
      <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
        <Box component="form" onSubmit={handleSubmit} sx={{ mb: 4 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12}>
              <input type="hidden" value="movie" />
            </Grid>
            
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Search for movies"
                variant="outlined"
                value={searchQuery}
                onChange={handleSearchChange}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                  endAdornment: searchQuery && (
                    <InputAdornment position="end">
                      <IconButton onClick={handleClearSearch} edge="end">
                        <Clear />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth variant="outlined">
                <InputLabel id="genre-select-label">Genre</InputLabel>
                <Select
                  labelId="genre-select-label"
                  id="genre-select"
                  value={selectedGenre}
                  onChange={handleGenreChange}
                  label="Genre"
                >
                  <MenuItem value="">
                    <em>All Genres</em>
                  </MenuItem>
                  {genreOptions}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth variant="outlined">
                <InputLabel id="category-select-label">Category</InputLabel>
                <Select
                  labelId="category-select-label"
                  id="category-select"
                  value={selectedCategory}
                  onChange={handleCategoryChange}
                  label="Category"
                >
                  {categories.map((category) => (
                    <MenuItem key={category.id} value={category.id}>
                      {category.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <Button
                type="submit"
                variant="contained"
                fullWidth
                sx={{ height: 56 }}
                disabled={!searchQuery.trim() && !selectedGenre && !selectedCategory && !year && !rating && !industry && !director && !cast} // Disable if no search criteria (language is not required)
              >
                Search
              </Button>
            </Grid>
            
            {/* Advanced Filters Toggle */}
            <Grid item xs={12}>
              <Button 
                onClick={() => setShowFilters(!showFilters)}
                variant="outlined"
                fullWidth
              >
                {showFilters ? 'Hide Advanced Filters' : 'Show Advanced Filters'}
              </Button>
            </Grid>
            
            {/* Advanced Filters */}
            {showFilters && (
              <>
                <Grid item xs={12} md={3}>
                  <TextField
                    fullWidth
                    label="Year"
                    variant="outlined"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="e.g., 2020"
                  />
                </Grid>
                {/* Hide language selection when Bollywood is selected */}
                {industry !== 'IN' && (
                  <Grid item xs={12} md={3}>
                    <Autocomplete
                      options={languages}
                      getOptionLabel={(option) => option.name}
                      value={languages.find(lang => lang.code === language) || null}
                      onChange={(event, newValue) => setLanguage(newValue ? newValue.code : '')}
                      renderInput={(params) => (
                        <TextField 
                          {...params} 
                          label="Language" 
                          variant="outlined" 
                          placeholder="Select language"
                          helperText={!languages.length ? "Languages not available" : ""}
                        />
                      )}
                      noOptionsText="No languages available"
                    />
                  </Grid>
                )}
                <Grid item xs={12} md={3}>
                  <Autocomplete
                    options={industries}
                    getOptionLabel={(option) => option.name}
                    value={industries.find(ind => ind.code === industry) || industries[0]}
                    onChange={handleIndustryChange}
                    renderInput={(params) => (
                      <TextField 
                        {...params} 
                        label="Industry" 
                        variant="outlined" 
                        placeholder="Select industry"
                        helperText={!industries.length ? "Industries not available" : ""}
                      />
                    )}
                    noOptionsText="No industries available"
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <TextField
                    fullWidth
                    label="Director"
                    variant="outlined"
                    value={director}
                    onChange={(e) => setDirector(e.target.value)}
                    placeholder="Director name"
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <TextField
                    fullWidth
                    label="Cast"
                    variant="outlined"
                    value={cast}
                    onChange={(e) => setCast(e.target.value)}
                    placeholder="Actor name"
                  />
                </Grid>
                <Grid item xs={12}>
                  <Typography gutterBottom>Minimum Rating: {rating || 0}</Typography>
                  <Slider
                    value={rating ? parseInt(rating) : 0}
                    onChange={handleRatingChange}
                    aria-labelledby="rating-slider"
                    valueLabelDisplay="auto"
                    step={1}
                    marks
                    min={0}
                    max={10}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Button 
                    onClick={resetFilters}
                    variant="outlined"
                    color="secondary"
                  >
                    Reset Filters
                  </Button>
                </Grid>
              </>
            )}
          </Grid>
        </Box>
        
        {/* Actor search functionality removed */}
        {/* Industry change handler removed as it's handled in the Autocomplete component */}
        {/* Director change handler removed as it's handled in the TextField component */}
      </Paper>
      
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Box sx={{ my: 4 }}>
          <Alert severity="error">{error}</Alert>
        </Box>
      ) : movies.length > 0 ? (
        <>
          <Typography variant="h6" gutterBottom>
            {searchQuery ? `Search results for "${searchQuery}"` : 'Browse movies'}
            {selectedGenre && genres.length > 0 && ` in ${genres.find(g => g.id.toString() === selectedGenre)?.name}`}
            {selectedCategory && categories.find(c => c.id === selectedCategory) && ` - ${categories.find(c => c.id === selectedCategory)?.name}`}
          </Typography>
          
          <MovieList movies={movies} />
          
          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination 
                count={totalPages} 
                page={page} 
                onChange={handlePageChange} 
                color="primary" 
                size="large"
              />
            </Box>
          )}
        </>
      ) : (
        <Box sx={{ textAlign: 'center', my: 4 }}>
          <Typography variant="h6" color="text.secondary">
            No movies found matching your criteria
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
            Try adjusting your filters or search terms
          </Typography>
          <Button 
            variant="contained" 
            sx={{ mt: 2 }}
            onClick={() => {
              navigate('/search');
              setSearchQuery('');
              setSelectedGenre('');
              setSelectedCategory('');
              setLanguage('');
              setIndustry('');
              setDirector('');
              setYear('');
              setRating('');
            }}
          >
            Clear All Filters
          </Button>
        </Box>
      )}
    </Container>
  );
};

export default React.memo(Search);