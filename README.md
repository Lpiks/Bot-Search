# Modular Lead Generation Bot Suite

## 📖 Overview
This project is a **Modular Lead Generation Bot Suite**, designed to automate the process of finding, extracting, and enriching business leads from various online platforms. Built with Node.js, it utilizes browser automation libraries like Playwright and Puppeteer, alongside stealth plugins to ensure smooth and uninterrupted scraping.

Instead of manually searching for prospects, this bot automates the data collection at scale, providing clean, enriched datasets (CSVs) and interactive React-based or HTML dashboards for sales and marketing teams.

---

## 🚀 Core Modules (Orchestrators)

The suite is divided into three primary lead generation pipelines. Each has its own dedicated entry point in the `Src` directory.

### 1. Google Maps Lead Generator (`Src/Main.js`)
This is the primary and most comprehensive module in the suite.
*   **Target:** Google Maps listings.
*   **Workflow:**
    1.  Searches Google Maps for specific business queries (e.g., "Restaurant") across designated areas (e.g., "Paris", "Alger").
    2.  Extracts basic information (Name, Phone, Rating, etc.).
    3.  **Enrichment:** Visits each business's website to scrape emails, social media links (Instagram, Facebook, LinkedIn, TikTok), and WhatsApp numbers. It also attempts to assign a "Website Score" and identify "Weaknesses" to aid in personalized sales pitches.
    4.  **LinkedIn Owner Search:** Attempts to find the business owner's LinkedIn profile (Note: This is automatically skipped for Algerian regions to avoid scraping blocks and optimize speed).
    5.  **Output:** Deduplicates leads, sorts them descending by Google Maps rating, saves them to a CSV file in the `Output` folder, and updates `all_leads.json` to feed the React Dashboard.

### 2. Instagram X-Ray Lead Generator (`Src/MainInstagram.js`)
*   **Target:** Instagram profiles.
*   **Workflow:** Uses Google "X-Ray" search techniques (dorking) to find and scrape highly targeted Instagram profiles based on the configured niche.
*   **Output:** Saves the extracted profile data to a CSV and automatically generates a standalone, visual HTML "Sales Dashboard" (`Instagram-Dashboard.html`).

### 3. Ouedkniss Lead Generator (`Src/MainOuedkniss.js`)
*   **Target:** Ouedkniss (Algeria's largest classifieds website).
*   **Workflow:** Scrapes direct ads from the Ouedkniss platform, making it a highly specialized tool for targeting the Algerian market.
*   **Output:** Saves the leads to a CSV file and generates a dedicated HTML Sales Dashboard (`Ouedkniss-Dashboard.html`).

---

## 🛠️ Technical Stack & Features

*   **Node.js**: The core runtime environment.
*   **Playwright & Puppeteer Extra**: Used for headless (and headed) browser automation.
*   **Stealth Automation**: Integrates `puppeteer-extra-plugin-stealth` to bypass standard bot-detection mechanisms on sites like Google and Instagram.
*   **Cheerio**: For fast, lightweight HTML parsing when full browser automation isn't necessary.
*   **CSV Writer**: For generating clean tabular data exports.
*   **React Dashboard**: A dedicated frontend application (`Dashboard/`) that consumes the scraped JSON data to provide an interactive "Command Center" for the sales team.

### Human-like Behavior
To prevent IP bans and CAPTCHAs, the bot implements randomized delays mimicking human interaction, configured in `Src/Config/Config.js`:
*   `betweenKeystrokes`
*   `betweenScrolls`
*   `afterResultClick`
*   `pageLoad` delays

---

## ⚙️ Configuration & Usage

The bot is highly configurable via environment variables (`.env`) and the central config file (`Src/Config/Config.js`).

### Key Settings
*   **`SEARCH_QUERY`**: The niche or business type to search for (e.g., "Web Agency").
*   **`SEARCH_AREA`**: Comma-separated list of locations (e.g., "London, Manchester").
*   **`RESULT_COUNT`**: The target number of leads to extract per area.
*   **`TEST_MODE`**: Set to `true` to limit the bot to scraping only 3 results for quick debugging and testing.
*   **`OPEN_BROWSER`**: Set to `true` to watch the browser in action (headed mode), or `false` to run it invisibly in the background.

### Running the Bots

**1. Google Maps Bot:**
```bash
npm run dev
# or
node Src/Main.js
```

**2. Instagram Bot:**
```bash
node Src/MainInstagram.js
```

**3. Ouedkniss Bot:**
```bash
node Src/MainOuedkniss.js
```

**4. Launch the React Dashboard:**
```bash
cd Dashboard
npm run dev
```

---

## 📁 Output
All generated CSV files and HTML dashboards are saved in the `Output/` directory. The JSON database feeding the React application is saved at `Dashboard/src/assets/all_leads.json`.
