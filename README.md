# Claude Cowork - Million Dollar Playbook

A modern React + Firebase dashboard for sales metrics, proof story collaboration, and team task management.

## Tech Stack

- **React 18** - UI library
- **Vite** - Build tool & dev server
- **Firebase** - Authentication & Firestore database
- **Tailwind CSS** - Styling
- **Lucide React** - Icons

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Firebase:**
   - Copy `.env.example` to `.env`
   - Add your Firebase configuration values from your Firebase project

3. **Run development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

## Features

- **LAPS Dashboard** - Track leads, appointments, presentations, and sales in real-time
- **Proof Story Builder** - Define your ICP and outcome with live preview
- **Squad Sprint** - Collaborative task management for your team
- **Scaling Lab** - Calculate allowable costs per lead and per sale

## Firestore Structure

```
artifacts/
  {appId}/
    public/
      data/
        strategy/
          main (metrics, proofStory)
        tasks/
          {taskId} (text, completed, createdBy, createdAt)
```

## Authentication

- Anonymous authentication (default)
- Custom token support via `VITE_INITIAL_AUTH_TOKEN`
