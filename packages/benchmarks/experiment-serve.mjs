import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  root: new URL("../../", import.meta.url).pathname,
  server: { host: "127.0.0.1", port: 4175, strictPort: true },
  plugins: [
    {
      name: "experiment",
      configureServer(server) {
        server.middlewares.use("/experiment", (_req, res) => {
          res.setHeader("Content-Type", "text/html");
          res.end(
            '<!doctype html><div id="stage"></div><script type="module" src="/packages/benchmarks/experiment.jsx"></script>',
          );
        });
      },
    },
  ],
});
await server.listen();
console.log("Experiment http://127.0.0.1:4175/experiment");
