import { Editor } from "./__mocks__/obsidian";
import { getCollectionSuggestTrigger, isInsideRaindropBlock } from "../src/raindrop-block-context";

describe("raindrop block editor context", () => {
	it("detects the cursor inside a raindrop fence", () => {
		const editor = new Editor(["# Note", "```raindrop", "collection: ", "```", "After"].join("\n"));

		expect(isInsideRaindropBlock(editor as never, { line: 2, ch: 12 })).toBe(true);
		expect(isInsideRaindropBlock(editor as never, { line: 0, ch: 0 })).toBe(false);
		expect(isInsideRaindropBlock(editor as never, { line: 4, ch: 0 })).toBe(false);
	});

	it("triggers collection suggestions on collection lines", () => {
		const editor = new Editor(["```raindrop", "collection: Res", "```"].join("\n"));
		const trigger = getCollectionSuggestTrigger(editor as never, { line: 1, ch: 15 });

		expect(trigger).toEqual({
			start: { line: 1, ch: 12 },
			end: { line: 1, ch: 15 },
			query: "Res",
		});
	});

	it("does not trigger outside a raindrop block", () => {
		const editor = new Editor("collection: Res");

		expect(getCollectionSuggestTrigger(editor as never, { line: 0, ch: 15 })).toBeNull();
	});
});
