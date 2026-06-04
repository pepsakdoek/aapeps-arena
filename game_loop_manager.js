/**
 * @fileoverview The master controller that orchestrates the entire player experience, from map traversal to victory screen.
 * This module acts as the main entry point for running the game loop.
 */

// Assume all necessary components are imported/available:
// - initializeCombat (from game_manager.js)
// - runCombatRound (from game_manager.js)
// - generateBasicMap, findStartEndPoints (from map_generator.js)
// - processXPGain, allocateLevelUpPoints (from progression_system.js)

/**
 * Runs the entire game loop simulation from start to finish.
 * @param {Unit} startingPlayerUnit - The unit that begins the adventure.
 * @returns {string} A summary message of the final outcome.
 */
function runGameLoop(startingPlayerUnit) {
    console.log("=============================================");
    console.log("✨ STARTING FULL GAME LOOP SIMULATION ✨");
    console.log("=============================================");

    // --- 1. INITIAL SETUP (Exploration Start) ---
    const map = generateBasicMap(5, 5); // Use a fixed size for the first room test
    const startCoords = findStartEndPoints(map).start;

    // Place player unit at the starting tile
    const initialPlayerUnit = { ...startingPlayerUnit, position: startCoords };
    console.log(`[SETUP] Player placed at (${startCoords.x}, ${startCoords.y}).`);

    // For a simple test, we'll assume one enemy spawns in the next room/area.
    const initialEnemy = { /* ... mock enemy setup ... */ id: "enemy_mage_01", name: "Wild Mage", charClass: 'Mage', maxHp: 12, currentHp: 12, level: 1, xp: 0, stats: { strength: 8, intelligence: 14, constitution: 8 }, moveRange: 3, initiative: 12, learnedSkills: [], equipment: {} };
    const initialEnemyUnit = { ...initialEnemy, position: { x: 4, y: 1 } };

    // Initialize combat state for the first encounter
    let initialSetup = initializeCombat([initialPlayerUnit], [initialEnemyUnit], map);
    console.log(`[LOOP] Encounter detected! Starting Combat Round.`);

    // --- 2. COMBAT ENCOUNTER (The core loop) ---
    const combatResult = runCombatRound(initialSetup);

    if (!isBattleOver(combatResult.finalState)) {
        return "ERROR: Combat did not resolve correctly.";
    }

    // --- 3. POST-COMBAT REWARDS & CONTINUATION (The Polish) ---
    console.log("\n=============================================");
    console.log("✨ PHASE 4 COMPLETE: REWARD PROCESSING ✨");
    console.log("=============================================");

    // The progression system was already called inside runCombatRound, but we can add a final summary here.
    const finalPlayer = initialSetup.playerUnits[0];
    console.log(`Final Player State Check: Level ${finalPlayer.level}, HP ${finalPlayer.currentHp}/${finalPlayer.maxHp}`);

    // Simulate moving to the next area/room after victory
    console.log("\n--- Transitioning to Next Area ---");
    return "SUCCESS: The player survived the encounter, gained experience, and is ready to explore the next section of the dungeon.";
}