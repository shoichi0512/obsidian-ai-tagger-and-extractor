/*
 * AI Auto-Tag & Link plugin for Obsidian
 * This file is the main entry point for the plugin.
 */

const { Plugin, PluginSettingTab, Setting, Notice, Menu, Modal, TFile, TFolder, requestUrl } = require("obsidian");

// --- Translation Strings ---
const TRANSLATIONS = {
	en: {
		ribbonIconTitle: "AI Tagger Commands",
		noActiveFile: "No active file.",
		apiKeyMissing: "Please enter your API Key in the settings.",
		processing: "AI processing ({provider}): {filename}...",
		success: "Done! AI extracted keywords and tags.",
		errorParsing: "Failed to parse AI response.",
		errorGeneric: "Error occurred: {message}",
		cmdGenBoth: "Generate Both (Tags & Related)",
		cmdGenTags: "Generate Tags Only",
		cmdGenRelated: "Generate Related Only",
		cmdDelBoth: "Delete Both (Tags & Related)",
		cmdDelTags: "Delete Tags Only",
		cmdDelRelated: "Delete Related Only",
		clearedTags: "Tags cleared.",
		clearedRelated: "Related keywords cleared.",
		clearedBoth: "Tags and related keywords cleared.",
		settingsTitle: "AI Auto-Tag & Link Settings",
		sectionUI: "UI Settings",
		settingUILang: "UI Language",
		settingUILangDesc: "Language for the plugin interface and messages.",
		sectionProvider: "AI Provider Settings",
		settingProvider: "Provider",
		settingProviderDesc: "Select the AI provider.",
		settingBaseUrl: "Base URL",
		settingBaseUrlDesc: "API Endpoint URL.",
		settingApiKey: "API Key",
		settingApiKeyDesc: "Enter your API Key.",
		settingModel: "Model Name",
		settingModelDesc: "Model ID (Leave empty to use default).",
		sectionGen: "Generation Settings",
		settingCount: "Keyword & Tag Count",
		settingCountDesc: "Number of items to extract (1-10).",
		settingOutLang: "Output Language",
		settingOutLangDesc: "Language for the extracted keywords and tags.",
		settingRelatedName: "Related Property Name",
		settingRelatedNameDesc: "Property name for the extraction of related keywords.",
		settingInteractive: "Interactive Mode",
		settingInteractiveDesc: "Show a confirmation modal before applying tags.",
		settingVision: "Use Vision (Images)",
		settingVisionDesc: "Analyze images in the note (requires supported model).",
		modalTitle: "AI Suggested Tags & Keywords",
		modalApply: "Apply Selected",
		modalCancel: "Cancel",
		batchProcessing: "Processing {current}/{total}: {filename}",
		batchDone: "Batch processing complete!"
	},
	ja: {
		ribbonIconTitle: "AI Tagger コマンド",
		noActiveFile: "ノートが開かれていません。",
		apiKeyMissing: "設定画面でAPIキーを入力してください。",
		processing: "AI解析中 ({provider}): {filename}...",
		success: "完了！AIが抽出しました。",
		errorParsing: "AIからの応答の解析に失敗しました。",
		errorGeneric: "エラーが発生しました: {message}",
		cmdGenBoth: "生成: 両方 (タグと関連ワード)",
		cmdGenTags: "生成: タグのみ",
		cmdGenRelated: "生成: 関連ワードのみ",
		cmdDelBoth: "削除: 両方 (タグと関連ワード)",
		cmdDelTags: "削除: タグのみ",
		cmdDelRelated: "削除: 関連ワードのみ",
		clearedTags: "タグを削除しました。",
		clearedRelated: "関連ワードを削除しました。",
		clearedBoth: "タグと関連ワードを削除しました。",
		settingsTitle: "AI Auto-Tag & Link 設定",
		sectionUI: "UI設定",
		settingUILang: "表示言語",
		settingUILangDesc: "プラグインの表示言語とメッセージの言語。",
		sectionProvider: "AIプロバイダー設定",
		settingProvider: "プロバイダー",
		settingProviderDesc: "使用するAIプロバイダーを選択してください。",
		settingBaseUrl: "Base URL",
		settingBaseUrlDesc: "APIのエンドポイントURL。",
		settingApiKey: "APIキー",
		settingApiKeyDesc: "APIキーを入力してください。",
		settingModel: "モデル名",
		settingModelDesc: "モデルID (空欄の場合はデフォルトが使用されます)。",
		sectionGen: "生成設定",
		settingCount: "抽出数",
		settingCountDesc: "抽出するキーワードとタグの数 (1〜10)。",
		settingOutLang: "出力言語",
		settingOutLangDesc: "キーワードとタグの出力言語。",
		settingRelatedName: "関連プロパティ名",
		settingRelatedNameDesc: "関連ワードを出力するプロパティの名前 (Default: related keyword)。",
		settingInteractive: "インタラクティブモード",
		settingInteractiveDesc: "タグ適用前に確認画面を表示します。",
		settingVision: "画像解析 (マルチモーダル)",
		settingVisionDesc: "ノート内の画像も解析に含めます (対応モデルが必要)。",
		modalTitle: "AI Suggested Tags & Keywords",
		modalApply: "適用",
		modalCancel: "キャンセル",
		batchProcessing: "一括処理中 {current}/{total}: {filename}",
		batchDone: "一括処理が完了しました！"
	}
};

// --- Default Settings ---
const DEFAULT_SETTINGS = {
	uiLanguage: "en",
	provider: "openai",
	apiKey: "",
	model: "",
	baseUrl: "https://api.openai.com/v1",
	keywordCount: 5,
	language: "English",
	relatedPropertyName: "related keyword",
	interactiveMode: true,
	useVision: false
};

// --- Model Provider URLs ---
const PROVIDER_URLS = {
	openai: "https://api.openai.com/v1",
	gemini: "", // Gemini uses specific formatting
	grok: "https://api.x.ai/v1",
	claude: "https://api.anthropic.com/v1",
	deepseek: "https://api.deepseek.com/v1",
	mistral: "https://api.mistral.ai/v1",
	other: ""
};

/**
 * Main Plugin Class
 */
module.exports = class AITaggerPlugin extends Plugin {

	/**
	 * Helper to get translated string
	 */
	t(key) {
		let lang = this.settings.uiLanguage;
		return TRANSLATIONS[lang][key] || TRANSLATIONS.en[key];
	}

	async onload() {
		await this.loadSettings();

		// 1. Ribbon Icon
		this.addRibbonIcon("sparkles", this.t("ribbonIconTitle"), (evt) => {
			let menu = new Menu();

			menu.addItem((item) => item
				.setTitle(this.t("cmdGenBoth"))
				.setIcon("sparkles")
				.onClick(() => {
					let file = this.app.workspace.getActiveFile();
					if (file) this.runAI(file, "both");
				}));

			menu.addItem((item) => item
				.setTitle(this.t("cmdGenTags"))
				.setIcon("tag")
				.onClick(() => {
					let file = this.app.workspace.getActiveFile();
					if (file) this.runAI(file, "tags");
				}));

			menu.addItem((item) => item
				.setTitle(this.t("cmdGenRelated"))
				.setIcon("link")
				.onClick(() => {
					let file = this.app.workspace.getActiveFile();
					if (file) this.runAI(file, "related");
				}));

			menu.addSeparator();

			menu.addItem((item) => item
				.setTitle(this.t("cmdDelBoth"))
				.setIcon("trash")
				.onClick(() => {
					let file = this.app.workspace.getActiveFile();
					if (file) this.deleteMeta(file, "both");
				}));

			menu.showAtMouseEvent(evt);
		});

		// 2. Commands
		this.addCommand({
			id: "gen-both",
			name: this.t("cmdGenBoth"),
			editorCallback: async (editor, view) => {
				if (view.file) this.runAI(view.file, "both");
			}
		});

		this.addCommand({
			id: "gen-tags",
			name: this.t("cmdGenTags"),
			editorCallback: async (editor, view) => {
				if (view.file) this.runAI(view.file, "tags");
			}
		});

		this.addCommand({
			id: "gen-related",
			name: this.t("cmdGenRelated"),
			editorCallback: async (editor, view) => {
				if (view.file) this.runAI(view.file, "related");
			}
		});

		this.addCommand({
			id: "delete-meta",
			name: this.t("cmdDelBoth"),
			editorCallback: async (editor, view) => {
				if (view.file) this.deleteMeta(view.file, "both");
			}
		});

		// 3. Folder Context Menu (Batch Processing)
		this.registerEvent(
			this.app.workspace.on("file-menu", (menu, file) => {
				if (file instanceof TFolder) {
					menu.addItem((item) => {
						item
							.setTitle(this.t("cmdGenBoth"))
							.setIcon("sparkles")
							.onClick(() => this.runBatchAI(file));
					});
				}
			})
		);

		// 4. Settings Tab
		this.addSettingTab(new AITaggerSettingTab(this.app, this));
	}

	/**
	 * Batch Process all markdown files in a folder
	 */
	async runBatchAI(folder) {
		let files = [];
		// Recursive file collection
		if (folder instanceof TFolder) {
			TFolder.prototype.isPrototypeOf(folder) // Ensure it's a folder prototype check just in case, though instanceof is usually enough
				? this.app.vault.recurseChildren(folder, (f) => {
					if (f instanceof TFile && f.extension === "md") {
						files.push(f);
					}
				})
				: files.push(folder); // Should not happen based on logic above
		} else {
			new Notice("Not a folder");
			return;
		}

		let total = files.length;
		let current = 0;

		for (let file of files) {
			current++;
			new Notice(this.t("batchProcessing")
				.replace("{current}", current)
				.replace("{total}", total)
				.replace("{filename}", file.basename));

			// Run AI in silent mode (no modal)
			await this.runAI(file, "both", true);
		}
		new Notice(this.t("batchDone"));
	}

	/**
	 * Core Logic: Run AI for a specific file
	 */
	async runAI(file, type, silent = false) {
		// Validation
		if (this.settings.provider !== "gemini" && !this.settings.apiKey && !this.settings.baseUrl.includes("localhost")) {
			new Notice(this.t("apiKeyMissing"));
			return;
		}
		if (this.settings.provider === "gemini" && !this.settings.apiKey) {
			new Notice(this.t("apiKeyMissing"));
			return;
		}

		// Notification
		let msg = this.t("processing")
			.replace("{provider}", this.settings.provider)
			.replace("{filename}", file.basename);
		if (!silent) new Notice(msg);

		try {
			// Read Content
			let content = await this.app.vault.read(file);

			// Vision Support: Extract images if enabled
			let images = this.settings.useVision ? await this.extractReferencedImages(file, content) : [];

			// Call API
			let result = await this.callAI(content, type, images);

			if (result) {
				if (this.settings.interactiveMode && !silent) {
					// Interactive Mode: Show Modal
					new ModalTagSelection(this.app, result, async (selected) => {
						await this.updateFrontMatter(file, selected, type);
						new Notice(this.t("success"));
					}, this.t.bind(this)).open();
				} else {
					// Direct Mode: Apply immediately
					await this.updateFrontMatter(file, result, type);
					if (!silent) new Notice(this.t("success"));
				}
			} else {
				new Notice(this.t("errorParsing"));
			}
		} catch (error) {
			console.error(error);
			new Notice(this.t("errorGeneric").replace("{message}", error.message));
		}
	}

	/**
	 * Helper: Extract first 3 images from note content
	 */
	async extractReferencedImages(file, content) {
		let images = [];
		const regex = /!\[\[(.*?)\]\]|!\[(.*?)\]\((.*?)\)/g;
		let match;
		let count = 0;

		while ((match = regex.exec(content)) !== null && count < 3) {
			let link = match[1] || match[3];
			if (!link) continue;

			let imageFile = this.app.metadataCache.getFirstLinkpathDest(link, file.path);
			if (imageFile && ["png", "jpg", "jpeg", "webp"].includes(imageFile.extension)) {
				let binary = await this.app.vault.readBinary(imageFile);
				let base64 = this.arrayBufferToBase64(binary);
				images.push({ mime: "image/" + imageFile.extension, data: base64 });
				count++;
			}
		}
		return images;
	}

	arrayBufferToBase64(buffer) {
		let binary = "";
		let bytes = new Uint8Array(buffer);
		let len = bytes.byteLength;
		for (let i = 0; i < len; i++) {
			binary += String.fromCharCode(bytes[i]);
		}
		return window.btoa(binary);
	}

	/**
	 * Delete metadata (cleanup)
	 */
	async deleteMeta(file, type) {
		await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
			if (type === "both" || type === "tags") {
				delete frontmatter.tags;
			}
			if (type === "both" || type === "related") {
				delete frontmatter[this.settings.relatedPropertyName];
			}
		});

		if (type === "tags") new Notice(this.t("clearedTags"));
		else if (type === "related") new Notice(this.t("clearedRelated"));
		else new Notice(this.t("clearedBoth"));
	}

	/**
	 * Get existing tags for context
	 */
	getExistingTags() {
		const tags = this.app.metadataCache.getTags();
		return Object.keys(tags).map(t => t.replace("#", "")).slice(0, 100).join(", ");
	}

	/**
	 * Get existing notes for context
	 */
	getExistingNotes() {
		const files = this.app.vault.getFiles();
		return files.map(f => f.basename).sort((a, b) => b.length - a.length).slice(0, 500).join(", ");
	}

	/**
	 * Generate Prompt for LLM
	 */
	formatPrompt(content, type) {
		let count = this.settings.keywordCount;
		let lang = this.settings.language;
		let relatedProp = this.settings.relatedPropertyName;

		let instructions = "";
		let jsonKeys = "";

		if (type === "both" || type === "related") {
			instructions += `- Extract important keywords and add them to the "${relatedProp}" list (${count} items).\n`;
			instructions += `- Do NOT wrap words in [[ ]] for the "${relatedProp}" list (raw words only).\n`;
			instructions += `- If a extracted keyword matches one of the "Existing Notes", prefer that exact name.\n`;
			jsonKeys += `"${relatedProp}"`;
		}

		if (type === "both" || type === "tags") {
			instructions += `- Extract suitable categories or topics and add them to the "tags" list (${count} items).\n`;
			instructions += `- Prefer using tags from "Existing Tags" if applicable.\n`;
			if (jsonKeys) jsonKeys += ", ";
			jsonKeys += '"tags"';
		}

		return `
        You are an excellent note-taking assistant.
        Analyze the following text (and images if provided) and extract the specified information in JSON format.
        
        # Context
        - Existing Tags: ${this.getExistingTags()}
        - Existing Notes: ${this.getExistingNotes()}

        # Instructions
        ${instructions}
        - The output language MUST be "${lang}".
        
        # Constraints
        - Output MUST be in valid JSON format only.
        - Use exactly the keys: ${jsonKeys}.
        - Do NOT include markdown formatting. Return raw JSON.
        
        # Target Text
        ${content.substring(0, 10000)}
        `;
	}

	/**
	 * Dispatcher to correct AI provider
	 */
	async callAI(content, type, images = []) {
		if (this.settings.provider === "gemini") {
			return this.callGemini(content, type, images);
		} else {
			return this.callOpenAICompatible(content, type, images);
		}
	}

	/**
	 * Call Google Gemini API
	 */
	async callGemini(content, type, images) {
		let prompt = this.formatPrompt(content, type);
		let model = this.settings.model || "gemini-1.5-flash";
		let url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.settings.apiKey}`;

		let parts = [{ text: prompt }];
		if (images.length > 0) {
			parts = [...parts, ...images.map(img => ({
				inlineData: { mimeType: img.mime, data: img.data }
			}))];
		}

		let response = await requestUrl({
			url: url,
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				contents: [{ parts: parts }],
				generationConfig: { responseMimeType: "application/json" }
			})
		});

		let data = response.json;
		if (data.candidates && data.candidates.length > 0) {
			return JSON.parse(data.candidates[0].content.parts[0].text);
		}
		return null;
	}

	/**
	 * Call OpenAI Compatible API
	 */
	async callOpenAICompatible(content, type, images) {
		let prompt = this.formatPrompt(content, type);
		let baseUrl = this.settings.baseUrl;
		if (baseUrl.endsWith("/")) baseUrl = baseUrl.slice(0, -1);

		let url = `${baseUrl}/chat/completions`;
		let model = this.settings.model || "gpt-3.5-turbo";

		let messageContent = [{ type: "text", text: prompt }];
		if (images.length > 0) {
			messageContent = [...messageContent, ...images.map(img => ({
				type: "image_url",
				image_url: { url: `data:${img.mime};base64,${img.data}` }
			}))];
		}

		let response = await requestUrl({
			url: url,
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"Authorization": `Bearer ${this.settings.apiKey}`
			},
			body: JSON.stringify({
				model: model,
				messages: [
					{ role: "system", content: "You are a helpful assistant that outputs JSON." },
					{ role: "user", content: messageContent }
				],
				response_format: { type: "json_object" }
			})
		});

		let data = response.json;
		if (data.choices && data.choices.length > 0) {
			return JSON.parse(data.choices[0].message.content);
		}
		return null;
	}

	/**
	 * Update Note Frontmatter with results
	 */
	async updateFrontMatter(file, result, type) {
		await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
			let relatedKey = this.settings.relatedPropertyName;

			// Update Related Keywords
			if ((type === "both" || type === "related") && result[relatedKey] && Array.isArray(result[relatedKey])) {
				if (!frontmatter[relatedKey]) frontmatter[relatedKey] = [];

				// Ensure array
				let current = Array.isArray(frontmatter[relatedKey]) ? frontmatter[relatedKey] : [frontmatter[relatedKey]];

				// Format as links
				let newLinks = result[relatedKey].map(word => `[[${word.replace(/^\[\[|\]\]$/g, "")}]]`);

				// Merge unique
				frontmatter[relatedKey] = [...new Set([...current, ...newLinks])].filter(Boolean);
			}

			// Update Tags
			if ((type === "both" || type === "tags") && result.tags && Array.isArray(result.tags)) {
				if (!frontmatter.tags) frontmatter.tags = [];

				let current = Array.isArray(frontmatter.tags) ? frontmatter.tags : [frontmatter.tags];
				frontmatter.tags = [...new Set([...current, ...result.tags])].filter(Boolean);
			}
		});
	}

	onunload() { }

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
};

/**
 * Settings Tab Class
 */
class AITaggerSettingTab extends PluginSettingTab {
	constructor(app, plugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	t(key) {
		return this.plugin.t(key);
	}

	display() {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl("h2", { text: this.t("settingsTitle") });

		// --- UI Settings ---
		containerEl.createEl("h3", { text: this.t("sectionUI") });
		new Setting(containerEl)
			.setName(this.t("settingUILang"))
			.setDesc(this.t("settingUILangDesc"))
			.addDropdown(dropdown => dropdown
				.addOption("en", "English")
				.addOption("ja", "Japanese")
				.setValue(this.plugin.settings.uiLanguage)
				.onChange(async (value) => {
					this.plugin.settings.uiLanguage = value;
					await this.plugin.saveSettings();
					this.display();
				}));

		// --- Provider Settings ---
		containerEl.createEl("h3", { text: this.t("sectionProvider") });
		new Setting(containerEl)
			.setName(this.t("settingProvider"))
			.setDesc(this.t("settingProviderDesc"))
			.addDropdown(dropdown => dropdown
				.addOption("openai", "OpenAI")
				.addOption("gemini", "Google Gemini")
				.addOption("grok", "Grok (xAI)")
				.addOption("claude", "Claude (Anthropic)")
				.addOption("deepseek", "DeepSeek")
				.addOption("mistral", "Mistral AI")
				.addOption("other", "Other (Local AI / Custom)")
				.setValue(this.plugin.settings.provider)
				.onChange(async (value) => {
					this.plugin.settings.provider = value;
					if (value !== "other" && PROVIDER_URLS[value]) {
						this.plugin.settings.baseUrl = PROVIDER_URLS[value];
					}
					await this.plugin.saveSettings();
					this.display();
				}));

		if (this.plugin.settings.provider !== "gemini") {
			new Setting(containerEl)
				.setName(this.t("settingBaseUrl"))
				.setDesc(this.t("settingBaseUrlDesc"))
				.addText(text => text
					.setPlaceholder("https://api.openai.com/v1")
					.setValue(this.plugin.settings.baseUrl)
					.onChange(async (value) => {
						this.plugin.settings.baseUrl = value;
						await this.plugin.saveSettings();
					}));
		}

		new Setting(containerEl)
			.setName(this.t("settingApiKey"))
			.setDesc(this.t("settingApiKeyDesc"))
			.addText(text => text
				.setPlaceholder("sk-...")
				.setValue(this.plugin.settings.apiKey)
				.onChange(async (value) => {
					this.plugin.settings.apiKey = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName(this.t("settingModel"))
			.setDesc(this.t("settingModelDesc"))
			.addText(text => text
				.setPlaceholder("gpt-4o, gemini-1.5-flash, etc.")
				.setValue(this.plugin.settings.model)
				.onChange(async (value) => {
					this.plugin.settings.model = value;
					await this.plugin.saveSettings();
				}));

		// --- Generation Settings ---
		containerEl.createEl("h3", { text: this.t("sectionGen") });

		new Setting(containerEl)
			.setName(this.t("settingInteractive"))
			.setDesc(this.t("settingInteractiveDesc"))
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.interactiveMode)
				.onChange(async (value) => {
					this.plugin.settings.interactiveMode = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName(this.t("settingVision"))
			.setDesc(this.t("settingVisionDesc"))
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.useVision)
				.onChange(async (value) => {
					this.plugin.settings.useVision = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName(this.t("settingCount"))
			.setDesc(this.t("settingCountDesc"))
			.addSlider(slider => slider
				.setLimits(1, 10, 1)
				.setValue(this.plugin.settings.keywordCount)
				.setDynamicTooltip()
				.onChange(async (value) => {
					this.plugin.settings.keywordCount = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName(this.t("settingOutLang"))
			.setDesc(this.t("settingOutLangDesc"))
			.addDropdown(dropdown => dropdown
				.addOption("Japanese", "Japanese")
				.addOption("English", "English")
				.setValue(this.plugin.settings.language)
				.onChange(async (value) => {
					this.plugin.settings.language = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName(this.t("settingRelatedName"))
			.setDesc(this.t("settingRelatedNameDesc"))
			.addText(text => text
				.setPlaceholder("related keyword")
				.setValue(this.plugin.settings.relatedPropertyName)
				.onChange(async (value) => {
					this.plugin.settings.relatedPropertyName = value;
					await this.plugin.saveSettings();
				}));
	}
}

/**
 * Interactive Selection Modal
 */
class ModalTagSelection extends Modal {
	constructor(app, result, onSubmit, t) {
		super(app);
		this.result = result;
		this.onSubmit = onSubmit;
		this.t = t;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.createEl("h2", { text: this.t("modalTitle") });

		let tags = this.result.tags || [];
		// Determine related key dynamically or default
		let relatedKey = Object.keys(this.result).find(k => k !== "tags") || "related";
		let related = this.result[relatedKey] || [];

		// --- Section: Tags ---
		if (tags.length > 0) contentEl.createEl("h3", { text: "Tags" });
		tags.forEach(tag => {
			new Setting(contentEl)
				.setName(tag)
				.addToggle(toggle => toggle
					.setValue(true)
					.onChange(value => {
						if (value) {
							if (!this.result.tags.includes(tag)) this.result.tags.push(tag);
						} else {
							this.result.tags = this.result.tags.filter(i => i !== tag);
						}
					}));
		});

		// --- Section: Related ---
		if (related.length > 0) contentEl.createEl("h3", { text: "Related" });
		related.forEach(item => {
			new Setting(contentEl)
				.setName(item)
				.addToggle(toggle => toggle
					.setValue(true)
					.onChange(value => {
						if (value) {
							if (!this.result[relatedKey].includes(item)) this.result[relatedKey].push(item);
						} else {
							this.result[relatedKey] = this.result[relatedKey].filter(i => i !== item);
						}
					}));
		});

		// --- Actions ---
		new Setting(contentEl)
			.addButton(btn => btn
				.setButtonText(this.t("modalApply"))
				.setCta()
				.onClick(() => {
					this.close();
					this.onSubmit(this.result);
				}))
			.addButton(btn => btn
				.setButtonText(this.t("modalCancel"))
				.onClick(() => {
					this.close();
				}));
	}

	onClose() {
		let { contentEl } = this;
		contentEl.empty();
	}
}
