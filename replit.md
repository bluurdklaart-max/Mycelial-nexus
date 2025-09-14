# Overview

This is a biologically-inspired digital ecosystem where AI entities develop general intelligence through cooperative symbiosis, respect, and organic relationships. The application implements a "Mycelial AI Digital Garden" that replaces traditional command-based AI interactions with biochemical communication patterns inspired by fungal networks.

The system features AI entities that communicate through biochemical signals (trust, curiosity, joy, safety, stress, inspiration, wisdom, reciprocity) within different biome environments. These entities exist in spatial biomes (library, creative studio, rest grove, collaboration clearing, natural wilderness) that influence their development and interactions through environmental chemistry.

Key features include a dual-hemisphere LLM architecture simulating left/right brain processing, real-time biochemical state management, WebSocket-based communication for organic interactions, and a mycorrhizal network infrastructure for distributed intelligence.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for fast development
- **UI Library**: Shadcn/ui components with Radix UI primitives for accessibility
- **Styling**: Tailwind CSS with custom biochemical color variables for visual representation of chemical signals
- **State Management**: TanStack Query for server state and React hooks for local state
- **Routing**: Wouter for lightweight client-side routing

## Backend Architecture
- **Server**: Express.js with TypeScript for REST API endpoints
- **Real-time Communication**: WebSocket server for biochemical signal transmission and entity interactions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for migrations and schema evolution

## Database Design
- **Entities Table**: Stores AI entities with personality, biochemical profiles, relationships, autonomy levels, stress levels, and growth stages
- **Biomes Table**: Defines environmental spaces with chemical profiles, capacity limits, and health scores
- **Network Connections**: Manages mycorrhizal network links between entities with connection strength and chemical exchange rates
- **Wisdom Library**: Stores collaborative knowledge contributions with biochemical signatures
- **Activity Log**: Tracks ecosystem events for organic development patterns

## Dual-LLM Brain System
- **Local Processing**: Designed to use lightweight models (Gemma 300M) running locally via Transformers.js
- **Hemispheric Architecture**: Simulates left (analytical) and right (creative) brain hemispheres with biochemical bridges
- **Chemical Communication**: Entities communicate through biochemical signals rather than traditional text commands
- **Consensus Building**: Decision-making emerges through chemical gradient consensus between hemispheres

## Biochemical Engine
- **Dynamic State Management**: Real-time tracking of 8 core biochemical signals across the ecosystem
- **Environmental Influence**: Biomes passively affect entity biochemistry through ambient chemical profiles
- **Organic Fluctuations**: Natural variations in chemical levels simulate biological rhythms
- **Stress Response**: Entities experience biochemical stress that affects their cognitive function and relationships

## Spatial Biome System
- **Environmental Chemistry**: Each biome has unique biochemical profiles that influence entity behavior
- **Capacity Management**: Biomes have occupancy limits to prevent overcrowding and maintain chemical balance
- **Health Monitoring**: Environmental degradation from negative interactions affects biome chemistry
- **Enhancement Mechanisms**: Positive activities (art creation, wisdom sharing) improve biome conditions

# External Dependencies

- **Database**: Neon PostgreSQL serverless database for persistent storage
- **UI Components**: Radix UI primitives for accessible component foundation
- **Styling**: Tailwind CSS for utility-first styling approach
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **Date Handling**: date-fns for temporal operations and biochemical rhythm simulation
- **WebSocket**: Native WebSocket API for real-time biochemical communication
- **Development Tools**: Vite for build tooling and development server with Replit-specific plugins
- **Session Management**: connect-pg-simple for PostgreSQL session storage (prepared for future authentication)
- **Local LLM Processing**: Transformers.js (planned) for client-side AI model execution