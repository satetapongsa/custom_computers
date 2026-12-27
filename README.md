# Custom Gaming PC

A 3D computer builder that runs in your browser. Build a gaming PC or a laptop (including MacBook), change the parts, colors and RGB lighting, open the machine layer by layer, and type on the keyboard with real switch sounds. Publish your build to the leaderboard for others to see.

**Live demo:** https://customcomputers.vercel.app

## 1. Install the tools

You need two free tools:

- [Node.js](https://nodejs.org) (LTS version, 22.12 or newer)
- [Git](https://git-scm.com/downloads)

On Windows, you can install both from a terminal:

```
winget install OpenJS.NodeJS.LTS
winget install Git.Git
```

Close the terminal and open a new one when they finish.

## 2. Download the project

```
git clone https://github.com/satetapongsa/custom_computers.git
cd custom_computers
npm install
```

## 3. Run it

```
npm run dev
```

Open http://localhost:5183 in your browser. Press `Ctrl + C` in the terminal to stop.

The leaderboard works right away with a temporary database. It is cleared when you stop the app.

Click **แชร์** in the top bar to make a spec card image or copy a link to your build.

Click **ใช้คอม** in the top bar to use the virtual Windows 11 desktop on the screen. Notes and folders are saved only in your browser.

## 4. Connect the leaderboard database (optional)

The leaderboard uses PostgreSQL on [Neon](https://neon.com).

1. Create a project on Neon and copy the connection string from **Connect**.
2. Copy `.env.example` to a new file named `.env` and paste the string after `DATABASE_URL=`.
3. Create the tables. You only do this once:

```
npm run db:setup
```

4. On Vercel, open **Settings > Environment Variables**, add `DATABASE_URL` with the same string, then redeploy.

Never commit `.env`. It holds your database password.

## Problems?

- **`npm` is not recognized:** open a new terminal. If that does not help, install Node.js again.
- **PowerShell says running scripts is disabled:** use `npm.cmd` instead of `npm`, for example `npm.cmd run dev`.
- **Port 5183 is already in use:** the app is probably open in another terminal. Stop it there first.

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run db:setup` | Creates the leaderboard tables |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Opens the built site locally |

## Credits

Key switch recordings come from [kbsim](https://github.com/tplai/kbsim) by Thomas Lai (MIT License). See `public/sounds/LICENSE.txt`.

Product names belong to their owners. Models are approximations made for this project, and the leaderboard spec score is an estimate, not a benchmark.
