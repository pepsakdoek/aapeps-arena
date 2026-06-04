/**
 * @fileoverview Manages the overall state of a combat encounter.
 */

import type { Unit, MapGrid } from './game_models';
import { handlePlayerAction } from './combat_engine';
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

export function initializeCombat(playerUnits: Unit[], enemyUnits: Unit[], map: MapGrid): CombatState {
    const allParticipants = [...playerUnits, ...enemyUnits];
    allParticipants.sort((a, b) => (b.stats.initiative || 0) - (a.stats.initiative || 0));

    allParticipants.forEach(unit => {
        const tile = map.tiles.find(t => t.x === unit.currentX && t.y === unit.currentY);
        if (tile) {
            tile.occupantId = unit.id;
        }
    });

    return {
        map: map,
        playerUnits: playerUnits,
        enemyUnits: enemyUnits,
        turnOrder: allParticipants,
        currentTurnIndex: 0,
        isBattleOver: false,
        victory: false,
        round: 1
    };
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

    // --- NEW: Status Effect Processing ---
    // 1. Tick Durations & Execute "onTick" (e.g., Poison, Burn)
    currentUnit.statusEffects.forEach((s, index) => {
        if (s.onTick) s.onTick(currentUnit);
        s.duration--;
        if (s.duration <= 0) {
            if (s.onExpire) s.onExpire(currentUnit);
            log.push(`[STATUS] ${s.name} on ${currentUnit.name} expired.`);
        }
    });
    currentUnit.statusEffects = currentUnit.statusEffects.filter(s => s.duration > 0);

    // 2. Check for Stun
    const isStunned = currentUnit.statusEffects.some(s => s.id === 'stun');
    if (isStunned) {
        log.push(`[STATUS] ${currentUnit.name} is STUNNED and skips their turn!`);
        state.currentTurnIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
        if (state.currentTurnIndex === 0) state.round++;
        return { state, messages: log };
    }

    const isPlayer = state.playerUnits.some(p => p.id === currentUnit.id);
    
    // --- NEW: Reset TU at start of turn ---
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

    const playersAlive = state.playerUnits.some(u => u.currentHp > 0);
    const enemiesAlive = state.enemyUnits.some(u => u.currentHp > 0);

    if (!playersAlive || !enemiesAlive) {
        state.isBattleOver = true;
        state.victory = enemiesAlive === 0;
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
