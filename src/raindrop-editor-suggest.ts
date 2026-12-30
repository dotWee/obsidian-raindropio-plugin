import {
	Editor,
	EditorPosition,
	EditorSuggest,
	type EditorSuggestContext,
	type EditorSuggestTriggerInfo,
	type TFile,
} from "obsidian";
import { filterCollections, renderCollectionSuggestion, type RaindropCollectionOption } from "./collections";
import type RaindropViewPlugin from "./main";
import { getCollectionSuggestTrigger } from "./raindrop-block-context";

export class RaindropCollectionEditorSuggest extends EditorSuggest<RaindropCollectionOption> {
	private readonly plugin: RaindropViewPlugin;

	constructor(plugin: RaindropViewPlugin) {
		super(plugin.app);
		this.plugin = plugin;
	}

	onTrigger(cursor: EditorPosition, editor: Editor, _file: TFile | null): EditorSuggestTriggerInfo | null {
		return getCollectionSuggestTrigger(editor, cursor);
	}

	async getSuggestions(context: EditorSuggestContext): Promise<RaindropCollectionOption[]> {
		try {
			const collections = await this.plugin.listInsertableCollections();
			return filterCollections(collections, context.query);
		} catch {
			return [];
		}
	}

	renderSuggestion(collection: RaindropCollectionOption, el: HTMLElement): void {
		renderCollectionSuggestion(collection, el);
	}

	selectSuggestion(collection: RaindropCollectionOption, _evt: MouseEvent | KeyboardEvent): void {
		if (!this.context) return;

		this.context.editor.replaceRange(String(collection.id), this.context.start, this.context.end);
	}
}
