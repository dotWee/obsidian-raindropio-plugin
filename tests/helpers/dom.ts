interface DomElementInfo {
	cls?: string | string[];
	text?: string | DocumentFragment;
	attr?: Record<string, string | number | boolean | null>;
	title?: string;
	parent?: Node;
	value?: string;
	type?: string;
	placeholder?: string;
	href?: string;
	prepend?: boolean;
}

function applyDomInfo(el: HTMLElement, options?: DomElementInfo | string): void {
	if (!options) return;
	if (typeof options === "string") {
		el.className = options;
		return;
	}

	if (options.cls) {
		const classes = Array.isArray(options.cls) ? options.cls : options.cls.split(/\s+/);
		el.classList.add(...classes.filter(Boolean));
	}
	if (options.text !== undefined) {
		if (typeof options.text === "string") el.textContent = options.text;
		else el.appendChild(options.text);
	}
	if (options.attr) {
		for (const [name, value] of Object.entries(options.attr)) {
			if (value === null) el.removeAttribute(name);
			else el.setAttribute(name, String(value));
		}
	}
	if (options.title) el.title = options.title;
	if (options.value !== undefined && "value" in el) {
		(el as HTMLInputElement).value = options.value;
	}
	if (options.type && el.tagName === "INPUT") (el as HTMLInputElement).type = options.type;
	if (options.placeholder && el.tagName === "INPUT") (el as HTMLInputElement).placeholder = options.placeholder;
	if (options.href && el.tagName === "A") (el as HTMLAnchorElement).href = options.href;
}

function createEl<K extends keyof HTMLElementTagNameMap>(
	this: Node,
	tag: K,
	options?: DomElementInfo | string,
	callback?: (el: HTMLElementTagNameMap[K]) => void,
): HTMLElementTagNameMap[K] {
	const el = document.createElement(tag);
	applyDomInfo(el, options);
	callback?.(el);
	this.appendChild(el);
	return el;
}

export function installObsidianDomHelpers(): void {
	const proto = Node.prototype as Node & {
		empty?: () => void;
		createEl?: typeof createEl;
		createDiv?: (options?: DomElementInfo | string, callback?: (el: HTMLDivElement) => void) => HTMLDivElement;
	};
	const installed = Node.prototype as Node & { __raindropTestDomHelpers?: boolean };
	if (installed.__raindropTestDomHelpers) return;
	installed.__raindropTestDomHelpers = true;

	proto.empty = function empty(this: Node): void {
		while (this.firstChild) this.removeChild(this.firstChild);
	};

	proto.createEl = createEl;
	proto.createDiv = function createDiv(this: Node, options, callback) {
		return this.createEl("div", options, callback);
	};

	const elementProto = Element.prototype as Element & {
		setText?: (value: string | DocumentFragment) => void;
		addClass?: (...classes: string[]) => void;
		setAttr?: (name: string, value: string | number | boolean | null) => void;
	};
	elementProto.setText = function setText(this: Element, value: string | DocumentFragment): void {
		this.empty();
		if (typeof value === "string") this.textContent = value;
		else this.appendChild(value);
	};
	elementProto.addClass = function addClass(this: Element, ...classes: string[]): void {
		this.classList.add(...classes);
	};
	elementProto.setAttr = function setAttr(this: Element, name: string, value: string | number | boolean | null): void {
		if (value === null) this.removeAttribute(name);
		else this.setAttribute(name, String(value));
	};

	const htmlProto = HTMLElement.prototype as HTMLElement & {
		toggle?: (show: boolean) => void;
	};
	htmlProto.toggle = function toggle(this: HTMLElement, show: boolean): void {
		this.style.display = show ? "" : "none";
	};
}
