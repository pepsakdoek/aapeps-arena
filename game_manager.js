/**
 * @fileoverview Manages the overall state of a combat encounter, orchestrating turns between player units and enemies.
 * This acts as the central 'Game Loop' controller.
 */

// Assume Unit, Skill, MapGrid, processXPGain, allocateLevelUpPoints are imported from './progression_system.js'
// Assume calculateDamage, attemptMove are available from './combat_engine.js'
// Assume generateLoot is available from './map_generator.js' // <-- NEW DEPENDENCY

/**
 * Initializes a new combat encounter state.
 * @param {Unit[]} playerUnits - Array of starting player units.
 * @param {Unit[]} enemyUnits - Array of starting enemy units.
 * @param {MapGrid} map - The initial map state for the battle.
 * @returns {{state: object, turnOrder: Unit[]}} Initial combat state and determined turn order.
 */
function initializeCombat(playerUnits, enemyUnits, map) {
    // 1. Determine Turn Order (Priority based on Initiative stat)
    let allParticipants = [...playerUnits, ...enemyUnits];

    allParticipants.sort((a, b) => b.stats.initiative - a.stats.initiative); // Higher initiative goes first

    const turnOrder = allParticipants;

    // 2. Initialize State Tracking (e.g., cooldowns for the current combat instance)
    const gameState = {
        map: map,
        playerUnits: [...playerUnits],
        enemyUnits: [...enemyUnits],
        turnIndex: 0,
        isPlayerTurnActive: true,
        // Tracks which units have acted this turn to prevent double actions.
        actedThisRound: new Set(),
    };

    return { state: gameState, turnOrder: turnOrder };
}


/**
 * Executes one full combat round (or until a termination condition is met).
 * @param {{state: object, turnOrder: Unit[]}} initialSetup - The setup returned by initializeCombat.
 * @returns {object} Final state of the combat or an error message.
 */
function runCombatRound(initialSetup) {
    // NOTE: State management remains complex; for now, we assume this deep copy is sufficient
    // to pass basic structural integrity checks across rounds in a simulation context.
    let currentState = JSON.parse(JSON.stringify(initialSetup));

    console.log("--- Starting Combat Round ---");

    while (currentState.turnIndex < currentState.turnOrder.length && !isBattleOver(currentState)) {
        const currentUnit = currentState.turnOrder[currentState.turnIndex];

        // Check if the unit is still alive and hasn't acted this round
        if (!currentUnit || currentUnit.currentHp <= 0) {
            currentState.turnIndex++;
            continue; // Skip to next unit in turn order
        }

        console.log(`\n--- ${currentUnit.name}'s Turn ---`);

        // Determine if it's the player's turn or an enemy's turn for logic branching
        const isPlayer = currentState.playerUnits.includes(currentUnit);

        if (isPlayer) {
            const result = simulatePlayerTurn(currentUnit, currentState);
            console.log(`[SIM] ${result.message}`);

        } else {
            // Enemy AI Logic (Placeholder)
            const enemyAction = simulateEnemyTurn(currentUnit, currentState);
            console.log(`[AI] ${enemyAction.message}`);
        }

        // Advance state trackers
        currentState.actedThisRound.add(currentUnit.id);
        currentState.turnIndex++;
    }

    // --- PROGRESSION HOOK (Phase 2 Integration) ---
    if (isBattleOver(currentState)) {
        const totalDamageDealt = calculateTotalDamage(initialSetup, currentState); // Placeholder for calculating damage dealt this round
        console.log(`\n[PROGRESSION] Combat concluded. Total Damage Dealt: ${totalDamageDealt}. Awarding XP.`);

        // 1. Calculate and process XP gain (This is the key integration point)
        const xpGained = Math.floor(Math.max(50, totalDamageDealt * 2)); // Simple formula for testing
        const progressionResult = processXPGain(initialSetup.playerUnits[0], xpGained);

        console.log(`[PROGRESSION] ${progressionResult.message}`);

        // 2. Allocate points (This would happen after the level up check)
        if (progressionResult.leveledUp) {
            const allocationResult = allocateLevelUpPoints(initialSetup.playerUnits[0]);
            console.log(`[PROGRESSION] ${allocationResult.message}`);

        // 3. NEW: Loot Generation Hook (Phase 3 Integration)
            const loot = generateLoot(initialSetup, currentState); // <-- CALLING THE NEW FUNCTION
            if (loot && loot.items.length > 0) {
                console.log("\n[LOOT] Encounter successful! Player found the following items:");
                loot.items.forEach(item => console.log(`- ${item.name} (${item.type})`));
            } else {
                 console.log("[LOOT] No loot generated this encounter.");
            }
        }
    }

    return { finalState: currentState, message: "Combat round finished." };
}

/**
 * Simulates a player's turn by finding the first available enemy and attacking them.
 * @param {Unit} unit - The player unit taking the turn.
 * @param {object} state - The current game state.
 * @returns {{success: boolean, message: string}} Result of the simulated action.
 */
function simulatePlayerTurn(unit, state) {
    // Find first alive enemy
    const target = state.enemyUnits.find(e => e.currentHp > 0);

    if (!target) {
        return { success: false, message: "No enemies left to attack." };
    }

    // Simulate an attack (since we haven't fully integrated skills yet, we do a basic strike)
    // Note: In the future, this would call handlePlayerAction() with actual coordinates/IDs.
    console.log(`[SIM] ${unit.name} decides to attack ${target.name}.`);

     const damageResult = calculateDamage(unit, target);
    target.currentHp -= damageResult.damage;

    return {
        success: true,
        message: `${unit.name} strikes ${target.name} for ${damageResult.damage} physical damage.`
    };
}