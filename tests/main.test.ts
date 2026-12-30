import { notices } from "./__mocks__/obsidian";
import { createPluginHarness } from "./helpers/plugin-harness";
import { DEFAULT_DISPLAY_FIELDS } from "../src/renderer";

describe("RaindropViewPlugin lifecycle", () => {
	it("loads settings, caches collection titles, and clears the cache on save", async () => {
		const harness = await createPluginHarness({
			settings: { displayFields: { ...DEFAULT_DISPLAY_FIELDS, collection: true } },
		});
		const api = { listCollections: jest.fn(async () => new Map([[42, "Research"]])) };

		const first = await harness.plugin.getCollectionTitles(api as never);
		const second = await harness.plugin.getCollectionTitles(api as never);

		expect(first?.get(42)).toBe("Research");
		expect(second).toBe(first);
		expect(api.listCollections).toHaveBeenCalledTimes(1);

		await harness.plugin.saveSettings();
		await harness.plugin.getCollectionTitles(api as never);
		expect(api.listCollections).toHaveBeenCalledTimes(2);
		harness.unload();
	});

	it("returns undefined when collection titles cannot be loaded", async () => {
		const harness = await createPluginHarness();
		const api = { listCollections: jest.fn(async () => Promise.reject(new Error("offline"))) };

		await expect(harness.plugin.getCollectionTitles(api as never)).resolves.toBeUndefined();
		harness.unload();
	});

	it("shows a notice when the explorer leaf cannot be created", async () => {
		const harness = await createPluginHarness();
		harness.app.workspace.rightLeafAvailable = false;

		await harness.plugin.openRaindropView();

		expect(notices).toContain("Could not open explorer.");
		harness.unload();
	});

	it("opens Obsidian tag search through the available global search APIs", async () => {
		const harness = await createPluginHarness();
		const openGlobalSearch = jest.fn();
		harness.app.internalPlugins = {
			plugins: { "global-search": { instance: { openGlobalSearch } } },
		};

		await harness.plugin.openObsidianTag("#docs", "Notes/Inbox.md");
		expect(openGlobalSearch).toHaveBeenCalledWith("tag:#docs");

		const setGlobalQuery = jest.fn();
		harness.app.internalPlugins = {
			plugins: { "global-search": { instance: { setGlobalQuery } } },
		};
		await harness.plugin.openObsidianTag("docs");
		expect(setGlobalQuery).toHaveBeenCalledWith("tag:#docs");

		const setQuery = jest.fn();
		harness.app.internalPlugins = {
			plugins: { "global-search": { instance: { setQuery } } },
		};
		await harness.plugin.openObsidianTag("docs");
		expect(setQuery).toHaveBeenCalledWith("tag:#docs");

		harness.app.internalPlugins = { plugins: {} };
		await harness.plugin.openObsidianTag("docs", "Notes/Inbox.md");
		expect(harness.app.workspace.openedLinks).toEqual([{ linktext: "#docs", sourcePath: "Notes/Inbox.md" }]);
		harness.unload();
	});

	it("ignores empty tags and the none click behavior", async () => {
		const harness = await createPluginHarness({ settings: { tagClickBehavior: "none" } });
		const openGlobalSearch = jest.fn();
		harness.app.internalPlugins = {
			plugins: { "global-search": { instance: { openGlobalSearch } } },
		};

		await harness.plugin.openObsidianTag("#");
		await harness.plugin.handleRaindropTagClick("docs");

		expect(openGlobalSearch).not.toHaveBeenCalled();
		expect(harness.getExplorer()).toBeNull();
		harness.unload();
	});
});
