import type { RaindropItem } from "../../src/raindrop-api";

export const SAMPLE_TOKEN = "test-token";
export const SAMPLE_SECRET_ID = "raindrop-token";

export const SAMPLE_ITEMS: RaindropItem[] = [
	{
		_id: 1,
		link: "https://obsidian.md/help",
		title: "Obsidian Help",
		excerpt: "Official documentation",
		domain: "obsidian.md",
		created: "2024-01-15T12:00:00.000Z",
		cover: "https://example.com/obsidian.png",
		tags: ["docs", "read later"],
		collection: { $id: 42 },
	},
	{
		_id: 2,
		link: "https://raindrop.io",
		title: "Raindrop.io",
		excerpt: "Bookmark manager",
		domain: "raindrop.io",
		created: "2024-02-01T12:00:00.000Z",
		tags: ["tools"],
		collection: { $id: -1 },
	},
	{
		_id: 3,
		link: "https://example.com/third",
		title: "Third link",
		domain: "example.com",
		created: "2024-03-01T12:00:00.000Z",
		collection: { $id: 7 },
	},
];

export function jsonResponse(json: unknown, status = 200) {
	return {
		status,
		headers: { "Content-Type": "application/json" },
		json,
		text: JSON.stringify(json),
		arrayBuffer: new ArrayBuffer(0),
	};
}
