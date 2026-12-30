import { setRequestUrlHandler } from "./__mocks__/obsidian";
import { RaindropApi } from "../src/raindrop-api";
import { jsonResponse, SAMPLE_ITEMS } from "./helpers/raindrop-fixtures";

describe("RaindropApi", () => {
	it("treats a trimmed token as configured", () => {
		expect(new RaindropApi("  token  ").isConfigured).toBe(true);
		expect(new RaindropApi("   ").isConfigured).toBe(false);
	});

	it("rejects list requests when no token is configured", async () => {
		const api = new RaindropApi("");

		await expect(api.listRaindrops({ collectionId: 0 })).rejects.toThrow(
			"Missing Raindrop.io access token. Add one under Access token in plugin settings.",
		);
		await expect(api.listCollections()).rejects.toThrow(
			"Missing Raindrop.io access token. Add one under Access token in plugin settings.",
		);
	});

	it("requests raindrops with search, sort, and pagination", async () => {
		const seen: string[] = [];
		setRequestUrlHandler(async (request) => {
			const param = typeof request === "string" ? { url: request } : request;
			seen.push(param.url);
			expect(param.method).toBe("GET");
			expect(param.headers?.Authorization).toBe("Bearer test-token");
			return jsonResponse({ result: true, items: SAMPLE_ITEMS.slice(0, 1) });
		});

		const items = await new RaindropApi("test-token").listRaindrops({
			collectionId: 42,
			search: "#docs",
			sort: "-created",
			page: 1,
			perpage: 20,
		});

		expect(items).toEqual(SAMPLE_ITEMS.slice(0, 1));
		const url = new URL(seen[0] ?? "");
		expect(url.origin + url.pathname).toBe("https://api.raindrop.io/rest/v1/raindrops/42");
		expect(url.searchParams.get("search")).toBe("#docs");
		expect(url.searchParams.get("sort")).toBe("-created");
		expect(url.searchParams.get("page")).toBe("1");
		expect(url.searchParams.get("perpage")).toBe("20");
	});

	it("falls back to collection 0 when the collection id is not finite", async () => {
		let requested = "";
		setRequestUrlHandler(async (request) => {
			requested = typeof request === "string" ? request : request.url;
			return jsonResponse({ result: true, items: [] });
		});

		await new RaindropApi("test-token").listRaindrops({ collectionId: Number.NaN });

		expect(new URL(requested).pathname).toBe("/rest/v1/raindrops/0");
	});

	it("throws when Raindrop.io returns an error status or unexpected body", async () => {
		setRequestUrlHandler(async () => jsonResponse({ result: false }, 401));
		await expect(new RaindropApi("test-token").listRaindrops({ collectionId: 0 })).rejects.toThrow(
			"Raindrop.io request failed with status 401.",
		);

		setRequestUrlHandler(async () => jsonResponse({ result: true }));
		await expect(new RaindropApi("test-token").listRaindrops({ collectionId: 0 })).rejects.toThrow(
			"Unexpected Raindrop.io API response.",
		);
	});

	it("merges system, root, and child collection titles", async () => {
		setRequestUrlHandler(async (request) => {
			const url = typeof request === "string" ? request : request.url;
			if (url.endsWith("/collections/childrens")) {
				return jsonResponse({ result: true, items: [{ _id: 7, title: "Nested" }, { _id: 8 }] });
			}
			return jsonResponse({ result: true, items: [{ _id: 42, title: "Research" }] });
		});

		const titles = await new RaindropApi("test-token").listCollections();

		expect(titles.get(-1)).toBe("Unsorted");
		expect(titles.get(-99)).toBe("Trash");
		expect(titles.get(42)).toBe("Research");
		expect(titles.get(7)).toBe("Nested");
		expect(titles.has(8)).toBe(false);
	});

	it("throws when a collections response is unexpected", async () => {
		setRequestUrlHandler(async () => jsonResponse({ result: true }));

		await expect(new RaindropApi("test-token").listCollections()).rejects.toThrow("Unexpected Raindrop.io API response.");
	});

	it("pages through raindrops until a short batch or the maximum", async () => {
		const pages: number[] = [];
		setRequestUrlHandler(async (request) => {
			const url = new URL(typeof request === "string" ? request : request.url);
			const page = Number(url.searchParams.get("page"));
			pages.push(page);
			const items = page === 0 ? SAMPLE_ITEMS.slice(0, 2) : SAMPLE_ITEMS.slice(2);
			return jsonResponse({ result: true, items });
		});

		const items = await new RaindropApi("test-token").listAllRaindrops({ collectionId: 0, perpage: 2 }, 3);

		expect(pages).toEqual([0, 1]);
		expect(items.map((item) => item._id)).toEqual([1, 2, 3]);
	});
});
