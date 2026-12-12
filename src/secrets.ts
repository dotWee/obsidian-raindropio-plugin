import type { App } from "obsidian";

export const RAINDROP_ACCESS_TOKEN_SECRET_ID = "raindrop-io-access-token";

export function getAccessTokenSecret(app: App, secretId: string): string {
	const trimmedId = secretId.trim();
	if (!trimmedId) return "";

	return (app.secretStorage.getSecret(trimmedId) ?? "").trim();
}

export function setAccessTokenSecret(app: App, accessToken: string): string {
	const trimmedToken = accessToken.trim();
	if (!trimmedToken) return "";

	app.secretStorage.setSecret(RAINDROP_ACCESS_TOKEN_SECRET_ID, trimmedToken);
	return RAINDROP_ACCESS_TOKEN_SECRET_ID;
}
