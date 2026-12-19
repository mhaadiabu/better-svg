const frame = document.querySelector("iframe");
const status = document.querySelector("output");
const button = document.querySelector("button");
const configuration = JSON.parse(document.getElementById("configuration").textContent);
let running = false;

const load = async (path) => {
  frame.src = path;
  const started = performance.now();
  while (performance.now() - started < 30_000) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    const controller = frame.contentWindow?.svgBenchmark;
    if (
      frame.contentWindow?.location.pathname + frame.contentWindow?.location.search === path &&
      controller
    )
      return controller;
  }
  throw new Error(`No benchmark controller at ${path}`);
};

const run = async ({ repetitions = 15, warmups = 3, coldRepetitions = 15 } = {}) => {
  if (!Number.isInteger(coldRepetitions) || coldRepetitions < 1 || coldRepetitions > 100)
    throw new Error("coldRepetitions must be between 1 and 100");
  if (running) throw new Error("Collection is already running");
  running = true;
  button.disabled = true;
  window.svgCollection.state = "running";
  try {
    const manifest = await fetch("/manifest.json").then((response) => response.json());
    const data = {
      fixtureHash: manifest.fixtureHash,
      experimentHash: manifest.experimentHash,
      collectedAt: new Date().toISOString(),
      runs: [],
      contracts: [],
      coldRuns: [],
      coldRepetitions,
    };
    const scenarios = [
      "one",
      "grid-24",
      "repeated-1000",
      "unique-100",
      "zero-complex-24",
      "sparse-complex-24",
      "dense-complex-24",
    ];
    for (const [index, scenario] of scenarios.entries()) {
      const order = configuration.profiles
        .slice(index)
        .concat(configuration.profiles.slice(0, index));
      for (const profile of order) {
        status.textContent = `${profile}: ${scenario}`;
        for (let repetition = 0; repetition < coldRepetitions; repetition++) {
          const cold = await load(`/${profile}/?cold=${index}-${repetition}-${Date.now()}`);
          data.coldRuns.push(await cold.runSuite({ scenario, repetitions: 0, warmups: 0 }));
        }
        const controller = await load(`/${profile}/`);
        data.runs.push(await controller.runSuite({ scenario, repetitions, warmups }));
      }
    }
    for (const profile of configuration.profiles) {
      status.textContent = `${profile}: capabilities`;
      const controller = await load(`/contracts-${profile}/`);
      data.contracts.push(await controller.contracts());
    }
    const { runs, coldRuns, contracts, ...metadata } = data;
    const uploadId = crypto.randomUUID();
    const batches = [
      ...runs.map((entry) => ({ runs: [entry] })),
      ...coldRuns.map((entry) => ({ coldRuns: [entry] })),
      ...contracts.map((entry) => ({ contracts: [entry] })),
    ];
    for (const [index, batch] of batches.entries()) {
      const response = await fetch("/results", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Benchmark-Token": configuration.token },
        body: JSON.stringify({
          ...metadata,
          runs: [],
          coldRuns: [],
          contracts: [],
          ...batch,
          uploadId,
          index,
          final: index === batches.length - 1,
        }),
      });
      if (!response.ok) throw new Error(`Saving results failed: ${response.status}`);
    }
    window.svgCollection.state = "complete";
    status.textContent = "Saved .cache/browser.json";
    return { runs: data.runs.length, contracts: data.contracts.length };
  } catch (error) {
    window.svgCollection.state = "failed";
    status.textContent = String(error);
    throw error;
  } finally {
    frame.src = "about:blank";
    running = false;
    button.disabled = false;
  }
};

window.svgCollection = { run, state: "idle" };
button.addEventListener("click", () => run().catch(console.error));
