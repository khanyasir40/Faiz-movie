// Test file to verify rating functionality
console.log("Testing rating functionality...");

// Function to simulate rating a movie
function testRating(movieId, rating) {
  console.log(`Rating movie ${movieId} with rating ${rating}`);
  
  // Simulate API call
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        ratings: [
          { movie: movieId, rating: rating }
        ]
      });
    }, 1000);
  });
}

// Test the function
testRating(123, 8.5).then(result => {
  console.log("Rating result:", result);
});

export default testRating;