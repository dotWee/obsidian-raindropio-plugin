import { Notice, type Editor } from "obsidian";
import { CollectionSuggestModal } from "./collection-suggest-modal";
import type RaindropViewPlugin from "./main";

export function formatRaindropCollectionBlock(collectionId: number): string {
	return ["```raindrop", `collection: ${collectionId}`, "```"].join("\n");
}

export function insertTextAtCursor(editor: Editor, text: string): void {
	if (editor.somethingSelected()) {
		editor.replaceSelection(text);
		return;
	}

	editor.replaceRange(text, editor.getCursor());
}

export function insertRaindropCollectionBlock(editor: Editor, collectionId: number): void {
	const block = formatRaindropCollectionBlock(collectionId);
	const cursor = editor.getCursor();
	const line = editor.getLine(cursor.line);
	const before = line.slice(0, cursor.ch);
	const after = line.slice(cursor.ch);

	let insertion = block;
	if (before.length > 0) insertion = `\n${insertion}`;
	if (after.length > 0 || !insertion.endsWith("\n")) insertion = `${insertion}\n`;

	insertTextAtCursor(editor, insertion);
}

export async function openInsertCollectionModal(plugin: RaindropViewPlugin, editor: Editor): Promise<void> {
	try {
		const collections = await plugin.listInsertableCollections();
		new CollectionSuggestModal(plugin.app, collections, (collection) => {
			insertRaindropCollectionBlock(editor, collection.id);
		}).open();
	} catch (error) {
		const message = error instanceof Error ? error.message : "Could not load Raindrop.io collections.";
		new Notice(message);
	}
}
