import axios from 'axios';

// Base API URL
const API_BASE_URL = '/api';

// Movie Service Class
class MovieService {
  // Fetch movie details by ID
  static async getMovieById(movieId) {
    try {
      const response = await axios.get(`${API_BASE_URL}/movies/${movieId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching movie details:', error);
      // Return a movie object with error information instead of throwing
      return {
        id: movieId,
        title: `Movie ${movieId}`,
        overview: 'Failed to load movie details. The movie may have been removed or is temporarily unavailable.',
        poster_path: null,
        error: true
      };
    }
  }

  // Fetch multiple movies by IDs
  static async getMoviesByIds(movieIds) {
    try {
      if (!Array.isArray(movieIds) || movieIds.length === 0) {
        return [];
      }
      
      const promises = movieIds.map(id => this.getMovieById(id));
      const movies = await Promise.all(promises);
      // Don't filter out movies with errors, as we want to display them with error information
      return movies;
    } catch (error) {
      console.error('Error fetching multiple movies:', error);
      // Return an empty array in case of complete failure
      return [];
    }
  }

  // Search movies
  static async searchMovies(query, page = 1) {
    try {
      if (!query) {
        throw new Error('Search query is required');
      }
      
      const response = await axios.get(`${API_BASE_URL}/movies/search?query=${encodeURIComponent(query)}&page=${page}`);
      return response.data;
    } catch (error) {
      console.error('Error searching movies:', error);
      throw new Error(`Failed to search movies: ${error.message}`);
    }
  }

  // Get movies by category
  static async getMoviesByCategory(category, page = 1) {
    try {
      if (!category) {
        throw new Error('Category is required');
      }
      
      const response = await axios.get(`${API_BASE_URL}/movies/${category}?page=${page}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching movies by category:', error);
      throw new Error(`Failed to fetch movies by category: ${error.message}`);
    }
  }

  // Get all genres
  static async getAllGenres() {
    try {
      const response = await axios.get(`${API_BASE_URL}/movies/genres/all`);
      return response.data;
    } catch (error) {
      console.error('Error fetching genres:', error);
      throw new Error(`Failed to fetch genres: ${error.message}`);
    }
  }

  // Get movies by genre
  static async getMoviesByGenre(genreId, page = 1) {
    try {
      if (!genreId) {
        throw new Error('Genre ID is required');
      }
      
      const response = await axios.get(`${API_BASE_URL}/movies/genre/${genreId}?page=${page}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching movies by genre:', error);
      throw new Error(`Failed to fetch movies by genre: ${error.message}`);
    }
  }
}

export default MovieService;