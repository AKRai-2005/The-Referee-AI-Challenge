# Technology Stack

## Architecture

- **Type**: Web application with comparison engine
- **Pattern**: Service-oriented architecture for modular cloud provider integrations

## Frontend Stack

- **Framework**: React with TypeScript
- **State Management**: Context API or Redux Toolkit
- **UI Components**: Material-UI or Tailwind CSS
- **Charts/Visualization**: Chart.js or D3.js for scoring visualizations

## Backend Stack

- **Runtime**: Node.js with Express
- **Language**: TypeScript
- **Database**: PostgreSQL for storing comparison data and configurations
- **API Integration**: REST APIs for cloud provider data fetching

## Cloud Provider APIs

- **AWS**: AWS SDK for cost and service data
- **Azure**: Azure SDK for pricing and performance metrics
- **GCP**: Google Cloud SDK for service information
- **Others**: Extensible architecture for additional providers

## Common Commands

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run test         # Run test suite
npm run lint         # Code linting
npm run type-check   # TypeScript type checking

# Database
npm run db:migrate   # Run database migrations
npm run db:seed      # Seed database with sample data

# Deployment
npm run deploy       # Deploy to production
```

## Development Tools

- **Package Manager**: npm or yarn
- **Testing**: Jest with React Testing Library
- **Linting**: ESLint with TypeScript rules
- **Formatting**: Prettier
- **Type Checking**: TypeScript strict mode