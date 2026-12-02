# TripSync

One trip everyone can say yes to. Friends open the app on their own phones and add their free dates, budget, wishlist and dealbreakers. TripSync finds the best dates for the group and builds one day-by-day itinerary, with a reason for every stop.

## How it works

The decisions are made by plain, testable code in `lib/engine.ts`. AI only reads free-text wishes and explains the result, so the same answers always produce the same plan.

- **Dates:** scores every possible start date and ranks windows by how many friends are free for the whole trip.
- **Budget:** plans to the lowest budget in the group, so nobody overspends. Shows who has room to upgrade.
- **Fairness:** guarantees each friend their highest-ranked pick that the whole group can accept, then fills by group votes. A fairness meter shows how much of each person's list made it.
- **Dealbreakers:** activities that clash with anyone's dealbreaker stay off the group plan and are listed as side-plan options for the friends who want them.
- **Itinerary:** groups stops by neighborhood, spaces out full-day trips, and explains each stop under "Why this?".
- **AI (optional):** Claude parses free-text wishes ("a beach day") and writes a short summary of the trade-offs. Everything has a scripted fallback, so no API key is required.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Try the sample trip on the home page, or create a trip and share the code.

### Testing with phones on the same Wi-Fi

Open the "Network" address printed in the terminal (for example `http://192.168.1.20:3000`) on each phone. Data is stored in `~/.tripsync/` on your laptop.

### Sharing with friends anywhere

1. Push to GitHub and import the repo in Vercel.
2. In Vercel, open **Storage**, create an **Upstash Redis** database and connect it to the project, then redeploy.
3. Optional: add `ANTHROPIC_API_KEY` under Environment Variables to turn on Claude.

See `.env.example`.

## Stack

Next.js, React, TypeScript, Tailwind CSS v4, Zod, Upstash Redis (REST), Anthropic SDK.
