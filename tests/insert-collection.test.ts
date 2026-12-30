import { Editor } from "./__mocks__/obsidian";
import { formatRaindropCollectionBlock, insertRaindropCollectionBlock } from "../src/insert-collection";

describe("insert Raindrop.io collection block", () => {
	it("formats a raindrop block for the selected collection", () => {
		expect(formatRaindropCollectionBlock(42)).toBe("```raindrop\ncollection: 42\n```");
	});

	it("inserts the block at the cursor on an empty line", () => {
		const editor = new Editor("");
		insertRaindropCollectionBlock(editor as never, 42);

		expect(editor.getValue()).toBe("```raindrop\ncollection: 42\n```\n");
	});

	it("keeps surrounding text on its own lines", () => {
		const editor = new Editor("Before after");
		editor.setCursor({ line: 0, ch: 7 });
		insertRaindropCollectionBlock(editor as never, 7);

		expect(editor.getValue()).toBe("Before \n```raindrop\ncollection: 7\n```\nafter");
	});

	it("replaces the current selection", () => {
		const editor = new Editor("Replace me");
		editor.selection = { from: { line: 0, ch: 0 }, to: { line: 0, ch: 10 } };
		insertRaindropCollectionBlock(editor as never, 0);

		expect(editor.getValue()).toBe("```raindrop\ncollection: 0\n```\n");
	});
});
