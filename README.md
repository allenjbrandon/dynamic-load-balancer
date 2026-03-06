# Dynamic Load Balancer

A distributed system project for testing various load balancing algorithms. Built with a .NET load balancer frontend, Node.js API backend, Angular UI, and SQL Server database.

## Stack

- **Load Balancer**: .NET (routes requests to API servers)
- **API**: Node.js (5 instances on ports 3001-3005)
- **Frontend**: Angular
- **Database**: Microsoft SQL Server

## Getting Started

Just run the install and startup commands:

```bash
npm run install:all
npm run start:all
```

Everything else is handled automatically. You'll need Node.js, .NET, and SQL Server installed.

## Access

- UI: http://localhost:4200
- Load Balancer: http://localhost:5000
- API (direct): http://localhost:3001 - 2,3,4 etc
- The ports are hard-coded, so it is worthwhile keeping them as is.

## Project Layout

```
DynamicLoadBalancer/
├── API/              # Node.js backend
├── UI/               # Angular frontend  
├── LoadBalancer/     # .NET load balancer
├── db/               # Database setup
└── package.json      # Dependency management
```

## Database

Run `db/create-database.sql` in SQL Server Management Studio before starting.
