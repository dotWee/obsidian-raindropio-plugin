import {
	click,
	createPluginHarness,
	flushPromises,
	lastRaindropRequest,
	raindropRequests,
	submit,
	waitForDebounce,
	waitForExplorerReady,
	waitUntil,
} from "../helpers/plugin-harness";
import { SAMPLE_ITEMS } from "../helpers/raindrop-fixtures";

describe("explorer e2e", () => {
	it("asks for an access token before requesting Raindrop.io links", async () => {
		const harness = await createPluginHarness({ token: null });

		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);

		expect(harness.getExplorerRoot()?.textContent).toContain(
			"Add a Raindrop.io access token under Access token in plugin settings.",
		);
		expect(raindropRequests(harness.requests)).toHaveLength(0);
		harness.unload();
	});

	it("opens the explorer, follows the active note, and keeps that note after the pane is focused", async () => {
		const harness = await createPluginHarness();
		await harness.openNote("Notes/Inbox.md", "See https://obsidian.md/help", {
			tags: [{ tag: "#docs", position: { start: { line: 0, col: 0, offset: 0 }, end: { line: 0, col: 5, offset: 5 } } }],
		});

		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);

		const root = harness.getExplorerRoot();
		expect(root?.querySelector("h3")?.textContent).toBe("Raindrop.io explorer");
		expect(root?.querySelector(".raindrop-explorer-context")?.textContent).toBe(
			"Filtering from Inbox: 1 tags, 1 links.",
		);
		expect(root?.querySelector(".raindrop-item-title")?.textContent).toBe("Obsidian Help");

		const search = lastRaindropRequest(harness.requests)?.searchParams.get("search");
		expect(search).toBe('#docs "https://obsidian.md/help" match:OR');
		expect(harness.plugin.activeMarkdownFile?.path).toBe("Notes/Inbox.md");
		harness.unload();
	});

	it("lets the user search, browse all, and restore the note filter", async () => {
		const harness = await createPluginHarness();
		await harness.openNote("Notes/Inbox.md", "#docs", {
			tags: [{ tag: "#docs", position: { start: { line: 0, col: 0, offset: 0 }, end: { line: 0, col: 5, offset: 5 } } }],
		});
		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);

		const root = harness.getExplorerRoot();
		const input = root?.querySelector<HTMLInputElement>("input[type='search']");
		const form = root?.querySelector<HTMLFormElement>("form.raindrop-explorer-search");
		if (input) input.value = "type:article";
		submit(form ?? null);
		await flushPromises();
		await waitForExplorerReady(harness);

		expect(lastRaindropRequest(harness.requests)?.searchParams.get("search")).toBe("type:article");
		expect(root?.querySelector(".raindrop-results-title")?.textContent).toBe("Filtered Raindrop.io links");

		click(Array.from(root?.querySelectorAll("button") ?? []).find((button) => button.textContent === "Browse all") ?? null);
		await flushPromises();
		await waitForExplorerReady(harness);

		expect(lastRaindropRequest(harness.requests)?.searchParams.get("search")).toBeNull();
		expect(root?.querySelector(".raindrop-explorer-context")?.textContent).toBe("Browsing the configured collection.");
		expect(root?.querySelector(".raindrop-results-title")?.textContent).toBe("All Raindrop.io links");

		click(Array.from(root?.querySelectorAll("button") ?? []).find((button) => button.textContent === "Use note filter") ?? null);
		await flushPromises();
		await waitForExplorerReady(harness);

		expect(lastRaindropRequest(harness.requests)?.searchParams.get("search")).toBe("#docs");
		harness.unload();
	});

	it("loads another page of results when more items are available", async () => {
		const harness = await createPluginHarness({
			settings: { defaultLimit: 2 },
			items: SAMPLE_ITEMS,
		});

		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);
		const root = harness.getExplorerRoot();
		const loadMore = root?.querySelector<HTMLButtonElement>(".raindrop-load-more");

		expect(root?.querySelectorAll(".raindrop-item")).toHaveLength(2);
		expect(loadMore?.style.display).not.toBe("none");

		click(loadMore ?? null);
		await waitUntil(() => (root?.querySelectorAll(".raindrop-item").length ?? 0) === 3);

		expect(root?.querySelectorAll(".raindrop-item")).toHaveLength(3);
		expect(lastRaindropRequest(harness.requests)?.searchParams.get("page")).toBe("1");
		expect(loadMore?.style.display).toBe("none");
		harness.unload();
	});

	it("refreshes the note filter after the active note changes", async () => {
		const harness = await createPluginHarness();
		await harness.openNote("Notes/Inbox.md", "#docs", {
			tags: [{ tag: "#docs", position: { start: { line: 0, col: 0, offset: 0 }, end: { line: 0, col: 5, offset: 5 } } }],
		});
		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);

		await harness.openNote("Notes/Research.md", "https://raindrop.io");
		await waitForDebounce();
		await waitForExplorerReady(harness);

		expect(harness.getExplorerRoot()?.querySelector(".raindrop-explorer-context")?.textContent).toBe(
			"Filtering from Research: 0 tags, 1 links.",
		);
		expect(lastRaindropRequest(harness.requests)?.searchParams.get("search")).toBe('"https://raindrop.io"');
		harness.unload();
	});

	it("rebuilds the note filter after the active note is edited", async () => {
		const harness = await createPluginHarness();
		await harness.openNote("Notes/Inbox.md", "No links yet");
		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);

		await harness.modifyNote("Notes/Inbox.md", "Updated https://obsidian.md/help");
		await waitForDebounce();
		await waitForExplorerReady(harness);

		expect(lastRaindropRequest(harness.requests)?.searchParams.get("search")).toBe('"https://obsidian.md/help"');
		harness.unload();
	});

	it("shows an error when Raindrop.io rejects the request", async () => {
		const harness = await createPluginHarness({ raindropStatus: 503 });

		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);

		expect(harness.getExplorerRoot()?.querySelector(".raindrop-status-error")?.textContent).toBe(
			"Raindrop.io request failed with status 503.",
		);
		harness.unload();
	});

	it("shows an error when the active note cannot be read", async () => {
		const harness = await createPluginHarness();
		await harness.openNote("Notes/Inbox.md", "#docs", {
			tags: [{ tag: "#docs", position: { start: { line: 0, col: 0, offset: 0 }, end: { line: 0, col: 5, offset: 5 } } }],
		});
		harness.app.vault.cachedRead = async () => {
			throw new Error("Could not read this note.");
		};

		await harness.runCommand("open-raindrop-view");

		expect(harness.getExplorerRoot()?.querySelector(".raindrop-explorer-context")?.textContent).toBe(
			"Could not build a note filter.",
		);
		harness.unload();
	});

	it("applies a search query with the default filtering context", async () => {
		const harness = await createPluginHarness();
		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);

		await harness.getExplorer()?.applySearchQuery("type:article");
		await waitForExplorerReady(harness);

		expect(harness.getExplorerRoot()?.querySelector(".raindrop-explorer-context")?.textContent).toBe(
			"Filtering the configured collection.",
		);
		expect(lastRaindropRequest(harness.requests)?.searchParams.get("search")).toBe("type:article");
		harness.unload();
	});

	it("forwards explorer tag clicks using the last active note path", async () => {
		const harness = await createPluginHarness();
		const openGlobalSearch = jest.fn();
		harness.app.internalPlugins = {
			plugins: { "global-search": { instance: { openGlobalSearch } } },
		};
		await harness.openNote("Notes/Inbox.md", "No links");
		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);

		click(harness.getExplorerRoot()?.querySelector(".raindrop-item-tag") ?? null);

		expect(openGlobalSearch).toHaveBeenCalledWith("tag:#docs");
		harness.unload();
	});

	it("coalesces overlapping refreshes", async () => {
		const harness = await createPluginHarness();
		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);
		const explorer = harness.getExplorer();
		const before = raindropRequests(harness.requests).length;

		const first = explorer?.refresh(true);
		const second = explorer?.refresh(true);
		await Promise.all([first, second]);
		await waitUntil(() => raindropRequests(harness.requests).length > before);

		expect(raindropRequests(harness.requests).length).toBeGreaterThan(before);
		harness.unload();
	});

	it("reloads the explorer from the refresh button", async () => {
		const harness = await createPluginHarness();
		await harness.runCommand("open-raindrop-view");
		await waitForExplorerReady(harness);
		const before = raindropRequests(harness.requests).length;

		click(Array.from(harness.getExplorerRoot()?.querySelectorAll("button") ?? []).find((button) => button.textContent === "Refresh") ?? null);
		await waitUntil(() => raindropRequests(harness.requests).length > before);

		expect(raindropRequests(harness.requests).length).toBeGreaterThan(before);
		harness.unload();
	});
});
