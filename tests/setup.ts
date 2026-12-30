import { installObsidianDomHelpers } from "./helpers/dom";
import { resetObsidianMock } from "./__mocks__/obsidian";

installObsidianDomHelpers();

beforeEach(() => {
	resetObsidianMock();
});
