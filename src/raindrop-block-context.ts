import type { Editor, EditorPosition, EditorSuggestTriggerInfo } from "obsidian";
import { RAINDROP_CODE_BLOCK } from "./constants";

const FENCE_PATTERN = /^```(.*)$/;
const COLLECTION_LINE_PATTERN = /^(\s*(?:collection|collectionId)\s*:\s*)(.*)$/i;

export function isInsideRaindropBlock(editor: Editor, cursor: EditorPosition): boolean {
	let inFence = false;
	let language = "";

	for (let lineNumber = 0; lineNumber <= cursor.line; lineNumber += 1) {
		const match = editor.getLine(lineNumber).match(FENCE_PATTERN);
		if (!match) continue;

		if (!inFence) {
			inFence = true;
			language = (match[1] ?? "").trim().split(/\s+/)[0] ?? "";
			continue;
		}

		inFence = false;
		language = "";
	}

	return inFence && language.toLowerCase() === RAINDROP_CODE_BLOCK;
}

export function getCollectionSuggestTrigger(editor: Editor, cursor: EditorPosition): EditorSuggestTriggerInfo | null {
	if (!isInsideRaindropBlock(editor, cursor)) return null;

	const beforeCursor = editor.getLine(cursor.line).slice(0, cursor.ch);
	const match = beforeCursor.match(COLLECTION_LINE_PATTERN);
	if (!match) return null;

	const prefix = match[1] ?? "";
	return {
		start: { line: cursor.line, ch: prefix.length },
		end: cursor,
		query: match[2] ?? "",
	};
}
