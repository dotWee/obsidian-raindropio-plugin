import { registeredIcons } from "./__mocks__/obsidian";
import {
	RAINDROP_BRAND_ICON_ID,
	RAINDROP_FAVICON_ICON_ID,
	registerRaindropIcons,
	unregisterRaindropIcons,
} from "../src/icons";

describe("Raindrop icons", () => {
	it("registers and unregisters the brand and favicon icons", () => {
		registerRaindropIcons();

		expect(registeredIcons.has(RAINDROP_BRAND_ICON_ID)).toBe(true);
		expect(registeredIcons.has(RAINDROP_FAVICON_ICON_ID)).toBe(true);
		expect(registeredIcons.get(RAINDROP_BRAND_ICON_ID)).toContain("<svg");

		unregisterRaindropIcons();

		expect(registeredIcons.size).toBe(0);
	});
});
