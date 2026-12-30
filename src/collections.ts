export interface RaindropCollectionOption {
	id: number;
	title: string;
}

export const ALL_COLLECTIONS_OPTION: RaindropCollectionOption = {
	id: 0,
	title: "All collections",
};

export function toInsertableCollections(titles: Map<number, string>): RaindropCollectionOption[] {
	const collections = Array.from(titles.entries())
		.filter(([id]) => id > 0)
		.map(([id, title]) => ({ id, title }))
		.sort((left, right) => left.title.localeCompare(right.title));

	return [ALL_COLLECTIONS_OPTION, ...collections];
}

export function filterCollections(collections: RaindropCollectionOption[], query: string): RaindropCollectionOption[] {
	const normalized = query.trim().toLowerCase();
	if (!normalized) return collections;

	return collections.filter(
		(collection) => collection.title.toLowerCase().includes(normalized) || String(collection.id).includes(normalized),
	);
}

export function renderCollectionSuggestion(collection: RaindropCollectionOption, el: HTMLElement): void {
	el.createDiv({ cls: "suggestion-title", text: collection.title });
	el.createDiv({ cls: "suggestion-note", text: `Collection ${collection.id}` });
}
