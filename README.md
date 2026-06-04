---
title: ASUS TUF Gaming Showroom
emoji: 🎮
colorFrom: yellow
colorTo: green
sdk: static
pinned: false
---

# 🎮 ASUS TUF Gaming Interactive Showroom

An elite, high-energy cinematic scrollytelling experience for the ASUS TUF Gaming Laptop Series. Features 3D product animations on scroll, a live interactive telemetry dashboard, native HTML5 audio components, and pixel-perfect high-density graphics.

This project was built using an **AI-Collaborative Development Workflow**, where the architecture, design, and technical decisions were guided by a human Product Owner / Technical Director in tandem with advanced AI coding agents.

👉 **Live Demo:** [ASUS TUF Gaming Showroom on Hugging Face Spaces](https://huggingface.co/spaces/itachii9090/asus-tuf-showroom)

---

## 🛠️ Tech Stack & Architecture

* **HTML5 / CSS3 (Vanilla)**: A premium responsive layout featuring a dark-themed cyberpunk aesthetic, custom CSS keyframes, chromatic glitch filters, and 3D card tilt matrices.
* **Vanilla JavaScript (ES6)**: High-performance 3D canvas render engine, real-time scroll velocity tracking, LERP (Linear Interpolation) camera shifting, and interactive hotspots.
* **Native Streaming Audio**: Fully optimized static stream playback rate and volume modulation synced directly to scroll velocity.
* **Git LFS (Large File Storage)**: Structured version control pipeline configured to track and stream heavy image formats (`.avif`, `.jpeg`) and video-based audio assets.

---

## 💎 Key Features & Interactive Mechanics

### 1. High-Performance Canvas Render Engine
Rather than loading resource-heavy 3D models directly in the browser, the showroom preloads high-density, sequential animation frames. As the user scrolls, JavaScript dynamically draws and interpolates (`LERP`) frames onto an HTML5 Canvas, creating a smooth, interactive 60FPS disassembly animation.

### 2. Adaptive Camera & Hotspot Shifts
* **Viewport Tracking**: On desktop screens, the canvas shifts horizontally (`14%` width) when narrative blocks appear to keep the laptop visual clear of the text.
* **Precision Lock-on**: Absolute-positioned tactical hotspots dynamically calculate their coordinates based on physical canvas bounds, ensuring they lock onto specific hardware components (hinge, fan, GPU) during the explosion sequence.
* **Mobile Portrait Zoom**: When viewed on mobile viewports (or in desktop mode on portrait devices), the engine scales the rendering scale to `1.65x` to minimize letterbox black voids and frame the product prominently.

### 3. Tactical Game Benchmarks Command Center
Features a real-time cross-fading panel displaying frames-per-second (FPS), thermal statistics, and GPU loads for 6 flagship AAA titles (Cyberpunk 2077, God of War Ragnarok, Elden Ring, Spider-Man 2, Call of Duty MW3, and Black Myth: Wukong). 
* Selecting a game triggers a hardware-accelerated transition that cross-fades the full-bleed background art.
* Dynamically shifts borders and neon glows to match each title's brand color scheme.

---

## 🤖 Case Study: The AI-Collaborative Workflow

This project highlights a modern development model: **Human Technical Direction + AI Execution**. 

As the **Technical Director & Product Owner**, the developer:
1. **Defined System Requirements**: Guided the transition from Web Audio API synthesizers to native HTML5 streaming elements for superior page performance.
2. **Conducted Visual QA & UX Polish**: Identified critical layout constraints (e.g., text block squishing on high-resolution displays) and directed code adjustments to enforce a spacious `500px` card width with responsive `3.5rem` mobile margin buffers.
3. **Optimized Scrolling Physics**: Identified scroll-lag and modified the timeline overview start from `15%` scroll height to `8%`, causing the laptop disassembly to engage instantly on the first interaction.
4. **Curated Creative Direction**: Guided the selection of AAA titles and layout offsets to ensure the site felt premium, high-energy, and aligned with ASUS TUF's tactical branding.

---

## 🚀 How to Run Locally

1. Clone the repository:
   ```bash
   git clone <your-repository-url>
   cd asus-tuf-showroom
   ```
2. Make sure Git LFS is installed and pull the large media assets:
   ```bash
   git lfs install
   git lfs pull
   ```
3. Start a local server:
   * Using Python:
     ```bash
     python -m http.server 8000
     ```
   * Using Node.js:
     ```bash
     npx http-server -p 8000
     ```
4. Open your browser and navigate to `http://localhost:8000`.

---

## 📦 How to Push to GitHub

If you want to host this code on your own GitHub portfolio:

1. Create a new public repository on GitHub (do not initialize it with a README or `.gitignore`).
2. Add your GitHub remote to this project:
   ```bash
   git remote add github https://github.com/<your-username>/<your-repo-name>.git
   ```
3. Push your code to GitHub:
   ```bash
   git push -u github master
   ```
