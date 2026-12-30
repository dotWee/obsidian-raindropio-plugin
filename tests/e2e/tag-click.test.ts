import { click, createPluginHarness, flushPromises, lastRaindropRequest, waitUntil } from "../helpers/plugin-harness";

describe("tag click e2e", () => {
	it("searches notes for a clicked tag by default", async () => {
		const harness = await createPluginHarness();
		const openGlobalSearch = jest.fn();
		harness.app.internalPlugins = {
			plugins: { "global-search": { instance: { openGlobalSearch } } },
		};

		const el = await harness.renderCodeBlock("search: obsidian", "Notes/Inbox.md");
		click(el.querySelector(".raindrop-item-tag"));

		expect(openGlobalSearch).toHaveBeenCalledWith("tag:#docs");
		harness.unload();
	});

	it("filters the explorer when tag clicks are set to Raindrop.io search", async () => {
		const harness = await createPluginHarness({ settings: { tagClickBehavior: "raindrop-search" } });

		const el = await harness.renderCodeBlock("search: obsidian");
		click(Array.from(el.querySelectorAll(".raindrop-item-tag")).find((tag) => tag.textContent === "#read later") ?? null);
		await flushPromises();
		await waitUntil(() => harness.getExplorerRoot()?.querySelector(".raindrop-item-title") !== null);

		expect(harness.getExplorerRoot()?.querySelector(".raindrop-explorer-context")?.textContent).toBe(
			'Filtering Raindrop.io by #"read later".',
		);
		expect(lastRaindropRequest(harness.requests)?.searchParams.get("search")).toBe('#"read later"');
		harness.unload();
	});

	it("does nothing when tag clicks are disabled", async () => {
		const harness = await createPluginHarness({ settings: { tagClickBehavior: "none" } });
		const openGlobalSearch = jest.fn();
		harness.app.internalPlugins = {
			plugins: { "global-search": { instance: { openGlobalSearch } } },
		};

		const el = await harness.renderCodeBlock("search: obsidian");
		click(el.querySelector(".raindrop-item-tag"));

		expect(openGlobalSearch).not.toHaveBeenCalled();
		expect(harness.getExplorer()).toBeNull();
		harness.unload();
	});
});
