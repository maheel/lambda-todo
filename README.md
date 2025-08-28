# TODO App Monorepo (Turborepo + Serverless + Vite React)

This monorepo contains:
- API: Serverless Framework (AWS Lambda + API Gateway) in TypeScript, DynamoDB for storage, full CRUD.
- Web: Vite React (TypeScript) app using Redux Toolkit to list and create todos.
- Shared Types: Reusable TypeScript `Todo` interface.

## Prerequisites
- Node.js >= 18
- pnpm >= 8.0
- AWS credentials (for deploy). Local dev works with serverless-offline and DynamoDB Local.

## Install pnpm (if not installed)
