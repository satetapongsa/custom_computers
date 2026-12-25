# Custom Gaming PC

A 3D gaming PC builder that runs in your browser. Swap every part, change the RGB lighting, set up your desk, and type on a mechanical keyboard with sound.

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

## Problems?

- **`npm` is not recognized:** open a new terminal. If that does not help, install Node.js again.
- **PowerShell says running scripts is disabled:** use `npm.cmd` instead of `npm`, for example `npm.cmd run dev`.
- **Port 5183 is already in use:** the app is probably open in another terminal. Stop it there first.

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Opens the built site locally |
