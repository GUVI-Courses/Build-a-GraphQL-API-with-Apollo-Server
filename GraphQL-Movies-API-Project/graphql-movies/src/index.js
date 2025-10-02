import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import movies from "./movies.js";
import reviews from "./reviews.js";

const typeDefs = `#graphql
  type Movie {
    id: ID!
    title: String!
    director: String!
    year: Int!
    reviews: [Review!]!
    reviewCount: Int!
    averageRating: Float
  }

  type Review {
    id: ID!
    movie: Movie!
    content: String!
    rating: Int!
  }

  type Query {
    movies(limit: Int, offset: Int, q: String): [Movie!]!
    movie(id: ID!): Movie
    reviews: [Review!]!
  }

  type Mutation {
    addMovie(title: String!, director: String!, year: Int!): Movie!
    updateMovie(id: ID!, title: String, director: String, year: Int): Movie!
    deleteMovie(id: ID!): Movie!
    addReview(movieId: ID!, content: String!, rating: Int!): Review!
  }
`;

const resolvers = {
  Query: {
    movies: (_, { limit, offset, q }) => {
      let result = movies;

      if (q) {
        result = result.filter(m =>
          m.title.toLowerCase().includes(q.toLowerCase())
        );
      }

      if (offset !== undefined) {
        result = result.slice(offset);
      }
      if (limit !== undefined) {
        result = result.slice(0, limit);
      }

      return result;
    },

    movie: (_, { id }) => {
      const found = movies.find(m => m.id === id);
      if (!found) {
        throw new Error(`Movie with ID ${id} not found`);
      }
      return found;
    },

    reviews: () => reviews,
  },

  Mutation: {
    addMovie: (_, { title, director, year }) => {
      const newMovie = {
        id: String(movies.length + 1),
        title,
        director,
        year,
      };
      movies.push(newMovie);
      return newMovie;
    },

    updateMovie: (_, { id, title, director, year }) => {
      const movie = movies.find(m => m.id === id);
      if (!movie) {
        throw new Error(`Movie with ID ${id} not found`);
      }

      if (title !== undefined) movie.title = title;
      if (director !== undefined) movie.director = director;
      if (year !== undefined) movie.year = year;

      return movie;
    },

    deleteMovie: (_, { id }) => {
      const index = movies.findIndex(m => m.id === id);
      if (index === -1) {
        throw new Error(`Movie with ID ${id} not found`);
      }

      const deletedMovie = movies[index];
      movies.splice(index, 1);

      // remove related reviews
      for (let i = reviews.length - 1; i >= 0; i--) {
        if (reviews[i].movieId === id) {
          reviews.splice(i, 1);
        }
      }

      return deletedMovie;
    },

    addReview: (_, { movieId, content, rating }) => {
      const movie = movies.find(m => m.id === movieId);
      if (!movie) {
        throw new Error(`Movie with ID ${movieId} not found`);
      }

      if (rating < 1 || rating > 10) {
        throw new Error("Rating must be between 1 and 10");
      }

      const newReview = {
        id: String(reviews.length + 1),
        movieId,
        content,
        rating,
      };
      reviews.push(newReview);
      return newReview;
    },
  },

  Movie: {
    reviews: (parent) => reviews.filter(r => r.movieId === parent.id),

    reviewCount: (parent) =>
      reviews.filter(r => r.movieId === parent.id).length,

    averageRating: (parent) => {
      const movieReviews = reviews.filter(r => r.movieId === parent.id);
      if (movieReviews.length === 0) return null;
      const total = movieReviews.reduce((sum, r) => sum + r.rating, 0);
      return total / movieReviews.length;
    },
  },

  Review: {
    movie: (parent) => movies.find(m => m.id === parent.movieId),
  },
};

const server = new ApolloServer({ typeDefs, resolvers });

const { url } = await startStandaloneServer(server, { listen: { port: 4000 } });
console.log(`🚀 Server ready at: ${url}`);
