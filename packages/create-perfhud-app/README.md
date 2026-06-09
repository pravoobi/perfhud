# create-perfhud-app

Scaffold a Vite + React app with [PerfHUD](https://github.com/your-org/perfhud) pre-configured.

## Usage

```sh
npm create perfhud-app@latest my-app
cd my-app
npm install
npm run dev
```

Or with pnpm / yarn / bun:

```sh
pnpm create perfhud-app my-app
yarn create perfhud-app my-app
bun create perfhud-app my-app
```

The project name defaults to `my-perfhud-app` if omitted.

## What's scaffolded

```
my-app/
├── index.html
├── package.json          # react, react-dom, @perfhud/vite-plugin
├── tsconfig.json
├── vite.config.ts        # perfHudPlugin() pre-wired
└── src/
    ├── main.tsx
    └── App.tsx
```

After `npm run dev`, the PerfHUD overlay appears at the bottom of the page.  
Press `Ctrl+Shift+P` to toggle it.
