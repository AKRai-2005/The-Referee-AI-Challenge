# Project Structure

## Root Directory Layout

```
the-refree/
├── src/                    # Source code
│   ├── components/         # React components
│   ├── services/          # API services and cloud provider integrations
│   ├── utils/             # Utility functions and helpers
│   ├── types/             # TypeScript type definitions
│   ├── hooks/             # Custom React hooks
│   └── pages/             # Page components
├── server/                # Backend API server
│   ├── routes/            # Express route handlers
│   ├── models/            # Database models
│   ├── services/          # Business logic services
│   └── middleware/        # Express middleware
├── database/              # Database related files
│   ├── migrations/        # Database migration files
│   └── seeds/             # Database seed data
├── tests/                 # Test files
├── docs/                  # Documentation
└── config/                # Configuration files
```

## Frontend Organization

- **components/**: Reusable UI components organized by feature
- **services/**: API clients for cloud providers and backend communication
- **utils/**: Scoring algorithms, data transformation utilities
- **types/**: TypeScript interfaces for cloud services, scoring models
- **hooks/**: Custom hooks for data fetching and state management
- **pages/**: Route-level components for different comparison views

## Backend Organization

- **routes/**: RESTful API endpoints organized by resource
- **models/**: Database schemas and ORM models
- **services/**: Core business logic for scoring and comparison algorithms
- **middleware/**: Authentication, validation, error handling

## Key Conventions

- Use TypeScript strict mode throughout
- Follow React functional components with hooks pattern
- Implement proper error boundaries and loading states
- Organize files by feature rather than file type when possible
- Keep scoring logic modular and testable
- Use consistent naming: PascalCase for components, camelCase for functions