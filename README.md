# The Refree - Cloud Service Comparison Tool

A weighted scoring system for comparing cloud services across multiple criteria, with primary focus on Cost and Performance metrics.

## Features

- **Weighted Scoring System**: Configurable weights for different evaluation criteria
- **Multi-Cloud Support**: Compare services from AWS, Azure, and GCP
- **Cost Analysis**: Comprehensive cost comparison with TCO calculations
- **Performance Metrics**: Benchmarking and performance evaluation
- **Real-time Updates**: Immediate recalculation when preferences change
- **Data-driven Recommendations**: Top 3 service recommendations with explanations

## Tech Stack

- **Frontend**: React with TypeScript
- **Backend**: Node.js with Express and TypeScript
- **Database**: PostgreSQL
- **Testing**: Jest with fast-check for property-based testing
- **Cloud APIs**: AWS SDK, Azure SDK, Google Cloud SDK

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v13 or higher)
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. Set up the database:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

### Development

Start the development server:
```bash
npm run dev
```

This will start both the backend API server and frontend development server.

### Testing

Run the test suite:
```bash
npm test
```

Run linting:
```bash
npm run lint
```

Type checking:
```bash
npm run type-check
```

### Building

Build for production:
```bash
npm run build
```

## Project Structure

```
the-refree/
├── src/                    # Shared types and utilities
├── server/                 # Backend API server
├── client/                 # React frontend (to be created)
├── database/               # Database migrations and seeds
├── tests/                  # Test files
├── docs/                   # Documentation
└── config/                 # Configuration files
```

## API Endpoints

- `GET /health` - Health check
- `GET /api` - API information
- More endpoints will be added as development progresses

## Contributing

1. Follow TypeScript strict mode
2. Write tests for new functionality
3. Use property-based testing for core algorithms
4. Follow the established project structure

## License

MIT