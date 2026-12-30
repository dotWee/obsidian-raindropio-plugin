import {
	DEFAULT_DISPLAY_FIELDS,
	isRaindropFieldName,
	renderRaindropItems,
	renderRaindropStatus,
	resolveRaindropDisplayFields,
} from "../src/renderer";
import { SAMPLE_ITEMS } from "./helpers/raindrop-fixtures";

function createContainer(): HTMLElement {
	const container = document.createElement("div");
	document.body.appendChild(container);
	return container;
}

describe("isRaindropFieldName", () => {
	it("accepts known display fields only", () => {
		expect(isRaindropFieldName("cover")).toBe(true);
		expect(isRaindropFieldName("banana")).toBe(false);
	});
});

describe("renderRaindropStatus", () => {
	it("replaces container contents with a status message", () => {
		const container = createContainer();
		container.createDiv({ text: "old" });

		renderRaindropStatus(container, "Loading Raindrop.io links...", "loading");

		expect(container.querySelector(".raindrop-status-loading")?.textContent).toBe("Loading Raindrop.io links...");
		expect(container.textContent).toBe("Loading Raindrop.io links...");
	});
});

describe("renderRaindropItems", () => {
	it("renders titles, metadata, excerpts, and tags with default fields", () => {
		const container = createContainer();

		renderRaindropItems(container, SAMPLE_ITEMS.slice(0, 1), { title: "Filtered Raindrop.io links" });

		expect(container.querySelector(".raindrop-results-title")?.textContent).toBe("Filtered Raindrop.io links");
		const link = container.querySelector<HTMLAnchorElement>(".raindrop-item-title");
		expect(link?.textContent).toBe("Obsidian Help");
		expect(link?.getAttribute("href")).toBe("https://obsidian.md/help");
		expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
		expect(container.querySelector(".raindrop-item-meta")?.textContent).toContain("obsidian.md");
		expect(container.querySelector(".raindrop-item-excerpt")?.textContent).toBe("Official documentation");
		expect(Array.from(container.querySelectorAll(".raindrop-item-tag")).map((tag) => tag.textContent)).toEqual([
			"#docs",
			"#read later",
		]);
		expect(container.querySelector(".raindrop-item-cover")).toBeNull();
	});

	it("shows optional cover and collection fields when enabled", () => {
		const container = createContainer();

		renderRaindropItems(container, SAMPLE_ITEMS.slice(0, 1), {
			fields: { ...DEFAULT_DISPLAY_FIELDS, cover: true, collection: true, excerpt: false, tags: false },
			collectionTitles: new Map([[42, "Research"]]),
		});

		expect(container.querySelector<HTMLImageElement>(".raindrop-item-cover")?.getAttribute("src")).toBe(
			"https://example.com/obsidian.png",
		);
		expect(container.querySelector(".raindrop-item-meta")?.textContent).toContain("Research");
		expect(container.querySelector(".raindrop-item-excerpt")).toBeNull();
		expect(container.querySelector(".raindrop-item-tags")).toBeNull();
	});

	it("falls back to the link when a title is missing and skips invalid dates", () => {
		const container = createContainer();

		renderRaindropItems(container, [
			{
				_id: 9,
				link: "https://example.com/untitled",
				title: "",
				created: "not-a-date",
			},
		]);

		expect(container.querySelector(".raindrop-item-title")?.textContent).toBe("https://example.com/untitled");
		expect(container.querySelector(".raindrop-item-meta")).toBeNull();
	});

	it("renders warnings and an empty state", () => {
		const container = createContainer();

		renderRaindropItems(container, [], { warnings: ["Unknown field `banana` in `hide`; expected one of cover, domain, created, excerpt, tags, collection."] });

		expect(container.querySelector(".raindrop-warning")?.textContent).toContain("banana");
		expect(container.querySelector(".raindrop-status-empty")?.textContent).toBe("No Raindrop.io links matched this filter.");
	});

	it("invokes the tag click handler and keeps the hash link from navigating", () => {
		const container = createContainer();
		const onTagClick = jest.fn();

		renderRaindropItems(container, SAMPLE_ITEMS.slice(0, 1), { onTagClick });
		const tag = container.querySelector(".raindrop-item-tag");
		const event = new MouseEvent("click", { bubbles: true, cancelable: true });
		tag?.dispatchEvent(event);

		expect(event.defaultPrevented).toBe(true);
		expect(onTagClick).toHaveBeenCalledWith("docs");
	});

	it("omits collection metadata when the item has no collection id", () => {
		const container = createContainer();

		renderRaindropItems(
			container,
			[{ _id: 4, link: "https://example.com", title: "No collection" }],
			{ fields: { ...DEFAULT_DISPLAY_FIELDS, collection: true, domain: false, created: false } },
		);

		expect(container.querySelector(".raindrop-item-meta")).toBeNull();
	});

	it("does not mutate display defaults when resolving overrides", () => {
		expect(resolveRaindropDisplayFields(DEFAULT_DISPLAY_FIELDS, ["cover"], ["domain"]).cover).toBe(true);
		expect(DEFAULT_DISPLAY_FIELDS.cover).toBe(false);
	});
});
