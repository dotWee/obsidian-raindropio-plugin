import { App, FuzzySuggestModal, type FuzzyMatch } from "obsidian";
import { renderCollectionSuggestion, type RaindropCollectionOption } from "./collections";

export class CollectionSuggestModal extends FuzzySuggestModal<RaindropCollectionOption> {
	private readonly collections: RaindropCollectionOption[];
	private readonly onChoose: (collection: RaindropCollectionOption) => void;

	constructor(app: App, collections: RaindropCollectionOption[], onChoose: (collection: RaindropCollectionOption) => void) {
		super(app);
		this.collections = collections;
		this.onChoose = onChoose;
		this.setPlaceholder("Select a collection");
		this.emptyStateText = "No matching collections.";
	}

	getItems(): RaindropCollectionOption[] {
		return this.collections;
	}

	getItemText(collection: RaindropCollectionOption): string {
		return `${collection.title} ${collection.id}`;
	}

	renderSuggestion(match: FuzzyMatch<RaindropCollectionOption>, el: HTMLElement): void {
		renderCollectionSuggestion(match.item, el);
	}

	onChooseItem(collection: RaindropCollectionOption, _evt: MouseEvent | KeyboardEvent): void {
		this.onChoose(collection);
	}
}
