# AI Auto-Tag & Link for Obsidian

**AI Auto-Tag & Link** is a powerful plugin that uses AI (Google Gemini, OpenAI, or Local LLMs) to automatically analyze your notes and generate relevant **Tags** and **Related Links**.

It helps you keep your vault organized and discover connections between your ideas without manual effort.

![Demo](https://your-demo-gif-url-here.gif)

## ✨ Key Features

- **🏷️ Smart Tagging**: Automatically extracts category and topic tags from your note content.
- **🔗 Contextual Linking**: Generates "Related" keywords. If a keyword matches an existing note title in your vault, it links to it.
- **👁️ Multi-modal Vision**: Analyze images inside your notes (requires a model with vision support like GPT-4o or Gemini 1.5).
- **📝 Interactive Mode**: Preview suggested tags in a confirmation popup before applying them. You stay in control.
- **📂 Batch Processing**: Right-click a folder to process all notes inside it at once. Perfect for organizing old notes.
- **🧠 Context Awareness**: The AI is aware of your existing tags and note titles, reducing duplicates and hallucinated links.

## 🚀 Getting Started

### 1. Installation

1. Open Obsidian **Settings** > **Community Plugins**.
2. Turn off **Safe Mode**.
3. Click **Browse** and search for `AI Auto-Tag & Link`.
4. Click **Install** and then **Enable**.

### 2. Configuration

1. Go to **Settings** > **AI Auto-Tag & Link**.
2. **Provider**: Choose your AI provider.
   - **Google Gemini**: Requires an API Key.
   - **OpenAI**: Requires an API Key.
   - **Ollama / Local**: Set `Base URL` to `http://localhost:11434/v1` and Model to your local model name (e.g., `llama3`).
3. **Model Name**: Enter the model ID you want to use (e.g., `gemini-1.5-flash`, `gpt-4o`, `gpt-oss:20b`).

### 3. Usage

You can trigger the AI from the **Ribbon Icon** (✨), **Command Palette**, or **Right-click menu**.

- **Generate Both**: Extracts both tags and related keywords.
- **Generate Tags Only**: Extracts only tags.
- **Interactive Mode**: If enabled in settings, you will see a popup to approve changes.

## 🛠️ Advanced Settings

- **Interactive Mode**: Toggle on/off the confirmation modal.
- **Use Vision**: Enable this to let AI see images embedded in your notes.
- **Related Property Name**: Customize the frontmatter key used for keywords (default: `related keyword`).

## 🔒 Privacy Policy

This plugin sends your note content (and images if Vision is enabled) to the AI Provider you select in the settings (e.g., Google or OpenAI).
- The data is sent **only** when you explicitly run a command.
- No data is sent to the plugin author or any other third parties.
- If you use **Local LLM (Ollama)**, your data never leaves your computer.

## 🤝 Contributing

Contributions are welcome! Please feel free to feel an issue or submit a Pull Request.

## 📄 License

MIT License
