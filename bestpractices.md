# Best Practices & Design Nuggets

This document serves as a living record of architectural decisions and coding guidelines learned during the development process. The goal is to maintain modularity, keeping individual files focused on single responsibilities (Single Responsibility Principle).

## 🧱 File Structure Philosophy
1.  **Small Files:** Keep files small by function. Aim for one file per logical component or service (e.g., `map_generator.js`, `enemy_ai.js`).
2.  **Separation of Concerns:** Do not mix data definitions, core logic, and UI/UX simulation in the same file.
    *   `game_models.js`: Should *only* contain type definitions (classes/structs) and static constants (e.g., all skill templates).
    *   `combat_engine.js`: Should *only* contain pure calculation functions (e.g., `calculateDamage`).
    *   `game_manager.js`: Should *only* orchestrate the flow (the state machine).
    *   `progression_system.js`: Should *only* handle leveling, point allocation, and stat modification logic.

## 📐 Module Design Guidelines
*   **Function Scope:** Functions should be small, ideally doing one thing well. If a function grows beyond 50-75 lines, consider splitting it into two or more smaller functions/modules.
*   **Dependencies:** When a file needs to use another module's logic (e.g., `game_manager` using `combat_engine`), the dependency should be explicit via imports/requires.

## 🖥️ UI/UX & Architecture Notes
*   **Mobile First:** All state management and action handlers must assume touch input, meaning actions are triggered by coordinates or discrete IDs, not sequential button presses.
*   **State Management:** The central game loop (`game_manager.js`) is the single source of truth for combat state. Any module that modifies state (like `progression_system.js` upon victory) must communicate changes back to the manager.

## 💡 Future Considerations
*   **GUI Layer:** When building the actual UI, it should consume the output/state from `game_manager.js` and render it, rather than containing game logic itself. This keeps the core engine clean.