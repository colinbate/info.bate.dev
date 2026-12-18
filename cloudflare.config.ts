import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "info-bate-dev",
		compatibilityDate: "2026-12-01",
		entrypoint: "worker.mjs",
		workersDev: false,
		previewUrls: false,
		domains: [
			"info.bate.dev",
    ],
  },
});
