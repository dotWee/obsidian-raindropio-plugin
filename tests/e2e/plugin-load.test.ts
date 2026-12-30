import { registeredIcons } from "../__mocks__/obsidian";
import { RAINDROP_CODE_BLOCK } from "../../src/constants";
import { RAINDROP_BRAND_ICON_ID, RAINDROP_FAVICON_ICON_ID } from "../../src/icons";
import { createPluginHarness, waitForExplorerReady } from "../helpers/plugin-harness";

describe("plugin load e2e", () => {
	it("registers commands, the explorer view, settings, icons, and the raindrop code block", async () => {
		const harness = await createPluginHarness();
		const plugin = harness.plugin as unknown as {
			commands: Map<string, { name: string }>;
			settingTabs: unknown[];
			ribbonIcons: { title: string }[];
			codeBlockProcessors: Map<string, unknown>;
			editorSuggests: unknown[];
		};

		expect(Array.from(plugin.commands.keys())).toEqual([
			"open-raindrop-view",
			"refresh-raindrop-view",
			"insert-raindrop-collection",
		]);
		expect(plugin.commands.get("open-raindrop-view")?.name).toBe("Open explorer");
		expect(plugin.commands.get("refresh-raindrop-view")?.name).toBe("Refresh explorer");
		expect(plugin.commands.get("insert-raindrop-collection")?.name).toBe("Insert collection");
		expect(plugin.settingTabs).toHaveLength(1);
		expect(plugin.ribbonIcons[0]?.title).toBe("Open explorer");
		expect(plugin.codeBlockProcessors.has(RAINDROP_CODE_BLOCK)).toBe(true);
		expect(plugin.editorSuggests).toHaveLength(1);
		expect(registeredIcons.has(RAINDROP_BRAND_ICON_ID)).toBe(true);
		expect(registeredIcons.has(RAINDROP_FAVICON_ICON_ID)).toBe(true);

		harness.unload();
		expect(registeredIcons.size).toBe(0);
	});

	it("opens the explorer from the ribbon icon and command callbacks", async () => {
		const harness = await createPluginHarness();
		const plugin = harness.plugin as unknown as {
			commands: Map<string, { callback?: () => unknown }>;
			ribbonIcons: { callback: (evt: MouseEvent) => unknown }[];
		};

		plugin.ribbonIcons[0]?.callback(new MouseEvent("click"));
		await waitForExplorerReady(harness);
		expect(harness.getExplorer()?.getDisplayText()).toBe("Raindrop.io explorer");
		expect(harness.getExplorer()?.getIcon()).toBe(RAINDROP_BRAND_ICON_ID);

		plugin.commands.get("open-raindrop-view")?.callback?.();
		plugin.commands.get("refresh-raindrop-view")?.callback?.();
		await waitForExplorerReady(harness);
		expect(harness.getExplorerRoot()?.querySelector(".raindrop-item-title")?.textContent).toBe("Obsidian Help");

		harness.unload();
	});
});
