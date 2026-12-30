import { App, Setting } from "./__mocks__/obsidian";
import RaindropViewPlugin from "../src/main";
import { DEFAULT_SETTINGS, isRaindropTagClickBehavior, RaindropSettingTab } from "../src/settings";

function findRenderedSetting(tab: RaindropSettingTab, name: string) {
	for (const definition of tab.getSettingDefinitions()) {
		const items = (definition as { items?: { name?: string; render?: (setting: Setting) => void }[] }).items ?? [];
		const match = items.find((item) => item.name === name);
		if (match) return match;
	}
	return undefined;
}

function createSettingTab() {
	const app = new App();
	const plugin = new RaindropViewPlugin(app as never, {
		id: "raindrop-io",
		name: "Raindrop.io",
		author: "test",
		version: "1.0.6",
		minAppVersion: "1.13.0",
		description: "test",
	});
	plugin.settings = { ...DEFAULT_SETTINGS, displayFields: { ...DEFAULT_SETTINGS.displayFields } };
	const saveSettings = jest.fn(async () => undefined);
	plugin.saveSettings = saveSettings;
	return { plugin, tab: new RaindropSettingTab(app as never, plugin), saveSettings };
}

describe("isRaindropTagClickBehavior", () => {
	it("accepts the supported behaviors only", () => {
		expect(isRaindropTagClickBehavior("obsidian-search")).toBe(true);
		expect(isRaindropTagClickBehavior("raindrop-search")).toBe(true);
		expect(isRaindropTagClickBehavior("none")).toBe(true);
		expect(isRaindropTagClickBehavior("open-link")).toBe(false);
		expect(isRaindropTagClickBehavior(1)).toBe(false);
	});
});

describe("RaindropSettingTab", () => {
	it("exposes authentication, defaults, display, and tag click settings", () => {
		const { tab } = createSettingTab();
		const definitions = tab.getSettingDefinitions();
		const names = definitions.flatMap((definition) => {
			const group = definition as { heading?: string; items?: { name?: string }[]; name?: string };
			if (group.items) {
				return [group.heading, ...group.items.map((item) => item.name)];
			}
			return group.name ? [group.name] : [];
		});

		expect(names).toEqual([
			"Authentication",
			"Access token",
			"Default collection",
			"Default limit",
			"Default sort",
			"Result display",
			"Show cover",
			"Show domain",
			"Show created date",
			"Show excerpt",
			"Show tags",
			"Show collection",
			"Tag click behavior",
		]);
	});

	it("validates collection and limit controls", () => {
		const { tab } = createSettingTab();
		const collection = tab.getSettingDefinitions().find((definition) => (definition as { name?: string }).name === "Default collection") as
			| { control?: { validate?: (value: number) => string | undefined } }
			| undefined;
		const limit = tab.getSettingDefinitions().find((definition) => (definition as { name?: string }).name === "Default limit") as
			| { control?: { validate?: (value: number) => string | undefined } }
			| undefined;

		expect(collection?.control?.validate?.(-1)).toBe("Enter a collection ID of 0 or greater.");
		expect(collection?.control?.validate?.(0)).toBeUndefined();
		expect(limit?.control?.validate?.(0)).toBe("Enter a whole number between 1 and 100.");
		expect(limit?.control?.validate?.(20)).toBeUndefined();
	});

	it("trims text values and ignores invalid tag click behaviors", async () => {
		const { plugin, tab, saveSettings } = createSettingTab();

		await tab.setControlValue("defaultSort", "  -title  ");
		expect(plugin.settings.defaultSort).toBe("-title");

		await tab.setControlValue("tagClickBehavior", "nope");
		expect(plugin.settings.tagClickBehavior).toBe("obsidian-search");

		await tab.setControlValue("tagClickBehavior", "none");
		expect(plugin.settings.tagClickBehavior).toBe("none");
		expect(saveSettings).toHaveBeenCalledTimes(2);
	});

	it("saves a trimmed access token secret id from the authentication control", async () => {
		const { plugin, tab, saveSettings } = createSettingTab();
		const refreshRaindropViews = jest.fn(async () => undefined);
		plugin.refreshRaindropViews = refreshRaindropViews;
		const definition = findRenderedSetting(tab, "Access token");
		const setting = new Setting();

		definition?.render?.(setting);
		await setting.components[0]?.emitChange("  shared-token  ");

		expect(plugin.settings.accessTokenSecretId).toBe("shared-token");
		expect(saveSettings).toHaveBeenCalled();
		expect(refreshRaindropViews).toHaveBeenCalledWith(true);
	});

	it("persists result display toggles and refreshes open views", async () => {
		const { plugin, tab, saveSettings } = createSettingTab();
		const refreshRaindropViews = jest.fn(async () => undefined);
		plugin.refreshRaindropViews = refreshRaindropViews;
		const definition = findRenderedSetting(tab, "Show cover");
		const setting = new Setting();

		definition?.render?.(setting);
		await setting.toggles[0]?.onChange?.(true);

		expect(plugin.settings.displayFields.cover).toBe(true);
		expect(saveSettings).toHaveBeenCalled();
		expect(refreshRaindropViews).toHaveBeenCalledWith(true);
	});
});
