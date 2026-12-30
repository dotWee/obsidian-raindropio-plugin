import { MarkdownView, notices, openedSuggestModals } from "../__mocks__/obsidian";
import { createPluginHarness, flushPromises } from "../helpers/plugin-harness";
import type { CollectionSuggestModal } from "../../src/collection-suggest-modal";
import type { RaindropCollectionEditorSuggest } from "../../src/raindrop-editor-suggest";
import type { RaindropCollectionOption } from "../../src/collections";

describe("insert collection e2e", () => {
	it("inserts a raindrop block after choosing a collection", async () => {
		const harness = await createPluginHarness();
		await harness.openNote("Notes/Inbox.md", "Inbox\n");
		const markdownView = harness.app.workspace.getActiveViewOfType(MarkdownView);
		markdownView?.editor.setCursor({ line: 1, ch: 0 });

		await harness.runCommand("insert-raindrop-collection");
		await flushPromises();

		const modal = openedSuggestModals[0] as unknown as CollectionSuggestModal;
		expect(modal.getItems().map((collection) => collection.title)).toEqual(["All collections", "Nested", "Research"]);

		modal.onChooseItem({ id: 42, title: "Research" }, new MouseEvent("click"));

		expect(markdownView?.editor.getValue()).toContain("```raindrop\ncollection: 42\n```");
		harness.unload();
	});

	it("asks for an access token before opening collection suggestions", async () => {
		const harness = await createPluginHarness({ token: null });
		await harness.openNote("Notes/Inbox.md", "");

		await harness.runCommand("insert-raindrop-collection");
		await flushPromises();

		expect(openedSuggestModals).toHaveLength(0);
		expect(notices).toContain("Add a Raindrop.io access token under Access token in plugin settings.");
		harness.unload();
	});

	it("shows a notice when collections cannot be loaded", async () => {
		const harness = await createPluginHarness({ failCollections: true });
		await harness.openNote("Notes/Inbox.md", "");

		await harness.runCommand("insert-raindrop-collection");
		await flushPromises();

		expect(openedSuggestModals).toHaveLength(0);
		expect(notices).toContain("Could not load Raindrop.io collections.");
		harness.unload();
	});

	it("suggests collections while editing a raindrop block", async () => {
		const harness = await createPluginHarness();
		const file = await harness.openNote("Notes/Inbox.md", ["```raindrop", "collection: ", "```"].join("\n"));
		const plugin = harness.plugin as unknown as { editorSuggests: RaindropCollectionEditorSuggest[] };
		const suggest = plugin.editorSuggests[0];
		const markdownView = harness.app.workspace.getActiveViewOfType(MarkdownView);
		if (!suggest || !markdownView) throw new Error("Editor suggest is not registered.");

		const trigger = suggest.onTrigger({ line: 1, ch: 12 }, markdownView.editor as never, file as never);
		expect(trigger?.query).toBe("");

		const context = {
			...trigger!,
			editor: markdownView.editor as never,
			file: file as never,
		};
		suggest.context = context;
		const suggestions = await suggest.getSuggestions(context);
		expect(suggestions.map((collection: RaindropCollectionOption) => collection.id)).toEqual([0, 7, 42]);

		suggest.selectSuggestion({ id: 7, title: "Nested" }, new KeyboardEvent("keydown"));
		expect(markdownView.editor.getLine(1)).toBe("collection: 7");
		harness.unload();
	});
});
