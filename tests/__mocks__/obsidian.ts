import type { CachedMetadata } from "obsidian";

export interface RequestUrlParam {
	url: string;
	method?: string;
	headers?: Record<string, string>;
}

export interface RequestUrlResponse {
	status: number;
	headers: Record<string, string>;
	json: unknown;
	text: string;
	arrayBuffer: ArrayBuffer;
}

export type RequestUrlHandler = (request: RequestUrlParam | string) => Promise<RequestUrlResponse> | RequestUrlResponse;

export const notices: string[] = [];
export const registeredIcons = new Map<string, string>();

let requestUrlHandler: RequestUrlHandler | null = null;

export function setRequestUrlHandler(handler: RequestUrlHandler | null): void {
	requestUrlHandler = handler;
}

export function resetObsidianMock(): void {
	notices.length = 0;
	registeredIcons.clear();
	requestUrlHandler = null;
}

export async function requestUrl(request: RequestUrlParam | string): Promise<RequestUrlResponse> {
	if (!requestUrlHandler) {
		throw new Error("requestUrl mock is not configured.");
	}
	return requestUrlHandler(request);
}

export function addIcon(iconId: string, svgContent: string): void {
	registeredIcons.set(iconId, svgContent);
}

export function removeIcon(iconId: string): void {
	registeredIcons.delete(iconId);
}

export function getAllTags(metadata: CachedMetadata): string[] | null {
	const tags = new Set<string>();

	for (const tag of metadata.tags ?? []) {
		if (tag.tag) tags.add(tag.tag);
	}

	for (const frontmatterTag of metadata.frontmatter?.tags ?? []) {
		if (typeof frontmatterTag === "string") tags.add(frontmatterTag.startsWith("#") ? frontmatterTag : `#${frontmatterTag}`);
	}

	return tags.size > 0 ? Array.from(tags) : null;
}

export class Notice {
	constructor(public message: string) {
		notices.push(message);
	}
}

type EventCallback = (...args: unknown[]) => unknown;

export class Events {
	private readonly listeners = new Map<string, Set<EventCallback>>();

	on(name: string, callback: EventCallback): { name: string; callback: EventCallback } {
		const callbacks = this.listeners.get(name) ?? new Set<EventCallback>();
		callbacks.add(callback);
		this.listeners.set(name, callbacks);
		return { name, callback };
	}

	off(name: string, callback: EventCallback): void {
		this.listeners.get(name)?.delete(callback);
	}

	trigger(name: string, ...args: unknown[]): void {
		for (const callback of this.listeners.get(name) ?? []) {
			void callback(...args);
		}
	}
}

export class TFile {
	path = "";
	basename = "";
	extension = "md";
	stat = { ctime: 0, mtime: 0, size: 0 };
}

export class MarkdownView {
	file: TFile | null = null;

	constructor(_leaf?: WorkspaceLeaf) {}
}

export class WorkspaceLeaf {
	view: View | MarkdownView | null = null;

	constructor(
		readonly workspace: Workspace,
		readonly app: App,
	) {}

	async setViewState(viewState: { type: string; active?: boolean }): Promise<void> {
		if (this.view && "getViewType" in this.view && this.view.getViewType() === viewState.type) {
			if (viewState.active) this.workspace.activeLeaf = this;
			return;
		}

		const creator = this.workspace.viewCreators.get(viewState.type);
		if (!creator) {
			throw new Error(`No view registered for type ${viewState.type}.`);
		}

		this.view = creator(this);
		if (viewState.active) this.workspace.activeLeaf = this;
		await this.view.onOpen();
	}
}

export abstract class View {
	app: App;
	leaf: WorkspaceLeaf;
	containerEl: HTMLElement;

	constructor(leaf: WorkspaceLeaf) {
		this.leaf = leaf;
		this.app = leaf.app;
		this.containerEl = document.createElement("div");
		this.containerEl.appendChild(document.createElement("div"));
		this.containerEl.appendChild(document.createElement("div"));
	}

	abstract getViewType(): string;

	async onOpen(): Promise<void> {}
}

export class ItemView extends View {
	getViewType(): string {
		return "";
	}
}

export class Workspace extends Events {
	activeLeaf: WorkspaceLeaf | null = null;
	leaves: WorkspaceLeaf[] = [];
	viewCreators = new Map<string, (leaf: WorkspaceLeaf) => View>();
	openedLinks: { linktext: string; sourcePath: string }[] = [];
	rightLeafAvailable = true;
	app!: App;

	getActiveViewOfType<T>(type: new (...args: never[]) => T): T | null {
		const view = this.activeLeaf?.view;
		return view instanceof type ? view : null;
	}

	getLeavesOfType(viewType: string): WorkspaceLeaf[] {
		return this.leaves.filter((leaf) => leaf.view && "getViewType" in leaf.view && leaf.view.getViewType() === viewType);
	}

	getRightLeaf(_split: boolean): WorkspaceLeaf | null {
		if (!this.rightLeafAvailable) return null;
		const leaf = new WorkspaceLeaf(this, this.app);
		this.leaves.push(leaf);
		return leaf;
	}

	async revealLeaf(_leaf: WorkspaceLeaf): Promise<void> {}

	async openLinkText(linktext: string, sourcePath: string): Promise<void> {
		this.openedLinks.push({ linktext, sourcePath });
	}
}

export class Vault extends Events {
	files = new Map<string, { file: TFile; content: string }>();

	async cachedRead(file: TFile): Promise<string> {
		const entry = this.files.get(file.path);
		if (!entry) throw new Error(`File not found: ${file.path}`);
		return entry.content;
	}
}

export class MetadataCache {
	caches = new Map<string, CachedMetadata | null>();

	getFileCache(file: TFile): CachedMetadata | null {
		return this.caches.get(file.path) ?? null;
	}
}

export class SecretStorage {
	private readonly secrets = new Map<string, string>();

	getSecret(id: string): string | null {
		return this.secrets.get(id) ?? null;
	}

	setSecret(id: string, secret: string): void {
		this.secrets.set(id, secret);
	}
}

export class App {
	workspace = new Workspace();
	vault = new Vault();
	metadataCache = new MetadataCache();
	secretStorage = new SecretStorage();
	internalPlugins?: {
		plugins?: Record<string, { instance?: unknown }>;
	};

	constructor() {
		this.workspace.app = this;
	}
}

export interface PluginManifest {
	id: string;
	name: string;
	author: string;
	version: string;
	minAppVersion: string;
	description: string;
}

export interface Command {
	id: string;
	name: string;
	callback?: () => unknown;
}

export class Plugin {
	app: App;
	manifest: PluginManifest;
	commands = new Map<string, Command>();
	settingTabs: PluginSettingTab[] = [];
	ribbonIcons: { icon: string; title: string; callback: (evt: MouseEvent) => unknown }[] = [];
	codeBlockProcessors = new Map<string, (source: string, el: HTMLElement, ctx: { sourcePath: string }) => unknown>();
	private data: unknown = null;

	constructor(app: App, manifest: PluginManifest) {
		this.app = app;
		this.manifest = manifest;
	}

	async loadData(): Promise<unknown> {
		return this.data;
	}

	async saveData(data: unknown): Promise<void> {
		this.data = data;
	}

	registerView(type: string, viewCreator: (leaf: WorkspaceLeaf) => View): void {
		this.app.workspace.viewCreators.set(type, viewCreator);
	}

	registerMarkdownCodeBlockProcessor(
		language: string,
		handler: (source: string, el: HTMLElement, ctx: { sourcePath: string }) => unknown,
	): void {
		this.codeBlockProcessors.set(language, handler);
	}

	addRibbonIcon(icon: string, title: string, callback: (evt: MouseEvent) => unknown): HTMLElement {
		this.ribbonIcons.push({ icon, title, callback });
		return document.createElement("div");
	}

	addCommand(command: Command): Command {
		this.commands.set(command.id, command);
		return command;
	}

	addSettingTab(settingTab: PluginSettingTab): void {
		this.settingTabs.push(settingTab);
	}

	registerEvent(_eventRef: { name: string; callback: EventCallback }): void {}
}

export class PluginSettingTab {
	constructor(
		public app: App,
		public plugin: Plugin,
	) {}
}

export class SecretComponent {
	value = "";
	private changeHandler: ((value: string | null) => unknown) | null = null;

	constructor(
		_app: App,
		_containerEl: HTMLElement,
	) {}

	setValue(value: string): this {
		this.value = value;
		return this;
	}

	onChange(cb: (value: string | null) => unknown): this {
		this.changeHandler = cb;
		return this;
	}

	async emitChange(value: string | null): Promise<void> {
		await this.changeHandler?.(value);
	}
}

export class Setting {
	components: SecretComponent[] = [];
	toggles: { value: boolean; onChange: ((value: boolean) => unknown) | null }[] = [];

	addComponent(cb: (el: HTMLElement) => SecretComponent): this {
		const component = cb(document.createElement("div"));
		this.components.push(component);
		return this;
	}

	addToggle(cb: (toggle: { setValue: (value: boolean) => { onChange: (handler: (value: boolean) => unknown) => void } }) => void): this {
		const state = { value: false, onChange: null as ((value: boolean) => unknown) | null };
		cb({
			setValue: (value: boolean) => {
				state.value = value;
				return {
					onChange: (handler: (value: boolean) => unknown) => {
						state.onChange = handler;
					},
				};
			},
		});
		this.toggles.push(state);
		return this;
	}
}
