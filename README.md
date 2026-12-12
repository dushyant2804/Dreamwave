# Dreamwave

A private, mobile-first interactive storytelling and character roleplay app.

## Project status

This repository is being initialized. The first milestone is a responsive installable web app shell. Cloud accounts, AI chat, shared multiplayer rooms, and image generation will be added as separate backend-backed milestones.

## Product principles

- Private by default; individual conversations are private.
- Shared stories are shared only with invited participants.
- Characters are fictional adults (18+).
- Never expose provider API keys in browser code.
- Do not enable paid services or billing without explicit approval.
- Be transparent about free-tier limits and provider content rules.

## Planned stack

- Mobile-first Progressive Web App
- React + Vite + Tailwind CSS
- Cloudflare Workers for server-side API routes
- Supabase for authentication, database, and realtime collaboration
- A model provider selected only after confirming its current usage terms and free-tier limits

## Development milestones

1. Responsive PWA shell and local character/story experience
2. Authentication and private cloud persistence
3. AI-powered single-player story chat
4. Invited multiplayer story rooms with synchronized history
5. Optional character and scene image generation

No AI, cloud sync, real invite system, or image generation is considered implemented until the corresponding backend integration is added and verified.
