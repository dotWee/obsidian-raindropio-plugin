import type { CachedMetadata } from "obsidian";
import {
	App,
	MarkdownView,
	TFile,
	WorkspaceLeaf,
	setRequestUrlHandler,
} from "../__mocks__/obsidian";
import { RAINDROP_CODE_BLOCK, RAINDROP_VIEW_TYPE } from "../../src/constants";
import RaindropViewPlugin from "../../src/main";
import { RaindropSideView } from "../../src/raindrop-view";
import type { RaindropItem } from "../../src/raindrop-api";
import { DEFAULT_SETTINGS, type RaindropViewSettings } from "../../src/settings";
import { SAMPLE_ITEMS, SAMPLE_SECRET_ID, SAMPLE_TOKEN, jsonResponse } from "./raindrop-fixtures";
import type { Plugin as MockPlugin } from "../__mocks__/obsidian";

export interface RecordedRequest {
	url: string;
	method?: string;
	headers?: Record<string, string>;
}

export interface HarnessOptions {
	token?: string | null;
	settings?: Partial<RaindropViewSettings>;
	items?: RaindropItem[];
	collections?: { _id: number; title?: string }[];
	childCollections?: { _id: number; title?: string }[];
	failCollections?: boolean;
	raindropStatus?: number;
	raindropBody?: unknown;
}

export interface PluginHarness {
	app: App;
	plugin: RaindropViewPlugin;
	requests: RecordedRequest[];
	openNote: (path: string, content: string, metadata?: CachedMetadata | null, stat?: { mtime?: number; size?: number }) => Promise<TFile>;
	modifyNote: (path: string, content: string, stat?: { mtime?: number; size?: number }) => Promise<void>;
	runCommand: (id: string) => Promise<void>;
	renderCodeBlock: (source: string, sourcePath?: string) => Promise<HTMLElement>;
	getExplorer: () => RaindropSideView | null;
	getExplorerRoot: () => HTMLElement | null;
	unload: () => void;
}

function createFile(path: string, content: string, stat?: { mtime?: number; size?: number }): TFile {
	const file = new TFile();
	file.path = path;
	file.basename = path.replace(/\.md$/, "").split("/").pop() ?? path;
	file.extension = "md";
	file.stat = {
		ctime: 1,
		mtime: stat?.mtime ?? 1,
		size: stat?.size ?? content.length,
	};
	return file;
}

export async function createPluginHarness(options: HarnessOptions = {}): Promise<PluginHarness> {
	const app = new App();
	const requests: RecordedRequest[] = [];
	const token = options.token === undefined ? SAMPLE_TOKEN : options.token;
	const items = options.items ?? SAMPLE_ITEMS;
	const collections = options.collections ?? [{ _id: 42, title: "Research" }];
	const childCollections = options.childCollections ?? [{ _id: 7, title: "Nested" }];

	if (token) {
		app.secretStorage.setSecret(SAMPLE_SECRET_ID, token);
	}

	setRequestUrlHandler(async (request) => {
		const param = typeof request === "string" ? { url: request } : request;
		requests.push({ url: param.url, method: param.method, headers: param.headers });
		const url = new URL(param.url);

		if (url.pathname.endsWith("/collections") || url.pathname.endsWith("/collections/childrens")) {
			if (options.failCollections) return jsonResponse({ result: false }, 500);
			const list = url.pathname.endsWith("/childrens") ? childCollections : collections;
			return jsonResponse({ result: true, items: list });
		}

		if (options.raindropStatus && options.raindropStatus >= 400) {
			return jsonResponse(options.raindropBody ?? { result: false }, options.raindropStatus);
		}
		if (options.raindropBody !== undefined) {
			return jsonResponse(options.raindropBody);
		}

		const page = Number(url.searchParams.get("page") ?? "0");
		const perpage = Number(url.searchParams.get("perpage") ?? String(items.length || 1));
		const start = page * perpage;
		return jsonResponse({
			result: true,
			items: items.slice(start, start + perpage),
		});
	});

	const plugin = new RaindropViewPlugin(app as never, {
		id: "raindrop-io",
		name: "Raindrop.io",
		author: "test",
		version: "1.0.6",
		minAppVersion: "1.13.0",
		description: "test",
	});

	await plugin.loadData();
	await plugin.saveData({
		...DEFAULT_SETTINGS,
		accessTokenSecretId: token ? SAMPLE_SECRET_ID : "",
		...options.settings,
	});
	await plugin.onload();
	const mockPlugin = plugin as unknown as MockPlugin;

	const openNote = async (
		path: string,
		content: string,
		metadata: CachedMetadata | null = null,
		stat?: { mtime?: number; size?: number },
	): Promise<TFile> => {
		const file = createFile(path, content, stat);
		app.vault.files.set(path, { file, content });
		app.metadataCache.caches.set(path, metadata);
		const leaf = new WorkspaceLeaf(app.workspace, app);
		const view = new MarkdownView(leaf);
		view.file = file;
		view.editor.setValue(content);
		leaf.view = view;
		app.workspace.leaves.push(leaf);
		app.workspace.activeLeaf = leaf;
		app.workspace.trigger("active-leaf-change");
		return file;
	};

	return {
		app,
		plugin,
		requests,
		openNote,
		async modifyNote(path, content, stat) {
			const entry = app.vault.files.get(path);
			if (!entry) throw new Error(`Missing note ${path}`);
			entry.content = content;
			entry.file.stat = {
				...entry.file.stat,
				mtime: stat?.mtime ?? entry.file.stat.mtime + 1,
				size: stat?.size ?? content.length,
			};
			app.vault.trigger("modify", entry.file);
		},
		async runCommand(id) {
			const command = mockPlugin.commands.get(id);
			if (!command) throw new Error(`Missing command ${id}`);
			if (id === "open-raindrop-view") {
				await plugin.openRaindropView();
				return;
			}
			if (id === "refresh-raindrop-view") {
				await plugin.refreshRaindropViews();
				return;
			}
			if (command.editorCallback) {
				const markdownView = app.workspace.getActiveViewOfType(MarkdownView);
				if (!markdownView) throw new Error("Insert commands need an active Markdown view.");
				await command.editorCallback(markdownView.editor, markdownView);
				return;
			}
			if (!command.callback) throw new Error(`Missing command ${id}`);
			await command.callback();
		},
		async renderCodeBlock(source, sourcePath = "Notes/Inbox.md") {
			const processor = mockPlugin.codeBlockProcessors.get(RAINDROP_CODE_BLOCK);
			if (!processor) throw new Error("Raindrop code block processor is not registered.");
			const el = document.createElement("div");
			document.body.appendChild(el);
			await processor(source, el, { sourcePath });
			return el;
		},
		getExplorer() {
			const leaf = app.workspace.getLeavesOfType(RAINDROP_VIEW_TYPE)[0];
			return leaf?.view instanceof RaindropSideView ? leaf.view : null;
		},
		getExplorerRoot() {
			const leaf = app.workspace.getLeavesOfType(RAINDROP_VIEW_TYPE)[0];
			const explorer = leaf?.view instanceof RaindropSideView ? leaf.view : null;
			const root = explorer?.containerEl.children[1];
			return root?.nodeType === 1 ? (root as HTMLElement) : null;
		},
		unload() {
			plugin.onunload();
		},
	};
}

export function raindropRequests(requests: RecordedRequest[]): URL[] {
	return requests
		.map((request) => new URL(request.url))
		.filter((url) => url.pathname.includes("/raindrops/"));
}

export function lastRaindropRequest(requests: RecordedRequest[]): URL | undefined {
	const urls = raindropRequests(requests);
	return urls[urls.length - 1];
}

export async function flushPromises(): Promise<void> {
	for (let i = 0; i < 12; i += 1) {
		await Promise.resolve();
	}
}

export async function waitUntil(predicate: () => boolean, timeoutMs = 1000): Promise<void> {
	const started = Date.now();
	while (!predicate()) {
		if (Date.now() - started > timeoutMs) {
			throw new Error("Timed out waiting for condition.");
		}
		await new Promise((resolve) => window.setTimeout(resolve, 10));
	}
}

export async function waitForExplorerReady(harness: PluginHarness): Promise<void> {
	await waitUntil(() => {
		const root = harness.getExplorerRoot();
		if (!root) return false;
		if (root.querySelector(".raindrop-status-loading")) return false;
		return Boolean(root.querySelector(".raindrop-results, .raindrop-status"));
	});
}

export async function waitForDebounce(): Promise<void> {
	await new Promise((resolve) => window.setTimeout(resolve, 250));
	await flushPromises();
}

export function click(element: Element | null): void {
	if (!element) throw new Error("Cannot click a missing element.");
	element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

export function submit(form: HTMLFormElement | null): void {
	if (!form) throw new Error("Cannot submit a missing form.");
	form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
}
