# 🛠️ XCom Fantasy: Technical Documentation & Mechanics Review

## 🏃 Running the Application

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **NPM** (standard with Node.js)

### Installation & Launch
1.  **Open a terminal** in the project root (`XCom-Claude-Gemma`).
2.  **Navigate to the GUI folder**:
    ```powershell
    cd gui
    ```
3.  **Install dependencies**:
    ```powershell
    npm install
    ```
4.  **Start the development server**:
    ```powershell
    npm run dev
    ```
5.  **Access the game**: Open the URL shown in your terminal (typically `http://localhost:5173`).

---

## ⚔️ Class Mechanics Overhaul (Current State)

### 🧩 The "TU" vs "Attack Speed" Implementation
Our system is **turn-based**. In the MOBA-inspired prompt, "Attack Speed" was mentioned. In our engine, this translates to **Time Units (TU)** or **Action Economy** (as per XCom Games).

**Proposed Implementation for "Speed" buffs:**
- **Normal Turn**: A unit can perform 1 Movement and 1 Skill.
- **Speed Buff (e.g., Battle Cry, Haste)**: Grants an **"Extra Action"** and/or reduces skill costs/cooldowns.
- **Currently**: The engine handles 1 action per turn. I will update `game_manager.ts` to support multiple actions per turn if a "Haste" or "Berserk" status is present.

### 🧪 Status Effect Implications
| Status | Technical Implementation | Current Support |
| :--- | :--- | :--- |
| **Vulnerable** | Multiplier added to `calculateDamage` in `combat_engine.ts`. | ⚠️ Logic Defined, needs integration into Engine |
| **Stun** | `nextTurn` in `game_manager.ts` skips the unit if 'stun' exists in `statusEffects`. | ✅ Supported |
| **Stealth** | Unit mesh in `TacticalScene.tsx` becomes 30% visible; AI cannot target. | ⚠️ UI Supported, AI check needed |
| **Burn/Poison** | `onTick` function in `StatusEffect` runs at start of unit turn. | ✅ Model ready, loop integration needed |

---

## 🧬 Class Kits: Unlock & Scaling

### Unlock Schedule
- **Level 1** - **Level 5**: Choose any : Skill 1 (Primary), Skill 2 (CC/Utility), Basic Melee, Move.: Skill 3 (Movement/Escaping).
- **Level 6**: Allows picking Skill 4 (ULTIMATE).

### Passive Points
- **Rarity**: 1 Point every **2 Levels** (Lv 2, 4, 6...).
- **Class Locked**: You can only see/buy nodes matching your `charClass`.

---

## 📈 Technical Debt & Next Steps
1.  **Action Multiplicity**: Update the combat loop to allow units with "Haste" to take two actions before the turn ends.
2.  **Mage Combos**: Implement the "Vaporize" logic inside `executeSkill`.
3.  **Visuals**: Add 3D indicators for status effects (e.g., a green ring for Poison).

---

## 📱 PWA & GitHub Pages Deployment

### 1. Repository Setup
The project is configured to host on GitHub Pages. The `base` path in `gui/vite.config.ts` is currently set to `/XCom-Claude-Gemma/`. **If your repository name is different, please update that line.**

### 2. Automatic Deployment
A GitHub Actions workflow is provided in `.github/workflows/deploy.yml`. 
- **To Deploy:** Simply push your code to the `main` branch. GitHub will automatically build and host the `gui` folder.
- **Pages Setting:** In your GitHub repo, go to **Settings -> Pages** and ensure "Build and deployment" is set to **GitHub Actions**.

### 3. Installing as a PWA
Once hosted on HTTPS (GitHub Pages), you can "install" the game on your mobile device:
- **iOS (Safari):** Tap the **Share** button and select **"Add to Home Screen"**.
- **Android (Chrome):** Tap the **Menu (3 dots)** and select **"Install App"**.
The game will then run in a full-screen, standalone window without the browser UI.
