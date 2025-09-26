// =============================================================================
// Configuration and Global Variables
// =============================================================================

const CONFIG = {
    // OMDB API Configuration
    API_KEY: '87252fa6', // Working OMDB API key
    BASE_URL: 'https://www.omdbapi.com',
    FALLBACK_IMAGE: 'https://via.placeholder.com/300x450?text=No+Image',
    
    // Movie Data Source
    MOVIE_DATA_URL: './movie-data.json',
    
    // Pagination
    ITEMS_PER_PAGE: 10,
    MAX_PAGES: 10,
    
    // LocalStorage Keys
    STORAGE_KEYS: {
        REVIEWS: 'popcorn_reviews',
        FAVORITES: 'popcorn_favorites',
        USER_RATINGS: 'popcorn_user_ratings'
    }
};

// Global variable to store movie data loaded from JSON
let MOVIE_DATA = {
    categories: {
        popular: [],
        'new-releases': [],
        bollywood: [],
        action: [],
        comedy: [],
        horror: [],
        'sci-fi': []
    }
};

// Global state management
const AppState = {
    currentPage: 'home',
    currentMovieId: null,
    currentSearchQuery: '',
    currentCategory: 'new-releases', // Changed default to new-releases for priority
    currentFilters: {
        genre: '',
        year: '',
        sort: 'popularity.desc'
    },
    movies: {
        'new-releases': [],
        bollywood: [],
        action: [],
        comedy: [],
        horror: [],
        'sci-fi': [],
        popular: []
    },
    currentPageNumber: {
        'new-releases': 1,
        bollywood: 1,
        action: 1,
        comedy: 1,
        horror: 1,
        'sci-fi': 1,
        popular: 1
    },
    totalPages: {
        'new-releases': 1,
        bollywood: 1,
        action: 1,
        comedy: 1,
        horror: 1,
        'sci-fi': 1,
        popular: 1
    },
    isLoading: false,
    searchSuggestions: [],
    editingReviewId: null
};

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Creates a debounced version of a function
 * @param {Function} func - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(func, delay) {
    let timeoutId;
    return function (...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
}

/**
 * Formats a date string to a readable format
 * @param {string} dateString - Date string to format
 * @returns {string} Formatted date
 */
function formatDate(dateString) {
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

/**
 * Truncates text to specified length with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated text
 */
function truncateText(text, maxLength) {
    if (!text) return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
}

/**
 * Shows notification toast
 * @param {string} message - Message to display
 * @param {string} type - Type of notification (success, error)
 */
function showNotification(message, type = 'success') {
    const toast = document.getElementById('notification-toast');
    const messageEl = document.getElementById('notification-message');
    
    messageEl.textContent = message;
    toast.className = `notification-toast show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

/**
 * Shows/hides loading spinner
 * @param {boolean} show - Whether to show the spinner
 */
function toggleLoading(show) {
    const spinner = document.getElementById('loading-spinner');
    AppState.isLoading = show;
    
    if (show) {
        spinner.classList.add('active');
    } else {
        spinner.classList.remove('active');
    }
}

// =============================================================================
// Movie Data Loading Functions
// =============================================================================

/**
 * Loads movie data from JSON file
 * @returns {Promise<Object>} Movie data object
 */
async function loadMovieData() {
    try {
        console.log('Loading movie data from JSON file...');
        const response = await fetch(CONFIG.MOVIE_DATA_URL);
        if (!response.ok) {
            throw new Error(`Failed to load movie data: ${response.status}`);
        }
        const data = await response.json();
        MOVIE_DATA = data;
        console.log('Movie data loaded successfully:', data.metadata);
        return data;
    } catch (error) {
        console.error('Error loading movie data:', error);
        // Fallback to default data structure
        MOVIE_DATA = {
            categories: {
                popular: ['tt0111161', 'tt0068646', 'tt0071562', 'tt0468569', 'tt0050083'],
                'new-releases': ['tt6334354', 'tt4154796', 'tt1877830', 'tt7286456', 'tt8503618'],
                bollywood: ['tt0169102', 'tt0456144', 'tt1187043', 'tt0367110', 'tt1010048'],
                action: ['tt0468569', 'tt0076759', 'tt0133093', 'tt0137523', 'tt0120737'],
                comedy: ['tt0107290', 'tt0110912', 'tt0317248', 'tt0499549', 'tt1049413'],
                horror: ['tt0081505', 'tt0120663', 'tt0367594', 'tt1179904', 'tt1922777'],
                'sci-fi': ['tt0083658', 'tt0099685', 'tt0080684', 'tt0133093', 'tt0816692']
            }
        };
        console.warn('Using fallback movie data');
        return MOVIE_DATA;
    }
}

/**
 * Gets movie IDs for a specific category
 * @param {string} category - Category name
 * @returns {Array} Array of movie IDs
 */
function getMovieIds(category) {
    const categoryKey = category === 'new-releases' ? 'new-releases' : 
                       category === 'sci-fi' ? 'sci-fi' : category;
    return MOVIE_DATA.categories[categoryKey] || [];
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * Makes a request to the OMDB API
 * @param {Object} params - Query parameters
 * @returns {Promise<Object>} API response data
 */
async function makeAPIRequest(params = {}) {
    const apiUrl = new URL(CONFIG.BASE_URL);
    
    // Add API key to all requests
    apiUrl.searchParams.append('apikey', CONFIG.API_KEY);
    
    Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined && params[key] !== '') {
            apiUrl.searchParams.append(key, params[key]);
        }
    });
    
    console.log('Making API request to:', apiUrl.toString());
    
    try {
        const response = await fetch(apiUrl);
        console.log('API Response status:', response.status);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('API Error Response:', errorText);
            throw new Error(`API request failed: ${response.status} - ${errorText}`);
        }
        
        const data = await response.json();
        console.log('API Response data:', data);
        
        // Check for OMDB API specific errors
        if (data.Response === 'False') {
            throw new Error(data.Error || 'Movie not found');
        }
        
        return data;
    } catch (error) {
        console.error('API Error details:', error);
        
        // Check if it's a CORS or network error
        if (error.message.includes('fetch')) {
            showNotification('Network error. Please check your internet connection and try again.', 'error');
        } else {
            showNotification(`Failed to load data: ${error.message}`, 'error');
        }
        
        throw error;
    }
}

/**
 * Fetches popular movies using predefined IMDB IDs
 * @param {number} page - Page number
 * @returns {Promise<Object>} Movies data
 */
async function fetchPopularMovies(page = 1) {
    const startIndex = (page - 1) * CONFIG.ITEMS_PER_PAGE;
    const endIndex = startIndex + CONFIG.ITEMS_PER_PAGE;
    const movieIds = getMovieIds('popular').slice(startIndex, endIndex);
    
    if (movieIds.length === 0) {
        return { results: [], total_pages: Math.ceil(getMovieIds('popular').length / CONFIG.ITEMS_PER_PAGE) };
    }
    
    console.log('Fetching popular movies for page:', page, 'Movie IDs:', movieIds);
    
    // Fetch each movie individually using OMDB API
    const moviePromises = movieIds.map(async (imdbId) => {
        try {
            const movie = await makeAPIRequest({ i: imdbId, plot: 'full' });
            return formatOMDBMovie(movie);
        } catch (error) {
            console.error(`Failed to fetch movie ${imdbId}:`, error);
            return null;
        }
    });
    
    const movies = await Promise.all(moviePromises);
    const validMovies = movies.filter(movie => movie !== null);
    
    return {
        results: validMovies,
        total_pages: Math.ceil(getMovieIds('popular').length / CONFIG.ITEMS_PER_PAGE),
        page: page
    };
}

/**
 * Fetches new release movies using predefined IMDB IDs
 * @param {number} page - Page number
 * @returns {Promise<Object>} Movies data
 */
async function fetchNewReleaseMovies(page = 1) {
    const startIndex = (page - 1) * CONFIG.ITEMS_PER_PAGE;
    const endIndex = startIndex + CONFIG.ITEMS_PER_PAGE;
    const movieIds = getMovieIds('new-releases').slice(startIndex, endIndex);
    
    if (movieIds.length === 0) {
        return { results: [], total_pages: Math.ceil(getMovieIds('new-releases').length / CONFIG.ITEMS_PER_PAGE) };
    }
    
    console.log('Fetching new release movies for page:', page, 'Movie IDs:', movieIds);
    
    // Fetch each movie individually using OMDB API
    const moviePromises = movieIds.map(async (imdbId) => {
        try {
            const movie = await makeAPIRequest({ i: imdbId, plot: 'full' });
            return formatOMDBMovie(movie);
        } catch (error) {
            console.error(`Failed to fetch movie ${imdbId}:`, error);
            return null;
        }
    });
    
    const movies = await Promise.all(moviePromises);
    const validMovies = movies.filter(movie => movie !== null);
    
    return {
        results: validMovies,
        total_pages: Math.ceil(getMovieIds('new-releases').length / CONFIG.ITEMS_PER_PAGE),
        page: page
    };
}

/**
 * Fetches Bollywood movies using predefined IMDB IDs
 * @param {number} page - Page number
 * @returns {Promise<Object>} Movies data
 */
async function fetchBollywoodMovies(page = 1) {
    const startIndex = (page - 1) * CONFIG.ITEMS_PER_PAGE;
    const endIndex = startIndex + CONFIG.ITEMS_PER_PAGE;
    const movieIds = getMovieIds('bollywood').slice(startIndex, endIndex);
    
    if (movieIds.length === 0) {
        return { results: [], total_pages: Math.ceil(getMovieIds('bollywood').length / CONFIG.ITEMS_PER_PAGE) };
    }
    
    console.log('Fetching Bollywood movies for page:', page, 'Movie IDs:', movieIds);
    
    // Fetch each movie individually using OMDB API
    const moviePromises = movieIds.map(async (imdbId) => {
        try {
            const movie = await makeAPIRequest({ i: imdbId, plot: 'full' });
            return formatOMDBMovie(movie);
        } catch (error) {
            console.error(`Failed to fetch movie ${imdbId}:`, error);
            return null;
        }
    });
    
    const movies = await Promise.all(moviePromises);
    const validMovies = movies.filter(movie => movie !== null);
    
    return {
        results: validMovies,
        total_pages: Math.ceil(getMovieIds('bollywood').length / CONFIG.ITEMS_PER_PAGE),
        page: page
    };
}

/**
 * Fetches Action movies using pre-defined IMDb IDs
 * @param {number} page - Page number
 * @returns {Promise<Object>} Action movies data
 */
async function fetchActionMovies(page = 1) {
    const startIndex = (page - 1) * CONFIG.ITEMS_PER_PAGE;
    const endIndex = startIndex + CONFIG.ITEMS_PER_PAGE;
    const movieIds = getMovieIds('action').slice(startIndex, endIndex);
    
    if (movieIds.length === 0) {
        return { results: [], total_pages: Math.ceil(getMovieIds('action').length / CONFIG.ITEMS_PER_PAGE) };
    }
    
    console.log('Fetching Action movies for page:', page, 'Movie IDs:', movieIds);
    
    const moviePromises = movieIds.map(async (imdbId) => {
        try {
            const movie = await makeAPIRequest({ i: imdbId, plot: 'full' });
            return formatOMDBMovie(movie);
        } catch (error) {
            console.error(`Failed to fetch movie ${imdbId}:`, error);
            return null;
        }
    });
    
    const movies = await Promise.all(moviePromises);
    const validMovies = movies.filter(movie => movie !== null);
    
    return {
        results: validMovies,
        total_pages: Math.ceil(getMovieIds('action').length / CONFIG.ITEMS_PER_PAGE),
        page: page
    };
}

/**
 * Fetches Comedy movies using pre-defined IMDb IDs
 * @param {number} page - Page number
 * @returns {Promise<Object>} Comedy movies data
 */
async function fetchComedyMovies(page = 1) {
    const startIndex = (page - 1) * CONFIG.ITEMS_PER_PAGE;
    const endIndex = startIndex + CONFIG.ITEMS_PER_PAGE;
    const movieIds = getMovieIds('comedy').slice(startIndex, endIndex);
    
    if (movieIds.length === 0) {
        return { results: [], total_pages: Math.ceil(getMovieIds('comedy').length / CONFIG.ITEMS_PER_PAGE) };
    }
    
    console.log('Fetching Comedy movies for page:', page, 'Movie IDs:', movieIds);
    
    const moviePromises = movieIds.map(async (imdbId) => {
        try {
            const movie = await makeAPIRequest({ i: imdbId, plot: 'full' });
            return formatOMDBMovie(movie);
        } catch (error) {
            console.error(`Failed to fetch movie ${imdbId}:`, error);
            return null;
        }
    });
    
    const movies = await Promise.all(moviePromises);
    const validMovies = movies.filter(movie => movie !== null);
    
    return {
        results: validMovies,
        total_pages: Math.ceil(getMovieIds('comedy').length / CONFIG.ITEMS_PER_PAGE),
        page: page
    };
}

/**
 * Fetches Horror movies using pre-defined IMDb IDs
 * @param {number} page - Page number
 * @returns {Promise<Object>} Horror movies data
 */
async function fetchHorrorMovies(page = 1) {
    const startIndex = (page - 1) * CONFIG.ITEMS_PER_PAGE;
    const endIndex = startIndex + CONFIG.ITEMS_PER_PAGE;
    const movieIds = getMovieIds('horror').slice(startIndex, endIndex);
    
    if (movieIds.length === 0) {
        return { results: [], total_pages: Math.ceil(getMovieIds('horror').length / CONFIG.ITEMS_PER_PAGE) };
    }
    
    console.log('Fetching Horror movies for page:', page, 'Movie IDs:', movieIds);
    
    const moviePromises = movieIds.map(async (imdbId) => {
        try {
            const movie = await makeAPIRequest({ i: imdbId, plot: 'full' });
            return formatOMDBMovie(movie);
        } catch (error) {
            console.error(`Failed to fetch movie ${imdbId}:`, error);
            return null;
        }
    });
    
    const movies = await Promise.all(moviePromises);
    const validMovies = movies.filter(movie => movie !== null);
    
    return {
        results: validMovies,
        total_pages: Math.ceil(getMovieIds('horror').length / CONFIG.ITEMS_PER_PAGE),
        page: page
    };
}

/**
 * Fetches Sci-Fi movies using pre-defined IMDb IDs
 * @param {number} page - Page number
 * @returns {Promise<Object>} Sci-Fi movies data
 */
async function fetchSciFiMovies(page = 1) {
    const startIndex = (page - 1) * CONFIG.ITEMS_PER_PAGE;
    const endIndex = startIndex + CONFIG.ITEMS_PER_PAGE;
    const movieIds = getMovieIds('sci-fi').slice(startIndex, endIndex);
    
    if (movieIds.length === 0) {
        return { results: [], total_pages: Math.ceil(getMovieIds('sci-fi').length / CONFIG.ITEMS_PER_PAGE) };
    }
    
    console.log('Fetching Sci-Fi movies for page:', page, 'Movie IDs:', movieIds);
    
    const moviePromises = movieIds.map(async (imdbId) => {
        try {
            const movie = await makeAPIRequest({ i: imdbId, plot: 'full' });
            return formatOMDBMovie(movie);
        } catch (error) {
            console.error(`Failed to fetch movie ${imdbId}:`, error);
            return null;
        }
    });
    
    const movies = await Promise.all(moviePromises);
    const validMovies = movies.filter(movie => movie !== null);
    
    return {
        results: validMovies,
        total_pages: Math.ceil(getMovieIds('sci-fi').length / CONFIG.ITEMS_PER_PAGE),
        page: page
    };
}

/**
 * Searches for movies using OMDB search API
 * @param {string} query - Search query
 * @param {number} page - Page number
 * @returns {Promise<Object>} Search results
 */
async function searchMovies(query, page = 1) {
    console.log('Searching for movies:', query, 'Page:', page);
    
    try {
        const data = await makeAPIRequest({ 
            s: query, 
            type: 'movie',
            page: page
        });
        
        if (!data.Search) {
            return { results: [], total_pages: 0, page: page };
        }
        
        // Fetch detailed info for each movie
        const detailedMovies = await Promise.all(
            data.Search.slice(0, CONFIG.ITEMS_PER_PAGE).map(async (movie) => {
                try {
                    const detailedMovie = await makeAPIRequest({ i: movie.imdbID, plot: 'full' });
                    return formatOMDBMovie(detailedMovie);
                } catch (error) {
                    console.error(`Failed to fetch details for ${movie.imdbID}:`, error);
                    return formatOMDBSearchResult(movie);
                }
            })
        );
        
        return {
            results: detailedMovies,
            total_pages: Math.ceil(parseInt(data.totalResults || 0) / CONFIG.ITEMS_PER_PAGE),
            page: page
        };
    } catch (error) {
        console.warn('Search API failed, using popular movies as fallback');
        return await fetchPopularMovies(page);
    }
}

/**
 * Discovers movies with filters (fallback to popular movies for OMDB)
 * @param {Object} filters - Filter options
 * @param {number} page - Page number
 * @returns {Promise<Object>} Discovered movies
 */
async function discoverMovies(filters = {}, page = 1) {
    // IMDB API doesn't support filtering, so return popular movies
    console.log('IMDB API does not support filtering, returning popular movies');
    return await fetchPopularMovies(page);
}

/**
 * Fetches detailed movie information
 * @param {string} movieId - Movie IMDB ID
 * @returns {Promise<Object>} Movie details
 */
async function fetchMovieDetails(movieId) {
    console.log('Fetching movie details for:', movieId);
    
    try {
        const data = await makeAPIRequest({ 
            i: movieId, 
            plot: 'full' 
        });
        
        return formatOMDBMovie(data);
    } catch (error) {
        console.error('Failed to fetch movie details:', error);
        throw error;
    }
}

/**
 * Gets movie image URL
 * @param {string} imageUrl - Image URL from OMDB
 * @returns {string} Full image URL or fallback
 */
function getImageURL(imageUrl) {
    if (!imageUrl || imageUrl === 'N/A') return CONFIG.FALLBACK_IMAGE;
    return imageUrl;
}

/**
 * Formats OMDB movie data to match expected structure
 * @param {Object} movie - Raw OMDB movie data
 * @returns {Object} Formatted movie data
 */
function formatOMDBMovie(movie) {
    return {
        id: movie.imdbID,
        title: movie.Title || 'Unknown Title',
        release_date: movie.Released || 'Unknown',
        overview: movie.Plot || 'No overview available',
        poster_path: movie.Poster && movie.Poster !== 'N/A' ? movie.Poster : null,
        vote_average: movie.imdbRating && movie.imdbRating !== 'N/A' ? parseFloat(movie.imdbRating) : 0,
        vote_count: movie.imdbVotes && movie.imdbVotes !== 'N/A' ? parseInt(movie.imdbVotes.replace(/,/g, '')) : 0,
        genre_ids: movie.Genre ? movie.Genre.split(', ').map(genre => getGenreId(genre)) : [],
        genres: movie.Genre ? movie.Genre.split(', ').map(name => ({ name })) : [],
        runtime: movie.Runtime && movie.Runtime !== 'N/A' ? parseInt(movie.Runtime) : 0,
        director: movie.Director || 'Unknown',
        actors: movie.Actors || 'Unknown',
        year: movie.Year || 'Unknown',
        rated: movie.Rated || 'Not Rated',
        language: movie.Language || 'Unknown',
        country: movie.Country || 'Unknown',
        awards: movie.Awards || 'No awards',
        metascore: movie.Metascore && movie.Metascore !== 'N/A' ? parseInt(movie.Metascore) : null,
        boxoffice: movie.BoxOffice || 'Unknown',
        // Enhanced fields from OMDB
        writer: movie.Writer || 'Unknown',
        production: movie.Production || 'Unknown',
        website: movie.Website || null,
        dvd_release: movie.DVD || 'Unknown',
        type: movie.Type || 'movie',
        total_seasons: movie.totalSeasons || null,
        // Additional computed fields
        cast: movie.Actors ? movie.Actors.split(', ').map(name => ({
            name: name.trim(),
            character: 'Actor'
        })) : [],
        crew: [
            ...(movie.Director && movie.Director !== 'N/A' ? 
                movie.Director.split(', ').map(name => ({ name: name.trim(), job: 'Director' })) : []
            ),
            ...(movie.Writer && movie.Writer !== 'N/A' ? 
                movie.Writer.split(', ').map(name => ({ name: name.trim(), job: 'Writer' })) : []
            )
        ],
        ratings: movie.Ratings || [],
        imdb_url: movie.imdbID ? `https://www.imdb.com/title/${movie.imdbID}/` : null,
        // User engagement data (will be populated from local storage)
        user_rating: null,
        is_favorite: false,
        user_reviews_count: 0
    };
}

/**
 * Formats OMDB search result to match expected structure
 * @param {Object} movie - Raw OMDB search result
 * @returns {Object} Formatted movie data
 */
function formatOMDBSearchResult(movie) {
    return {
        id: movie.imdbID,
        title: movie.Title || 'Unknown Title',
        release_date: movie.Year || 'Unknown',
        overview: 'Click for more details',
        poster_path: movie.Poster && movie.Poster !== 'N/A' ? movie.Poster : null,
        vote_average: 0,
        vote_count: 0,
        genre_ids: [],
        type: movie.Type || 'movie'
    };
}

/**
 * Gets genre ID by name (reverse mapping for OMDB)
 * @param {string} genreName - Genre name
 * @returns {number} Genre ID
 */
function getGenreId(genreName) {
    const genreMap = {
        'Action': 28, 'Adventure': 12, 'Animation': 16, 'Comedy': 35,
        'Crime': 80, 'Documentary': 99, 'Drama': 18, 'Family': 10751,
        'Fantasy': 14, 'History': 36, 'Horror': 27, 'Music': 10402,
        'Mystery': 9648, 'Romance': 10749, 'Science Fiction': 878, 'Sci-Fi': 878,
        'TV Movie': 10770, 'Thriller': 53, 'War': 10752, 'Western': 37
    };
    return genreMap[genreName] || 0;
}

// Remove old IMDB formatting functions - they are no longer needed with OMDB API

// Old IMDB functions removed - using OMDB API now

/**
 * Tests API connectivity
 * @returns {Promise<boolean>} API connectivity status
 */
async function testAPIConnectivity() {
    try {
        console.log('Testing OMDB API connectivity...');
        // Test with a simple movie lookup using OMDB API
        const testResponse = await makeAPIRequest({ i: 'tt0111161' }); // Test with The Shawshank Redemption
        if (testResponse && testResponse.Title) {
            console.log('OMDB API connectivity test passed');
            return true;
        } else {
            throw new Error('API test failed - no valid response');
        }
    } catch (error) {
        console.error('OMDB API connectivity test failed:', error);
        throw error;
    }
}

/**
 * Shows API error message
 */
function showAPIErrorMessage() {
    const grid = document.getElementById('movies-grid');
    if (grid) {
        grid.innerHTML = `
            <div class="no-content">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>API Connection Error</h3>
                <p>Unable to connect to the IMDB API. This might be due to:</p>
                <ul style="text-align: left; margin: 1rem 0;">
                    <li>Network connectivity issues</li>
                    <li>CORS restrictions (try using a local server)</li>
                    <li>API service temporarily unavailable</li>
                    <li>Third-party IMDB API limitations</li>
                </ul>
                <div style="margin-top: 1rem;">
                    <button class="btn btn-primary" onclick="location.reload()">Retry</button>
                    <p style="margin-top: 1rem; font-size: 0.9rem; color: var(--text-muted);">
                        For best results, serve this application from a local web server instead of opening the HTML file directly.
                    </p>
                </div>
            </div>
        `;
    }
}

// =============================================================================
// LocalStorage Functions
// =============================================================================

/**
 * Gets data from localStorage
 * @param {string} key - Storage key
 * @returns {any} Parsed data or empty array/object
 */
function getFromStorage(key) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : (key.includes('reviews') ? [] : {});
    } catch (error) {
        console.error('Storage read error:', error);
        return key.includes('reviews') ? [] : {};
    }
}

/**
 * Saves data to localStorage
 * @param {string} key - Storage key
 * @param {any} data - Data to save
 */
function saveToStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
        console.error('Storage write error:', error);
        showNotification('Failed to save data locally.', 'error');
    }
}

/**
 * Gets user reviews for a movie
 * @param {number} movieId - Movie ID
 * @returns {Array} Array of reviews
 */
function getUserReviews(movieId) {
    console.log('Getting reviews for movie ID:', movieId);
    const allReviews = getFromStorage(CONFIG.STORAGE_KEYS.REVIEWS);
    console.log('All reviews from storage:', allReviews);
    const movieReviews = allReviews.filter(review => review.movieId == movieId); // Use == for loose comparison
    console.log('Filtered reviews for movie:', movieReviews);
    return movieReviews;
}

/**
 * Saves a user review
 * @param {Object} review - Review data
 */
function saveUserReview(review) {
    console.log('Saving user review:', review);
    const allReviews = getFromStorage(CONFIG.STORAGE_KEYS.REVIEWS);
    console.log('Current all reviews:', allReviews);
    const existingIndex = allReviews.findIndex(r => r.id === review.id);
    
    if (existingIndex >= 0) {
        console.log('Updating existing review at index:', existingIndex);
        allReviews[existingIndex] = review;
    } else {
        console.log('Adding new review');
        allReviews.push(review);
    }
    
    console.log('Saving updated reviews array:', allReviews);
    saveToStorage(CONFIG.STORAGE_KEYS.REVIEWS, allReviews);
}

/**
 * Deletes a user review
 * @param {string} reviewId - Review ID
 */
function deleteUserReview(reviewId) {
    const allReviews = getFromStorage(CONFIG.STORAGE_KEYS.REVIEWS);
    const filteredReviews = allReviews.filter(review => review.id !== reviewId);
    saveToStorage(CONFIG.STORAGE_KEYS.REVIEWS, filteredReviews);
}

/**
 * Toggles movie favorite status
 * @param {number} movieId - Movie ID
 * @param {Object} movieData - Movie data
 * @returns {boolean} New favorite status
 */
function toggleFavorite(movieId, movieData) {
    const favorites = getFromStorage(CONFIG.STORAGE_KEYS.FAVORITES);
    const isFavorited = favorites[movieId];
    
    if (isFavorited) {
        delete favorites[movieId];
    } else {
        favorites[movieId] = {
            ...movieData,
            dateAdded: new Date().toISOString()
        };
    }
    
    saveToStorage(CONFIG.STORAGE_KEYS.FAVORITES, favorites);
    return !isFavorited;
}

/**
 * Checks if movie is favorited
 * @param {number} movieId - Movie ID
 * @returns {boolean} Favorite status
 */
function isFavorited(movieId) {
    const favorites = getFromStorage(CONFIG.STORAGE_KEYS.FAVORITES);
    return !!favorites[movieId];
}

/**
 * Gets all favorite movies
 * @returns {Array} Array of favorite movies
 */
function getFavoriteMovies() {
    const favorites = getFromStorage(CONFIG.STORAGE_KEYS.FAVORITES);
    return Object.values(favorites).sort((a, b) => 
        new Date(b.dateAdded) - new Date(a.dateAdded)
    );
}

// =============================================================================
// DOM Manipulation Functions
// =============================================================================

/**
 * Creates a movie card element
 * @param {Object} movie - Movie data
 * @returns {HTMLElement} Movie card element
 */
function createMovieCard(movie) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.addEventListener('click', () => showMovieDetail(movie.id));
    
    // Handle genres for IMDB API
    let genres = '';
    if (movie.genres && movie.genres.length > 0) {
        genres = movie.genres.slice(0, 3).map(g => g.name).join(', ');
    } else if (movie.genre_ids && movie.genre_ids.length > 0) {
        genres = movie.genre_ids.slice(0, 3).map(id => getGenreName(id)).join(', ');
    }
    
    const rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';
    const year = movie.release_date ? (typeof movie.release_date === 'string' ? 
        movie.release_date.substring(0, 4) : movie.release_date) : 'Unknown';
    const overview = truncateText(movie.overview, 150);
    
    card.innerHTML = `
        <div class="movie-poster-container">
            <img src="${getImageURL(movie.poster_path)}" 
                 alt="${movie.title}" 
                 class="movie-poster"
                 loading="lazy"
                 onerror="this.src='${CONFIG.FALLBACK_IMAGE}'">
            <div class="movie-overlay">
                <div class="movie-actions">
                    <button class="action-btn favorite-btn ${isFavorited(movie.id) ? 'favorited' : ''}" 
                            data-movie-id="${movie.id}" 
                            title="Add to favorites">
                        <i class="fas fa-heart"></i>
                    </button>
                    <button class="action-btn view-btn" 
                            title="View details">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
            </div>
        </div>
        <div class="movie-info">
            <h3 class="movie-title">${movie.title}</h3>
            <div class="movie-meta">
                <span class="movie-year">${year}</span>
                <div class="movie-rating">
                    <i class="fas fa-star"></i>
                    <span>${rating}</span>
                </div>
            </div>
            ${genres ? `
                <div class="movie-genres">
                    ${genres.split(', ').map(genre => 
                        `<span class="genre-tag">${genre}</span>`
                    ).join('')}
                </div>
            ` : ''}
            ${overview ? `<p class="movie-overview">${overview}</p>` : ''}
        </div>
    `;
    
    // Add favorite button event listener
    const favoriteBtn = card.querySelector('.favorite-btn');
    favoriteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isFav = toggleFavorite(movie.id, movie);
        favoriteBtn.classList.toggle('favorited', isFav);
        showNotification(
            isFav ? 'Added to favorites!' : 'Removed from favorites!',
            'success'
        );
        
        // Update favorites page if currently viewing it
        if (AppState.currentPage === 'favorites') {
            loadFavoritesPage();
        }
    });
    
    return card;
}

/**
 * Gets genre name by ID (simplified for IMDB API)
 * @param {number} genreId - Genre ID
 * @returns {string} Genre name
 */
function getGenreName(genreId) {
    // IMDB API doesn't use numeric genre IDs like TMDB
    // This function is kept for compatibility but may not be used
    const genreMap = {
        28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy',
        80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family',
        14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music',
        9648: 'Mystery', 10749: 'Romance', 878: 'Science Fiction',
        53: 'Thriller', 10752: 'War', 37: 'Western'
    };
    return genreMap[genreId] || 'Unknown';
}

/**
 * Renders movies grid
 * @param {Array} movies - Array of movies
 * @param {boolean} append - Whether to append or replace
 */
function renderMoviesGrid(movies, append = false) {
    const grid = document.getElementById('movies-grid');
    
    if (!append) {
        grid.innerHTML = '';
    }
    
    if (movies.length === 0 && !append) {
        grid.innerHTML = `
            <div class="no-content">
                <i class="fas fa-film"></i>
                <h3>No movies found</h3>
                <p>Try adjusting your search or filters.</p>
            </div>
        `;
        return;
    }
    
    movies.forEach(movie => {
        const card = createMovieCard(movie);
        grid.appendChild(card);
    });
    
    // Update movies count
    const totalMovies = append ? AppState.movies.length : movies.length;
    updateMoviesCount(totalMovies);
}

/**
 * Updates the movies count display
 * @param {number} count - Number of movies
 */
function updateMoviesCount(count) {
    const countEl = document.getElementById('movies-count');
    if (countEl) {
        countEl.textContent = `${count} movie${count !== 1 ? 's' : ''}`;
    }
}

/**
 * Shows movie detail page
 * @param {number} movieId - Movie ID
 */
async function showMovieDetail(movieId) {
    try {
        toggleLoading(true);
        AppState.currentMovieId = movieId;
        
        const movieData = await fetchMovieDetails(movieId);
        
        // Store current movie data for interactive features
        AppState.currentMovieData = movieData;
        
        renderMovieDetail(movieData);
        
        // Switch to detail page
        switchPage('movie-detail');
        
        // Load reviews
        loadMovieReviews(movieId);
        
    } catch (error) {
        console.error('Error loading movie details:', error);
        showNotification('Failed to load movie details.', 'error');
    } finally {
        toggleLoading(false);
    }
}

/**
 * Renders movie detail content with IMDb-style layout
 * @param {Object} movie - Movie data
 */
function renderMovieDetail(movie) {
    const container = document.getElementById('movie-detail-content');
    const runtime = movie.runtime ? `${movie.runtime} min` : 'Unknown';
    const year = movie.year || 'Unknown';
    
    // Calculate user engagement data
    const userReviews = getUserReviews(movie.id);
    const isFavorite = isFavorited(movie.id);
    
    // Format cast list
    const castList = movie.cast && movie.cast.length > 0 ? 
        movie.cast.slice(0, 10).map(actor => actor.name).join(', ') : movie.actors;
    
    // Format crew list
    const crewList = movie.crew && movie.crew.length > 0 ? 
        movie.crew.slice(0, 5).map(person => `${person.name} (${person.job})`).join(', ') : 
        `${movie.director} (Director), ${movie.writer} (Writer)`;
    
    container.innerHTML = `
        <!-- Movie Header Section -->
        <div class="movie-header">
            <div class="movie-poster-section">
                <img src="${getImageURL(movie.poster_path)}" 
                     alt="${movie.title}" 
                     class="movie-poster-large"
                     onerror="this.src='${CONFIG.FALLBACK_IMAGE}'">
            </div>
            
            <div class="movie-main-info">
                <h1 class="movie-title-large">${movie.title}</h1>
                
                <div class="movie-basic-info">
                    <span class="movie-year">${year}</span>
                    <span class="separator">•</span>
                    <span class="movie-rated">${movie.rated}</span>
                    <span class="separator">•</span>
                    <span class="movie-runtime">${runtime}</span>
                </div>
                
                <!-- Genre Tags -->
                ${movie.genres && movie.genres.length > 0 ? `
                    <div class="movie-genres-inline">
                        ${movie.genres.map(genre => 
                            `<span class="genre-tag-inline">${genre.name}</span>`
                        ).join('')}
                    </div>
                ` : ''}
                
                <!-- Rating Section -->
                <div class="movie-ratings">
                    <div class="imdb-rating-box">
                        <div class="rating-label">IMDb RATING</div>
                        <div class="rating-score">
                            <i class="fas fa-star rating-star"></i>
                            <span class="rating-number">${movie.vote_average || 'N/A'}</span>
                            <span class="rating-total">/10</span>
                        </div>
                        <div class="rating-votes">${(movie.vote_count || 0).toLocaleString()} votes</div>
                    </div>
                    
                    ${movie.metascore ? `
                        <div class="metascore-box">
                            <div class="rating-label">METASCORE</div>
                            <div class="metascore-score ${movie.metascore >= 61 ? 'good' : movie.metascore >= 40 ? 'average' : 'poor'}">
                                ${movie.metascore}
                            </div>
                        </div>
                    ` : ''}
                    
                    ${userReviews.length > 0 ? `
                        <div class="user-rating-box">
                            <div class="rating-label">YOUR RATING</div>
                            <div class="user-stars">
                                ${Array.from({length: 5}, (_, i) => 
                                    `<span class="star ${i < userReviews[0].rating ? 'active' : ''}">★</span>`
                                ).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
                
                <!-- Action Buttons -->
                <div class="movie-actions">
                    <button class="action-button favorite-btn ${isFavorite ? 'favorited' : ''}" 
                            onclick="toggleMovieFavorite('${movie.id}')">
                        <i class="fas fa-heart"></i>
                        ${isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
                    </button>
                    
                    <button class="action-button share-btn" onclick="shareMovie('${movie.id}')">
                        <i class="fas fa-share-alt"></i>
                        Share
                    </button>
                    
                    ${movie.imdb_url ? `
                        <a href="${movie.imdb_url}" target="_blank" class="action-button imdb-link">
                            <i class="fab fa-imdb"></i>
                            View on IMDb
                        </a>
                    ` : ''}
                </div>
                
                <!-- Movie Overview -->
                <div class="movie-overview-section">
                    <h3>Storyline</h3>
                    <p class="movie-plot">${movie.overview}</p>
                </div>
            </div>
        </div>
        
        <!-- Movie Details Grid -->
        <div class="movie-details-grid">
            <!-- Cast Section -->
            <div class="detail-section cast-section">
                <h3 class="section-title">Cast</h3>
                <div class="cast-grid-container">
                    ${movie.cast && movie.cast.length > 0 ? 
                        movie.cast.slice(0, 12).map(actor => `
                            <div class="cast-item">
                                <div class="cast-name">${actor.name}</div>
                                <div class="cast-character">${actor.character || 'Actor'}</div>
                            </div>
                        `).join('') : 
                        `<div class="cast-text">${castList}</div>`
                    }
                </div>
            </div>
            
            <!-- Technical Specs -->
            <div class="detail-section technical-section">
                <h3 class="section-title">Technical Specs</h3>
                <div class="tech-specs-list">
                    <div class="tech-spec-item">
                        <span class="spec-label">Country</span>
                        <span class="spec-value">${movie.country}</span>
                    </div>
                    <div class="tech-spec-item">
                        <span class="spec-label">Language</span>
                        <span class="spec-value">${movie.language}</span>
                    </div>
                    <div class="tech-spec-item">
                        <span class="spec-label">Release Date</span>
                        <span class="spec-value">${movie.release_date}</span>
                    </div>
                    ${movie.boxoffice !== 'Unknown' ? `
                        <div class="tech-spec-item">
                            <span class="spec-label">Box Office</span>
                            <span class="spec-value">${movie.boxoffice}</span>
                        </div>
                    ` : ''}
                    ${movie.production !== 'Unknown' ? `
                        <div class="tech-spec-item">
                            <span class="spec-label">Production</span>
                            <span class="spec-value">${movie.production}</span>
                        </div>
                    ` : ''}
                </div>
            </div>
            
            <!-- Awards Section -->
            ${movie.awards !== 'No awards' ? `
                <div class="detail-section awards-section">
                    <h3 class="section-title">Awards & Recognition</h3>
                    <p class="awards-text">${movie.awards}</p>
                </div>
            ` : ''}
            
            <!-- Additional Ratings -->
            ${movie.ratings && movie.ratings.length > 0 ? `
                <div class="detail-section ratings-section">
                    <h3 class="section-title">Ratings</h3>
                    <div class="ratings-grid">
                        ${movie.ratings.map(rating => `
                            <div class="rating-item">
                                <span class="rating-source">${rating.Source}</span>
                                <span class="rating-value">${rating.Value}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
        </div>
        
        <!-- Director and Writer Section -->
        <div class="creators-section">
            <div class="creator-item">
                <h4>Director</h4>
                <p>${movie.director}</p>
            </div>
            <div class="creator-item">
                <h4>Writer</h4>
                <p>${movie.writer}</p>
            </div>
        </div>
    `;
}

/**
 * Initializes tab functionality for movie detail page
 */
function initializeMovieDetailTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.dataset.tab;
            
            // Remove active class from all buttons and contents
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Add active class to clicked button and corresponding content
            button.classList.add('active');
            const targetContent = document.getElementById(`${targetTab}-tab`);
            if (targetContent) {
                targetContent.classList.add('active');
            }
        });
    });
}

/**
 * Toggles movie favorite status from detail page
 * @param {string} movieId - Movie ID
 */
function toggleMovieFavorite(movieId) {
    // Get movie data (could be stored in a data attribute or AppState)
    const movieData = AppState.currentMovieData || { id: movieId, title: 'Unknown Movie' };
    const newStatus = toggleFavorite(movieId, movieData);
    
    // Update the favorite button
    const favoriteBtn = document.querySelector('.favorite-btn');
    if (favoriteBtn) {
        favoriteBtn.classList.toggle('favorited', newStatus);
        favoriteBtn.innerHTML = `
            <i class="fas fa-heart"></i>
            ${newStatus ? 'Remove from Favorites' : 'Add to Favorites'}
        `;
    }
    
    // Update engagement stats
    updateEngagementStats();
    
    // Show notification
    const message = newStatus ? 'Added to favorites!' : 'Removed from favorites';
    showNotification(message, 'success');
}

/**
 * Shares movie information
 * @param {string} movieId - Movie ID
 */
function shareMovie(movieId) {
    const movie = AppState.currentMovieData;
    const shareData = {
        title: `Check out ${movie?.title || 'this movie'}!`,
        text: `I found this great movie: ${movie?.title || 'Unknown Movie'}`,
        url: window.location.href
    };
    
    if (navigator.share) {
        navigator.share(shareData)
            .then(() => showNotification('Movie shared successfully!', 'success'))
            .catch(err => console.log('Error sharing:', err));
    } else {
        // Fallback: copy to clipboard
        const shareText = `${shareData.title}\n${shareData.text}\n${shareData.url}`;
        navigator.clipboard.writeText(shareText)
            .then(() => showNotification('Movie link copied to clipboard!', 'success'))
            .catch(() => {
                // Final fallback: show share modal or prompt
                prompt('Copy this link to share:', shareData.url);
            });
    }
}

/**
 * Updates engagement statistics on the detail page
 */
function updateEngagementStats() {
    const movieId = AppState.currentMovieId;
    if (!movieId) return;
    
    const userReviews = getUserReviews(movieId);
    const isFavorite = isFavorited(movieId);
    
    // Update favorite count
    const favStat = document.querySelector('.stat-item:nth-child(1) .stat-value');
    if (favStat) favStat.textContent = isFavorite ? '1' : '0';
    
    // Update reviews count
    const reviewStat = document.querySelector('.stat-item:nth-child(2) .stat-value');
    if (reviewStat) reviewStat.textContent = userReviews.length;
}

/**
 * Loads and displays movie reviews
 * @param {number} movieId - Movie ID
 */
function loadMovieReviews(movieId) {
    console.log('Loading reviews for movie ID:', movieId);
    const reviews = getUserReviews(movieId);
    console.log('Reviews found:', reviews);
    renderReviews(reviews);
}

/**
 * Renders reviews list
 * @param {Array} reviews - Array of reviews
 */
function renderReviews(reviews) {
    console.log('Rendering reviews:', reviews);
    const container = document.getElementById('reviews-list');
    
    if (!container) {
        console.error('Reviews container not found!');
        return;
    }
    
    if (reviews.length === 0) {
        container.innerHTML = `
            <div class="no-content">
                <i class="fas fa-comments"></i>
                <h3>No reviews yet</h3>
                <p>Be the first to share your thoughts about this movie!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = reviews.map(review => `
        <div class="review-item" data-review-id="${review.id}">
            <div class="review-header">
                <div>
                    <div class="review-rating">
                        ${Array.from({length: 5}, (_, i) => 
                            `<span class="star ${i < review.rating ? 'active' : ''}">★</span>`
                        ).join('')}
                        <span>${review.rating}/5</span>
                    </div>
                    <h4 class="review-title">${review.title}</h4>
                </div>
                <div class="review-actions">
                    <button class="icon-btn edit-review-btn" 
                            data-review-id="${review.id}" 
                            title="Edit review">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="icon-btn delete-review-btn" 
                            data-review-id="${review.id}" 
                            title="Delete review">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <p class="review-text">${review.text}</p>
            <div class="review-date">${formatDate(review.date)}</div>
        </div>
    `).join('');
    
    // Add event listeners for edit and delete buttons
    container.querySelectorAll('.edit-review-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const reviewId = e.target.closest('.icon-btn').dataset.reviewId;
            editReview(reviewId);
        });
    });
    
    container.querySelectorAll('.delete-review-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const reviewId = e.target.closest('.icon-btn').dataset.reviewId;
            if (confirm('Are you sure you want to delete this review?')) {
                deleteUserReview(reviewId);
                loadMovieReviews(AppState.currentMovieId);
                showNotification('Review deleted successfully!', 'success');
            }
        });
    });
}

// =============================================================================
// Navigation and Page Management
// =============================================================================

/**
 * Switches between different pages
 * @param {string} pageId - Page ID to show
 */
function switchPage(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // Show target page
    const targetPage = document.getElementById(`${pageId}-page`);
    if (targetPage) {
        targetPage.classList.add('active');
        AppState.currentPage = pageId;
    }
    
    // Update navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const navBtn = document.getElementById(`${pageId}-btn`);
    if (navBtn) {
        navBtn.classList.add('active');
    }
    
    // Scroll to top
    window.scrollTo(0, 0);
}

/**
 * Loads the home page with movies for the current category
 */
async function loadHomePage() {
    console.log('loadHomePage called for category:', AppState.currentCategory);
    
    // Check if there's an active search query
    if (AppState.currentSearchQuery) {
        console.log('Loading search results for query:', AppState.currentSearchQuery);
        await loadSearchResults();
    } else {
        // Load the current category (should be 'new-releases' by default)
        await loadCategoryMovies(AppState.currentCategory);
    }
}

/**
 * Loads and displays search results
 */
async function loadSearchResults() {
    try {
        toggleLoading(true);
        
        const searchData = await searchMovies(AppState.currentSearchQuery, 1);
        const searchResults = searchData.results || [];
        
        // Display search results
        displaySearchResults(searchResults);
        
    } catch (error) {
        console.error('Error loading search results:', error);
        showNotification(`Failed to search for "${AppState.currentSearchQuery}": ${error.message}`, 'error');
        
        // Show fallback content
        const container = document.querySelector('.movie-grid');
        if (container) {
            container.innerHTML = `
                <div class="no-content">
                    <i class="fas fa-search"></i>
                    <h3>Search Failed</h3>
                    <p>Unable to search for "${AppState.currentSearchQuery}". Please try again.</p>
                    <button class="btn btn-primary" onclick="loadSearchResults()">Retry</button>
                </div>
            `;
        }
    } finally {
        toggleLoading(false);
    }
}

/**
 * Displays search results in the movie grid
 * @param {Array} results - Array of search result movies
 */
function displaySearchResults(results) {
    // Hide all category sections
    document.querySelectorAll('.movie-section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Update page title
    const pageTitle = document.querySelector('.page-title');
    if (pageTitle) {
        pageTitle.textContent = `Search Results for "${AppState.currentSearchQuery}"`;
    }
    
    // Find or create search results container
    let searchSection = document.getElementById('search-results-section');
    if (!searchSection) {
        searchSection = document.createElement('div');
        searchSection.id = 'search-results-section';
        searchSection.className = 'movie-section';
        searchSection.innerHTML = `
            <div class="movie-grid" id="search-results-grid"></div>
        `;
        document.querySelector('.main-content').appendChild(searchSection);
    }
    
    searchSection.style.display = 'block';
    
    const grid = document.getElementById('search-results-grid');
    
    if (results.length === 0) {
        grid.innerHTML = `
            <div class="no-content">
                <i class="fas fa-search"></i>
                <h3>No Results Found</h3>
                <p>No movies found for "${AppState.currentSearchQuery}". Try different keywords.</p>
            </div>
        `;
        return;
    }
    
    // Display search results using the same movie card structure
    displayMovies(results, grid);
}

/**
 * Loads movies for a specific category
 * @param {string} category - Category to load ('popular', 'new-releases', 'bollywood')
 */
async function loadCategoryMovies(category) {
    console.log('loadCategoryMovies called for:', category);
    try {
        toggleLoading(true);
        
        let moviesData;
        const page = AppState.currentPageNumber[category];
        
        switch (category) {
            case 'popular':
                moviesData = await fetchPopularMovies(page);
                break;
            case 'new-releases':
                moviesData = await fetchNewReleaseMovies(page);
                break;
            case 'bollywood':
                moviesData = await fetchBollywoodMovies(page);
                break;
            case 'action':
                moviesData = await fetchActionMovies(page);
                break;
            case 'comedy':
                moviesData = await fetchComedyMovies(page);
                break;
            case 'horror':
                moviesData = await fetchHorrorMovies(page);
                break;
            case 'sci-fi':
                moviesData = await fetchSciFiMovies(page);
                break;
            default:
                moviesData = await fetchNewReleaseMovies(page);
                category = 'new-releases';
        }
        
        console.log('Movies data received for', category, ':', moviesData);
        
        if (page === 1) {
            AppState.movies[category] = moviesData.results || [];
        } else {
            AppState.movies[category] = [...AppState.movies[category], ...(moviesData.results || [])];
        }
        
        AppState.totalPages[category] = Math.min(moviesData.total_pages || 1, CONFIG.MAX_PAGES);
        
        console.log('Movies array for', category, ':', AppState.movies[category]);
        console.log('Total pages for', category, ':', AppState.totalPages[category]);
        
        // Switch to the category and render
        switchToCategory(category);
        renderCategoryMovies(category);
        updateCategoryLoadMoreButton(category);
        
    } catch (error) {
        console.error('Error loading category movies:', error);
        showNotification(`Failed to load ${category} movies: ${error.message}`, 'error');
        
        // Show fallback content
        const grid = document.getElementById(`${category}-grid`);
        if (grid) {
            grid.innerHTML = `
                <div class="no-content">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Unable to load movies</h3>
                    <p>Please check your internet connection and try again.</p>
                    <button class="btn btn-primary" onclick="loadCategoryMovies('${category}')">Retry</button>
                </div>
            `;
        }
    } finally {
        toggleLoading(false);
    }
}

/**
 * Switches to a specific category
 * @param {string} category - Category to switch to
 */
function switchToCategory(category) {
    console.log('Switching to category:', category);
    AppState.currentCategory = category;
    
    // Update tab states
    document.querySelectorAll('.category-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.category === category) {
            tab.classList.add('active');
        }
    });
    
    // Update section visibility
    document.querySelectorAll('.movies-section').forEach(section => {
        section.classList.remove('active');
    });
    
    const activeSection = document.getElementById(`${category}-section`);
    if (activeSection) {
        activeSection.classList.add('active');
    }
}

/**
 * Renders movies for a specific category
 * @param {string} category - Category to render
 * @param {boolean} append - Whether to append or replace
 */
function renderCategoryMovies(category, append = false) {
    const movies = AppState.movies[category] || [];
    const gridId = `${category}-grid`;
    const countId = `${category}-count`;
    
    console.log(`Rendering ${movies.length} movies for category ${category}`);
    
    const grid = document.getElementById(gridId);
    if (!grid) {
        console.error(`Grid element not found: ${gridId}`);
        return;
    }
    
    if (!append) {
        grid.innerHTML = '';
    }
    
    if (movies.length === 0) {
        grid.innerHTML = `
            <div class="no-content">
                <i class="fas fa-film"></i>
                <h3>No movies found</h3>
                <p>Try a different category or check back later.</p>
            </div>
        `;
        return;
    }
    
    movies.forEach(movie => {
        const movieCard = createMovieCard(movie);
        grid.appendChild(movieCard);
    });
    
    // Update count
    const countElement = document.getElementById(countId);
    if (countElement) {
        countElement.textContent = `${movies.length} movie${movies.length !== 1 ? 's' : ''}`;
    }
}

/**
 * Updates the load more button for a specific category
 * @param {string} category - Category to update button for
 */
function updateCategoryLoadMoreButton(category) {
    const loadMoreBtn = document.getElementById(`${category}-load-more`);
    const currentPage = AppState.currentPageNumber[category];
    const totalPages = AppState.totalPages[category];
    
    if (!loadMoreBtn) return;
    
    if (currentPage >= totalPages) {
        loadMoreBtn.style.display = 'none';
    } else {
        loadMoreBtn.style.display = 'block';
        const buttonText = {
            'new-releases': 'Load More New Releases',
            'bollywood': 'Load More Bollywood Movies',
            'action': 'Load More Action Movies',
            'comedy': 'Load More Comedy Movies',
            'horror': 'Load More Horror Movies',
            'sci-fi': 'Load More Sci-Fi Movies',
            'popular': 'Load More Popular Movies'
        };
        loadMoreBtn.textContent = buttonText[category] || 'Load More Movies';
    }
}

/**
 * Loads more movies for the current category
 */
async function loadMoreMovies(category = null) {
    const currentCategory = category || AppState.currentCategory;
    const currentPage = AppState.currentPageNumber[currentCategory];
    const totalPages = AppState.totalPages[currentCategory];
    
    if (AppState.isLoading || currentPage >= totalPages) {
        return;
    }
    
    try {
        AppState.isLoading = true;
        AppState.currentPageNumber[currentCategory]++;
        
        let moviesData;
        switch (currentCategory) {
            case 'popular':
                moviesData = await fetchPopularMovies(AppState.currentPageNumber[currentCategory]);
                break;
            case 'new-releases':
                moviesData = await fetchNewReleaseMovies(AppState.currentPageNumber[currentCategory]);
                break;
            case 'bollywood':
                moviesData = await fetchBollywoodMovies(AppState.currentPageNumber[currentCategory]);
                break;
            case 'action':
                moviesData = await fetchActionMovies(AppState.currentPageNumber[currentCategory]);
                break;
            case 'comedy':
                moviesData = await fetchComedyMovies(AppState.currentPageNumber[currentCategory]);
                break;
            case 'horror':
                moviesData = await fetchHorrorMovies(AppState.currentPageNumber[currentCategory]);
                break;
            case 'sci-fi':
                moviesData = await fetchSciFiMovies(AppState.currentPageNumber[currentCategory]);
                break;
            default:
                moviesData = await fetchNewReleaseMovies(AppState.currentPageNumber[currentCategory]);
        }
        
        const newMovies = moviesData.results || [];
        AppState.movies[currentCategory] = [...AppState.movies[currentCategory], ...newMovies];
        
        renderCategoryMovies(currentCategory, true);
        updateCategoryLoadMoreButton(currentCategory);
        
    } catch (error) {
        console.error('Error loading more movies:', error);
        showNotification('Failed to load more movies.', 'error');
        AppState.currentPageNumber[currentCategory]--; // Revert page number on error
    } finally {
        AppState.isLoading = false;
    }
}

/**
 * Updates the load more button state
 */
function updateLoadMoreButton() {
    const loadMoreBtn = document.getElementById('load-more-btn');
    
    if (AppState.currentPageNumber >= AppState.totalPages) {
        loadMoreBtn.style.display = 'none';
    } else {
        loadMoreBtn.style.display = 'block';
    }
}

/**
 * Loads the favorites page
 */
function loadFavoritesPage() {
    const favorites = getFavoriteMovies();
    const grid = document.getElementById('favorites-grid');
    const noFavorites = document.getElementById('no-favorites');
    const countEl = document.getElementById('favorites-count');
    
    if (favorites.length === 0) {
        grid.style.display = 'none';
        noFavorites.style.display = 'block';
        countEl.textContent = '0 movies';
    } else {
        grid.style.display = 'grid';
        noFavorites.style.display = 'none';
        countEl.textContent = `${favorites.length} movie${favorites.length !== 1 ? 's' : ''}`;
        
        grid.innerHTML = '';
        favorites.forEach(movie => {
            const card = createMovieCard(movie);
            grid.appendChild(card);
        });
    }
}

// =============================================================================
// Search and Filter Functions
// =============================================================================

/**
 * Performs movie search
 * @param {string} query - Search query
 */
async function performSearch(query) {
    if (!query.trim()) {
        AppState.currentSearchQuery = '';
        loadHomePage();
        return;
    }
    
    AppState.currentSearchQuery = query.trim();
    await loadHomePage();
}

/**
 * Shows search suggestions
 * @param {string} query - Search query
 */
const showSearchSuggestions = debounce(async (query) => {
    if (!query.trim() || query.length < 2) {
        hideSearchSuggestions();
        return;
    }
    
    try {
        const data = await searchMovies(query.trim(), 1);
        const suggestions = data.results?.slice(0, 5) || [];
        renderSearchSuggestions(suggestions);
    } catch (error) {
        console.error('Error fetching suggestions:', error);
        hideSearchSuggestions();
    }
}, 300);

/**
 * Renders search suggestions
 * @param {Array} suggestions - Array of movie suggestions
 */
function renderSearchSuggestions(suggestions) {
    const container = document.getElementById('search-suggestions');
    
    if (suggestions.length === 0) {
        hideSearchSuggestions();
        return;
    }
    
    const suggestionsList = document.createElement('div');
    suggestionsList.className = 'suggestions-list';
    
    suggestions.forEach((movie, index) => {
        const item = document.createElement('div');
        item.className = 'suggestion-item';
        item.dataset.index = index;
        
        item.innerHTML = `
            <img src="${getImageURL(movie.poster_path, 'w92')}" 
                 alt="${movie.title}" 
                 class="suggestion-poster">
            <div class="suggestion-info">
                <h4>${movie.title}</h4>
                <p>${movie.release_date ? new Date(movie.release_date).getFullYear() : 'Unknown'}</p>
            </div>
        `;
        
        item.addEventListener('click', () => {
            hideSearchSuggestions();
            showMovieDetail(movie.id);
        });
        
        suggestionsList.appendChild(item);
    });
    
    container.innerHTML = '';
    container.appendChild(suggestionsList);
}

/**
 * Hides search suggestions
 */
function hideSearchSuggestions() {
    const container = document.getElementById('search-suggestions');
    container.innerHTML = '';
}

/**
 * Applies filters and reloads movies
 */
async function applyFilters() {
    const genreFilter = document.getElementById('genre-filter').value;
    const yearFilter = document.getElementById('year-filter').value;
    const sortFilter = document.getElementById('sort-filter').value;
    
    AppState.currentFilters = {
        genre: genreFilter,
        year: yearFilter,
        sort: sortFilter
    };
    
    // Clear search when applying filters
    AppState.currentSearchQuery = '';
    document.getElementById('search-input').value = '';
    
    await loadHomePage();
}

/**
 * Clears all filters
 */
function clearFilters() {
    document.getElementById('genre-filter').value = '';
    document.getElementById('year-filter').value = '';
    document.getElementById('sort-filter').value = 'popularity.desc';
    document.getElementById('search-input').value = '';
    
    AppState.currentFilters = {
        genre: '',
        year: '',
        sort: 'popularity.desc'
    };
    AppState.currentSearchQuery = '';
    
    loadHomePage();
}

// =============================================================================
// Review Management Functions
// =============================================================================

/**
 * Shows the review form
 * @param {string} mode - 'add' or 'edit'
 * @param {Object} reviewData - Existing review data for editing
 */
function showReviewForm(mode = 'add', reviewData = null) {
    const form = document.getElementById('review-form');
    const formTitle = document.getElementById('form-title');
    
    form.classList.remove('hidden');
    formTitle.textContent = mode === 'add' ? 'Add Your Review' : 'Edit Your Review';
    
    if (reviewData) {
        document.getElementById('review-title').value = reviewData.title;
        document.getElementById('review-text').value = reviewData.text;
        setStarRating(reviewData.rating);
        AppState.editingReviewId = reviewData.id;
    } else {
        clearReviewForm();
        AppState.editingReviewId = null;
    }
    
    // Scroll to form
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Hides the review form
 */
function hideReviewForm() {
    const form = document.getElementById('review-form');
    form.classList.add('hidden');
    clearReviewForm();
    AppState.editingReviewId = null;
}

/**
 * Clears the review form
 */
function clearReviewForm() {
    document.getElementById('review-title').value = '';
    document.getElementById('review-text').value = '';
    setStarRating(0);
}

/**
 * Sets the star rating in the form
 * @param {number} rating - Rating value (1-5)
 */
function setStarRating(rating) {
    const stars = document.querySelectorAll('.star-rating .star');
    const ratingValue = document.getElementById('rating-value');
    
    stars.forEach((star, index) => {
        star.classList.toggle('active', index < rating);
    });
    
    ratingValue.textContent = `${rating}/5`;
}

/**
 * Saves a review
 */
function saveReview() {
    console.log('Saving review...');
    const title = document.getElementById('review-title').value.trim();
    const text = document.getElementById('review-text').value.trim();
    const rating = document.querySelectorAll('.star-rating .star.active').length;
    
    console.log('Review data:', { title, text, rating, movieId: AppState.currentMovieId });
    
    // Validation
    if (!title) {
        showNotification('Please enter a review title.', 'error');
        return;
    }
    
    if (!text) {
        showNotification('Please enter your review.', 'error');
        return;
    }
    
    if (rating === 0) {
        showNotification('Please select a rating.', 'error');
        return;
    }
    
    const reviewData = {
        id: AppState.editingReviewId || Date.now().toString(),
        movieId: AppState.currentMovieId,
        title,
        text,
        rating,
        date: AppState.editingReviewId ? 
            getUserReviews(AppState.currentMovieId).find(r => r.id === AppState.editingReviewId)?.date :
            new Date().toISOString()
    };
    
    console.log('Saving review data:', reviewData);
    saveUserReview(reviewData);
    hideReviewForm();
    loadMovieReviews(AppState.currentMovieId);
    
    const message = AppState.editingReviewId ? 'Review updated successfully!' : 'Review added successfully!';
    showNotification(message, 'success');
}

/**
 * Edits an existing review
 * @param {string} reviewId - Review ID
 */
function editReview(reviewId) {
    const reviews = getUserReviews(AppState.currentMovieId);
    const review = reviews.find(r => r.id === reviewId);
    
    if (review) {
        showReviewForm('edit', review);
    }
}

// =============================================================================
// Event Listeners and Initialization
// =============================================================================

/**
 * Initializes the application
 */
async function initializeApp() {
    console.log('Initializing PopcornReviews app...');
    
    // Populate year filter
    populateYearFilter();
    
    // Navigation event listeners
    document.getElementById('home-btn').addEventListener('click', () => {
        switchPage('home');
        loadHomePage();
    });
    
    document.getElementById('favorites-btn').addEventListener('click', () => {
        switchPage('favorites');
        loadFavoritesPage();
    });
    
    document.getElementById('back-to-home').addEventListener('click', () => {
        switchPage('home');
    });
    
    // Search event listeners
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const clearSearchBtn = document.getElementById('clear-search');
    
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value;
        
        // Show/hide clear button
        clearSearchBtn.classList.toggle('show', query.length > 0);
        
        // Show suggestions
        showSearchSuggestions(query);
    });
    
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            hideSearchSuggestions();
            performSearch(e.target.value);
        }
    });
    
    searchBtn.addEventListener('click', () => {
        hideSearchSuggestions();
        performSearch(searchInput.value);
    });
    
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearSearchBtn.classList.remove('show');
        hideSearchSuggestions();
        AppState.currentSearchQuery = '';
        loadHomePage();
    });
    
    // Hide suggestions when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('#search-input') && !e.target.closest('#search-suggestions')) {
            hideSearchSuggestions();
        }
    });
    
    // Filter event listeners
    document.getElementById('genre-filter').addEventListener('change', applyFilters);
    document.getElementById('year-filter').addEventListener('change', applyFilters);
    document.getElementById('sort-filter').addEventListener('change', applyFilters);
    document.getElementById('clear-filters').addEventListener('click', clearFilters);
    
    // Category tab event listeners
    document.querySelectorAll('.category-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            const category = tab.dataset.category;
            if (category !== AppState.currentCategory) {
                switchToCategory(category);
                if (!AppState.movies[category].length) {
                    loadCategoryMovies(category);
                } else {
                    renderCategoryMovies(category);
                    updateCategoryLoadMoreButton(category);
                }
            }
        });
    });
    
    // Load more buttons for each category
    document.getElementById('popular-load-more').addEventListener('click', () => loadMoreMovies('popular'));
    document.getElementById('new-releases-load-more').addEventListener('click', () => loadMoreMovies('new-releases'));
    document.getElementById('bollywood-load-more').addEventListener('click', () => loadMoreMovies('bollywood'));
    document.getElementById('action-load-more').addEventListener('click', () => loadMoreMovies('action'));
    document.getElementById('comedy-load-more').addEventListener('click', () => loadMoreMovies('comedy'));
    document.getElementById('horror-load-more').addEventListener('click', () => loadMoreMovies('horror'));
    document.getElementById('sci-fi-load-more').addEventListener('click', () => loadMoreMovies('sci-fi'));
    
    // Legacy load more button (remove or keep for backwards compatibility)
    const legacyLoadMoreBtn = document.getElementById('load-more-btn');
    if (legacyLoadMoreBtn) {
        legacyLoadMoreBtn.addEventListener('click', () => loadMoreMovies());
    }
    
    // Review form event listeners
    document.getElementById('add-review-btn').addEventListener('click', () => showReviewForm());
    document.getElementById('save-review').addEventListener('click', saveReview);
    document.getElementById('cancel-review').addEventListener('click', hideReviewForm);
    
    // Star rating event listeners
    document.querySelectorAll('.star-rating .star').forEach((star, index) => {
        star.addEventListener('click', () => setStarRating(index + 1));
        star.addEventListener('mouseenter', () => {
            const stars = document.querySelectorAll('.star-rating .star');
            stars.forEach((s, i) => {
                s.style.color = i <= index ? 'var(--secondary-color)' : 'var(--text-muted)';
            });
        });
    });
    
    document.querySelector('.star-rating').addEventListener('mouseleave', () => {
        const activeStars = document.querySelectorAll('.star-rating .star.active').length;
        document.querySelectorAll('.star-rating .star').forEach((star, index) => {
            star.style.color = index < activeStars ? 'var(--secondary-color)' : 'var(--text-muted)';
        });
    });
    
    // Notification close button
    document.getElementById('close-notification').addEventListener('click', () => {
        document.getElementById('notification-toast').classList.remove('show');
    });
    
    console.log('Event listeners added, starting immediate content load...');
    
    // Load movie data from JSON file first
    await loadMovieData();
    
    // Start loading content immediately for faster user experience
    preloadContent();
    
    // Also test API connectivity in parallel for error handling
    testAPIConnectivity().then(() => {
        console.log('API test successful - content loading already started');
    }).catch(() => {
        console.error('API test failed, but content loading continues...');
        // Don't show error message immediately since content might still load
        setTimeout(() => {
            // Only show error if no content was loaded after 10 seconds
            if (AppState.movies['new-releases'].length === 0) {
                showAPIErrorMessage();
            }
        }, 10000);
    });
}

/**
 * Preloads content for faster user experience
 */
async function preloadContent() {
    console.log('Preloading content for faster experience...');
    
    try {
        // Show loading indicator
        toggleLoading(true);
        
        // Load the default category (New Releases) first and display immediately
        console.log('Loading New Releases as primary category...');
        await loadCategoryMovies('new-releases');
        
        // Hide loading indicator after primary content is loaded
        toggleLoading(false);
        
        // Show success message
        showNotification('New Releases loaded successfully!', 'success');
        
        // Preload Bollywood in background (since it's high priority)
        setTimeout(async () => {
            try {
                console.log('Preloading Bollywood movies in background...');
                AppState.currentPageNumber.bollywood = 1;
                const bollywoodData = await fetchBollywoodMovies(1);
                AppState.movies.bollywood = bollywoodData.results || [];
                AppState.totalPages.bollywood = Math.min(bollywoodData.total_pages || 1, CONFIG.MAX_PAGES);
                console.log('Bollywood movies preloaded:', AppState.movies.bollywood.length, 'movies');
            } catch (error) {
                console.warn('Failed to preload Bollywood movies:', error);
            }
        }, 1000);
        
        // Preload other categories progressively
        setTimeout(async () => {
            const categoriesToPreload = ['action', 'comedy', 'horror', 'sci-fi', 'popular'];
            for (let i = 0; i < categoriesToPreload.length; i++) {
                setTimeout(async () => {
                    try {
                        const category = categoriesToPreload[i];
                        console.log(`Preloading ${category} movies...`);
                        AppState.currentPageNumber[category] = 1;
                        let categoryData;
                        
                        switch (category) {
                            case 'action':
                                categoryData = await fetchActionMovies(1);
                                break;
                            case 'comedy':
                                categoryData = await fetchComedyMovies(1);
                                break;
                            case 'horror':
                                categoryData = await fetchHorrorMovies(1);
                                break;
                            case 'sci-fi':
                                categoryData = await fetchSciFiMovies(1);
                                break;
                            case 'popular':
                                categoryData = await fetchPopularMovies(1);
                                break;
                        }
                        
                        AppState.movies[category] = categoryData.results || [];
                        AppState.totalPages[category] = Math.min(categoryData.total_pages || 1, CONFIG.MAX_PAGES);
                        console.log(`${category} movies preloaded:`, AppState.movies[category].length, 'movies');
                    } catch (error) {
                        console.warn(`Failed to preload ${categoriesToPreload[i]} movies:`, error);
                    }
                }, i * 1500); // Stagger the requests by 1.5 seconds each
            }
        }, 2000);
        
    } catch (error) {
        console.error('Error during content preload:', error);
        toggleLoading(false);
        showNotification('Failed to load content. Please refresh the page.', 'error');
        
        // Fallback: try to load popular movies
        try {
            await loadCategoryMovies('new-releases');
        } catch (fallbackError) {
            console.error('Fallback loading also failed:', fallbackError);
        }
    }
}

/**
 * Populates the year filter dropdown
 */
function populateYearFilter() {
    const yearFilter = document.getElementById('year-filter');
    const currentYear = new Date().getFullYear();
    
    for (let year = currentYear; year >= 1950; year--) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearFilter.appendChild(option);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM content loaded, initializing app...');
    initializeApp();
});

// Export functions for potential testing (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        CONFIG,
        AppState,
        makeAPIRequest,
        fetchPopularMovies,
        searchMovies,
        discoverMovies,
        fetchMovieDetails,
        getImageURL,
        getFromStorage,
        saveToStorage,
        toggleFavorite,
        isFavorited,
        createMovieCard,
        showMovieDetail,
        performSearch,
        loadSearchResults,
        displaySearchResults,
        applyFilters,
        clearFilters,
        saveReview,
        editReview,
        deleteUserReview,
        initializeMovieDetailTabs,
        toggleMovieFavorite,
        shareMovie,
        updateEngagementStats
    };
}
