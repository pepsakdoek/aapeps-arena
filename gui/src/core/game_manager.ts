/**
 * @fileoverview Manages the overall state of a combat encounter.
 */

import type { Unit, MapGrid, CombatState as CombatStateType } from './game_models';
import { handlePlayerAction, hasLineOfSight, getDistance } from './combat_engine';
import { getEnemyTurnAction } from './enemy_ai';
import { processXPGain, allocateLevelUpPoints } from './progression_system';
import { generateLoot } from './map_generator';

export interface CombatState {
    map: MapGrid;
    playerUnits: Unit[];
    enemyUnits: Unit[];
    turnOrder: Unit[];
    currentTurnIndex: number;
    isBattleOver: boolean;
    victory: boolean;
    round: number;
}

/**
 * Updates tile visibility based on player units' positions and vision ranges.
 */
export function updateVisibility(state: CombatState) {
    // 1. Reset current visibility
    state.map.tiles.forEach(t => t.isVisible = false);

    // 2. Calculate visibility for each player unit
    state.playerUnits.forEach(unit => {
        if (unit.currentHp <= 0) return;

        state.map.tiles.forEach(tile => {
            const dist = getDistance(unit.currentX, unit.currentY, tile.x, tile.y);
            // Default vision range to 5 if not specified
            const range = unit.visionRange || 5;
            if (dist <= range) {
                if (hasLineOfSight(unit.currentX, unit.currentY, tile.x, tile.y, state.map)) {
                    tile.isVisible = true;
                    tile.isExplored = true;
                }
            }
        });
    });
}

export function initializeCombat(playerUnits: Unit[], enemyUnits: Unit[], map: MapGrid): CombatState {
    const allParticipants = [...playerUnits, ...enemyUnits];
    allParticipants.sort((a, b) => (b.stats.initiative || 0) - (a.stats.initiative || 0));

    allParticipants.forEach(unit => {
        const tile = map.tiles.find(t => t.x === unit.currentX && t.y === unit.currentY);
        if (tile) {
            tile.occupantId = unit.id;
        }
    });

    const state: CombatState = {
        map: map,
        playerUnits: playerUnits,
        enemyUnits: enemyUnits,
        turnOrder: allParticipants,
        currentTurnIndex: 0,
        isBattleOver: false,
        victory: false,
        round: 1
    };

    updateVisibility(state);
    return state;
}

export function nextTurn(state: CombatState): { state: CombatState, messages: string[] } {
    if (state.isBattleOver) return { state, messages: ["Battle is already over."] };

    const currentUnit = state.turnOrder[state.currentTurnIndex];
    let log: string[] = [];

    if (currentUnit.currentHp <= 0) {
        state.currentTurnIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
        if (state.currentTurnIndex === 0) state.round++;
        return nextTurn(state);
    }

    // Refresh visibility at start of turn
    updateVisibility(state);

    // --- Status Effect Processing ---
    currentUnit.statusEffects.forEach((s) => {
        if (s.onTick) s.onTick(currentUnit);
        s.duration--;
        if (s.duration <= 0) {
            if (s.onExpire) s.onExpire(currentUnit);
            log.push(`[STATUS] ${s.name} on ${currentUnit.name} expired.`);
        }
    });
    currentUnit.statusEffects = currentUnit.statusEffects.filter(s => s.duration > 0);

    const isStunned = currentUnit.statusEffects.some(s => s.id === 'stun');
    if (isStunned) {
        log.push(`[STATUS] ${currentUnit.name} is STUNNED and skips their turn!`);
        state.currentTurnIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
        if (state.currentTurnIndex === 0) state.round++;
        return { state, messages: log };
    }

    const isPlayer = state.playerUnits.some(p => p.id === currentUnit.id);
    
    currentUnit.currentTU = currentUnit.totalTU || 2;

    currentUnit.learnedSkills.forEach(s => {
        if (s.currentCooldown > 0) s.currentCooldown--;
    });

    if (!isPlayer) {
        log.push(`[TURN] It's ${currentUnit.name}'s turn (Enemy).`);
        const action = getEnemyTurnAction(currentUnit, state.map, state.playerUnits);
        const result = handlePlayerAction(currentUnit, state.map, action);
        log.push(`[AI] ${result.message}`);
    } else {
        log.push(`[TURN] It's ${currentUnit.name}'s turn (Player).`);
    }

    const playersAlive = state.playerUnits.filter(u => u.currentHp > 0);
    const enemiesAlive = state.enemyUnits.filter(u => u.currentHp > 0);

    if (playersAlive.length === 0 || enemiesAlive.length === 0) {
        state.isBattleOver = true;
        state.victory = enemiesAlive.length === 0 && playersAlive.length > 0;
        
        log.push(state.victory ? "--- VICTORY! ---" : "--- DEFEAT ---");
        
        if (state.victory) {
            const xpGained = 100;
            state.playerUnits.forEach(u => {
                const prog = processXPGain(u, xpGained);
                log.push(prog.message);
                if (prog.leveledUp) {
                    const alloc = allocateLevelUpPoints(u);
                    log.push(alloc.message);
                }
            });

            const loot = generateLoot({ playerUnits: state.playerUnits, enemyUnits: state.enemyUnits }, state);
            if (loot.success) {
                log.push(`[LOOT] Found: ${loot.items.map(i => i.name).join(', ')}`);
            }
        }
    }

    if (!state.isBattleOver) {
        state.currentTurnIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
        if (state.currentTurnIndex === 0) state.round++;
    }

    return { state, messages: log };
}
