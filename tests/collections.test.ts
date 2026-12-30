import { filterCollections, toInsertableCollections } from "../src/collections";

describe("insertable collections", () => {
	it("adds all collections and skips system collections", () => {
		const collections = toInsertableCollections(
			new Map([
				[-1, "Unsorted"],
				[-99, "Trash"],
				[42, "Research"],
				[7, "Nested"],
			]),
		);

		expect(collections).toEqual([
			{ id: 0, title: "All collections" },
			{ id: 7, title: "Nested" },
			{ id: 42, title: "Research" },
		]);
	});

	it("filters collections by title or id", () => {
		const collections = toInsertableCollections(new Map([[42, "Research"]]));

		expect(filterCollections(collections, "res")).toEqual([{ id: 42, title: "Research" }]);
		expect(filterCollections(collections, "42")).toEqual([{ id: 42, title: "Research" }]);
		expect(filterCollections(collections, "missing")).toEqual([]);
	});
});
