# Simple Chat App

A modern, real-time chat application built with vanilla JavaScript, HTML, CSS, and Firebase Realtime Database. 

## Features
- Real-time messaging
- Typing indicators
- Online user count
- Emoji picker
- Modern, dark-themed UI

## Prerequisites
Because this project uses JavaScript ES modules (`<script type="module">`), you cannot simply double-click the `index.html` file to run it. You must serve it over a local web server to avoid CORS issues.

## How to Launch and Use

### Option 1: Using VS Code (Recommended)
1. Open this project folder in Visual Studio Code.
2. Install the **Live Server** extension (by Ritwick Dey) if you don't have it already.
3. Right-click on `index.html` and select **"Open with Live Server"**.
4. The app will automatically open in your default browser.

### Option 2: Using Node.js / npm
If you have Node.js installed, you can use `serve`:
1. Open a terminal in this project folder.
2. Run the command: `npx serve .`
3. Open your browser and go to the local address provided in the terminal (usually `http://localhost:3000`).

### Option 3: Using Python
If you have Python installed, you can start a simple server:
1. Open a terminal in this project folder.
2. Run the command: `python -m http.server 8000`
3. Open your browser and navigate to `http://localhost:8000`.

## Usage
1. Once the app is running in your browser, enter a username (3-20 characters) when prompted.
2. Click **Join Chat**.
3. You can now send messages, use emojis, and chat in real-time with other users on the same app!
