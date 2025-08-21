# Docker Setup for talk.rn

## Production Build
To build and run the production version:

```bash
# Build the Docker image
docker build -t talk-rn .

# Run the container
docker run -p 3000:3000 talk-rn
```

Or use docker-compose:

```bash
# Build and run
docker-compose up --build

# Run in background
docker-compose up -d
```

## Environment Variables
- `PORT`: Server port (default: 3000)

## Health Check
The production container includes a health check that verifies the application is responding on port 3000.

## Features
- **Multi-stage build**: Optimized for production
- **Security**: Runs as non-root user
- **Health checks**: Built-in health monitoring
- **Optimized**: Uses alpine images for smaller size
