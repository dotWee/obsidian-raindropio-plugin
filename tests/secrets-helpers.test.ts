import { App } from "./__mocks__/obsidian";
import { getAccessTokenSecret, RAINDROP_ACCESS_TOKEN_SECRET_ID, setAccessTokenSecret } from "../src/secrets";

describe("secret helpers", () => {
	it("returns an empty token when the secret id is blank or missing", () => {
		const app = new App();

		expect(getAccessTokenSecret(app as never, "  ")).toBe("");
		expect(getAccessTokenSecret(app as never, "missing")).toBe("");
	});

	it("trims stored secrets", () => {
		const app = new App();
		app.secretStorage.setSecret("shared", "  stored-token  ");

		expect(getAccessTokenSecret(app as never, " shared ")).toBe("stored-token");
	});

	it("writes a trimmed token under the plugin secret id", () => {
		const app = new App();

		expect(setAccessTokenSecret(app as never, "  legacy-token  ")).toBe(RAINDROP_ACCESS_TOKEN_SECRET_ID);
		expect(app.secretStorage.getSecret(RAINDROP_ACCESS_TOKEN_SECRET_ID)).toBe("legacy-token");
	});

	it("does not write an empty token", () => {
		const app = new App();

		expect(setAccessTokenSecret(app as never, "   ")).toBe("");
		expect(app.secretStorage.getSecret(RAINDROP_ACCESS_TOKEN_SECRET_ID)).toBeNull();
	});
});
