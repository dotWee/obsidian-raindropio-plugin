import { DEFAULT_DISPLAY_FIELDS } from "../../src/renderer";
import { createPluginHarness, lastRaindropRequest } from "../helpers/plugin-harness";

describe("note block e2e", () => {
	it("renders Raindrop.io links from a raindrop code block", async () => {
		const harness = await createPluginHarness();

		const el = await harness.renderCodeBlock(`
			collection: 42
			tag: read later
			search: obsidian
			sort: -created
			limit: 2
		`);

		const request = lastRaindropRequest(harness.requests);
		expect(request?.pathname).toBe("/rest/v1/raindrops/42");
		expect(request?.searchParams.get("search")).toBe('#"read later" obsidian');
		expect(request?.searchParams.get("sort")).toBe("-created");
		expect(request?.searchParams.get("perpage")).toBe("2");
		expect(el.querySelector(".raindrop-item-title")?.textContent).toBe("Obsidian Help");
		harness.unload();
	});

	it("shows parser warnings and applies show or hide field overrides", async () => {
		const harness = await createPluginHarness({
			settings: { displayFields: { ...DEFAULT_DISPLAY_FIELDS, collection: true } },
		});

		const el = await harness.renderCodeBlock(`
			show: cover
			hide: excerpt, banana
		`);

		expect(el.querySelector(".raindrop-warning")?.textContent).toContain("banana");
		expect(el.querySelector(".raindrop-item-cover")).not.toBeNull();
		expect(el.querySelector(".raindrop-item-excerpt")).toBeNull();
		expect(el.querySelector(".raindrop-item-meta")?.textContent).toContain("Research");
		harness.unload();
	});

	it("asks for an access token when a note block is rendered without one", async () => {
		const harness = await createPluginHarness({ token: null });

		const el = await harness.renderCodeBlock("tag: docs");

		expect(el.querySelector(".raindrop-status-info")?.textContent).toBe(
			"Add a Raindrop.io access token under Access token in plugin settings.",
		);
		harness.unload();
	});

	it("shows an error when the Raindrop.io response is unexpected", async () => {
		const harness = await createPluginHarness({ raindropBody: { result: true } });

		const el = await harness.renderCodeBlock("search: obsidian");

		expect(el.querySelector(".raindrop-status-error")?.textContent).toBe("Unexpected Raindrop.io API response.");
		harness.unload();
	});

	it("still renders results when collection titles cannot be loaded", async () => {
		const harness = await createPluginHarness({
			failCollections: true,
			settings: { displayFields: { ...DEFAULT_DISPLAY_FIELDS, collection: true } },
		});

		const el = await harness.renderCodeBlock("search: obsidian");

		expect(el.querySelector(".raindrop-item-title")?.textContent).toBe("Obsidian Help");
		expect(el.querySelector(".raindrop-item-meta")?.textContent).not.toContain("Research");
		harness.unload();
	});
});
