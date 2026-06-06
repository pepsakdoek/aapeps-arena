import { useState, useEffect, useCallback } from 'react'
import './App.css'
import TacticalScene from './TacticalScene'
import ProgressionPanel from './ProgressionPanel'
import MainMenu from './MainMenu'
import OptionsMenu from './OptionsMenu'
import CharacterSelect from './CharacterSelect'
import { generateBasicMap } from './core/map_generator'
import { initializeCombat, nextTurn, updateVisibility } from './core/game_manager'
import type { CombatState as CombatStateType } from './core/game_manager'
import type { Unit, Skill, UnitClass } from './core/game_models'
import { CLASS_TEMPLATES, fighterSkills, mageSkills, assassinSkills, enchanterSkills, basicMeleeAttack } from './core/game_models'
import { handlePlayerAction, validateMove } from './core/combat_engine'

type ActionMode = 'IDLE' | 'MOVE' | 'SKILL' | 'CONFIRM_MOVE';
type GameView = 'MAIN_MENU' | 'OPTIONS' | 'CHAR_SELECT' | 'COMBAT';

function App() {
  const [view, setView] = useState<GameView>('MAIN_MENU')
  const [combatState, setCombatState] = useState<CombatStateType | null>(null)
  const [logs, setLogs] = useState<string[]>([])
  const [actionMode, setActionMode] = useState<ActionMode>('IDLE')
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null)
  const [pendingMoveCoords, setPendingMoveCoords] = useState<{x: number, y: number} | null>(null)
  const [isProgressionOpen, setIsProgressionOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  // Settings with persistence (with migration from old xcom_ keys)
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('aapep_settings') || localStorage.getItem('xcom_settings');
    return saved ? JSON.parse(saved) : { sound: true, music: true, quality: 'high' };
  });

  // Combat State persistence
  useEffect(() => {
    const savedCombat = localStorage.getItem('aapep_battle_state') || localStorage.getItem('xcom_battle_state');
    if (savedCombat) {
        setCombatState(JSON.parse(savedCombat));
    }
  }, []);

  useEffect(() => {
    if (combatState) {
        localStorage.setItem('aapep_battle_state', JSON.stringify(combatState));
    } else {
        localStorage.removeItem('aapep_battle_state');
    }
  }, [combatState]);

  useEffect(() => {
    localStorage.setItem('aapep_settings', JSON.stringify(settings));
  }, [settings]);

  const startNewGame = (selectedClasses: UnitClass[]) => {
    const spawnPoints = [{x: 1, y: 1}, {x: 2, y: 1}, {x: 1, y: 2}, {x: 2, y: 2}]; // Player spawn zone
    const enemySpawn = {x: 10, y: 10};
    const map = generateBasicMap(12, 12, [...spawnPoints, enemySpawn]);
    
    const createUnit = (id: string, name: string, charClass: UnitClass, x: number, y: number): Unit => {
      const template = CLASS_TEMPLATES[charClass];
      const classSkills = charClass === 'Fighter' ? fighterSkills : 
                          charClass === 'Mage' ? mageSkills : 
                          charClass === 'Assassin' ? assassinSkills : enchanterSkills;

      return {
        id,
        name,
        charClass,
        maxHp: template.maxHp!,
        currentHp: template.maxHp!,
        maxMp: template.maxMp!,
        currentMp: template.maxMp!,
        level: 1,
        xp: 0,
        stats: { ...template.stats! } as any,
        points: { active: 0, passive: 2, attribute: 5 },
        moveRange: template.moveRange!,
        visionRange: template.visionRange!,
        totalTU: 2,
        currentTU: 2,
        currentX: x,
        currentY: y,
        learnedSkills: [basicMeleeAttack, ...classSkills],
        activePassives: [],
        statusEffects: [],
        equipment: { weapon: null, armor: null, rings: [null, null], footwear: null }
      };
    };

    const heroes = selectedClasses.map((c, i) => createUnit(`player_${i}`, `Hero ${i+1}`, c, spawnPoints[i].x, spawnPoints[i].y));
    const enemy = createUnit('enemy_01', 'Shadow Mage', 'Mage', enemySpawn.x, enemySpawn.y);

    const initialState = initializeCombat(heroes, [enemy], map);
    setCombatState(initialState);
    setLogs(["Welcome to Aapep's Arena!", "Eliminate all threats."]);
    setView('COMBAT');
  };

  const executeIncrementalMove = async (unit: Unit, path: {x: number, y: number, cost: number}[], tuCost: number) => {
    if (!combatState) return;
    setIsProcessing(true);
    
    let workingState = { ...combatState };
    const startTile = workingState.map.tiles.find(t => t.x === unit.currentX && t.y === unit.currentY);
    if (startTile) startTile.occupantId = null;

    for (let i = 0; i < path.length; i++) {
        const step = path[i];
        unit.currentX = step.x;
        unit.currentY = step.y;
        
        updateVisibility(workingState);

        if (i < path.length - 1) {
            const nextStep = path[i+1];
            const nextTile = workingState.map.tiles.find(t => t.x === nextStep.x && t.y === nextStep.y);
            if (nextTile && nextTile.isVisible && (nextTile.type === 'obstacle' || nextTile.occupantId)) {
                setLogs(prev => [...prev, `[SYSTEM] ${unit.name} stopped! Block revealed.`]);
                break;
            }
        }

        setCombatState({ 
            ...workingState, 
            playerUnits: workingState.playerUnits.map(u => u.id === unit.id ? { ...unit } : { ...u }),
            enemyUnits: workingState.enemyUnits.map(u => ({ ...u })),
            map: { ...workingState.map, tiles: workingState.map.tiles.map(t => ({ ...t })) }
        });

        await new Promise(r => setTimeout(r, 150));
    }

    const finalTile = workingState.map.tiles.find(t => t.x === unit.currentX && t.y === unit.currentY);
    if (finalTile) finalTile.occupantId = unit.id;
    unit.currentTU -= tuCost;

    const finalState = {
        ...workingState,
        playerUnits: workingState.playerUnits.map(u => u.id === unit.id ? { ...unit } : { ...u }),
        enemyUnits: workingState.enemyUnits.map(u => ({ ...u }))
    };
    
    if (unit.currentTU <= 0) {
        setLogs(prev => [...prev, `${unit.name} exhausted.`]);
        const turnResult = nextTurn(finalState);
        setCombatState({ ...turnResult.state });
        setLogs(prev => [...prev, ...turnResult.messages]);
    } else {
        setCombatState(finalState);
    }
    setIsProcessing(false);
  };

  const processTurns = useCallback(async (state: CombatStateType) => {
    if (state.isBattleOver || isProcessing) return;
    setIsProcessing(true);
    let currentState = { ...state };

    while (!currentState.isBattleOver) {
        const currentUnit = currentState.turnOrder[currentState.currentTurnIndex];
        const isPlayer = currentState.playerUnits.some(p => p.id === currentUnit.id);
        if (isPlayer && currentUnit.currentHp > 0) break;

        const result = nextTurn(currentState);
        currentState = { ...result.state };
        await new Promise(r => setTimeout(r, 800));
        setCombatState({ ...currentState });
        setLogs(prev => [...prev, ...result.messages]);
    }
    setIsProcessing(false);
  }, [isProcessing]);

  useEffect(() => {
    if (view === 'COMBAT' && combatState && !combatState.isBattleOver && !isProcessing) {
        const currentUnit = combatState.turnOrder[combatState.currentTurnIndex];
        const isPlayer = combatState.playerUnits.some(p => p.id === currentUnit.id);
        if (!isPlayer || currentUnit.currentHp <= 0) {
            processTurns(combatState);
        }
    }
  }, [view, combatState, isProcessing, processTurns]);

  const handleTileClick = useCallback(async (x: number, y: number) => {
    if (!combatState || combatState.isBattleOver || isProgressionOpen || isProcessing) return;

    if (actionMode === 'MOVE' || actionMode === 'CONFIRM_MOVE') {
        setPendingMoveCoords({x, y});
        setActionMode('CONFIRM_MOVE');
        return;
    }

    if (actionMode === 'SKILL' && selectedSkillId) {
      const currentUnit = combatState.turnOrder[combatState.currentTurnIndex];
      const targetUnit = [...combatState.playerUnits, ...combatState.enemyUnits].find(u => u.currentX === x && u.currentY === y);
      const action = { type: 'skill', skillId: selectedSkillId, target: targetUnit || { x, y } };
      const result = handlePlayerAction(currentUnit, combatState.map, action);
      executeActionSuccess(result, currentUnit);
    }
  }, [combatState, actionMode, selectedSkillId, isProgressionOpen, isProcessing]);

  const confirmMove = () => {
    if (!combatState || !pendingMoveCoords) return;
    const currentUnit = combatState.turnOrder[combatState.currentTurnIndex];
    const validation = validateMove(currentUnit, combatState.map, pendingMoveCoords);
    if (validation.success && validation.path) {
        setActionMode('IDLE');
        setPendingMoveCoords(null);
        executeIncrementalMove(currentUnit, validation.path, validation.tuCost!);
    } else {
        setLogs(prev => [...prev, `[SYSTEM] ${validation.message}`]);
    }
  };

  const executeActionSuccess = (result: any, currentUnit: Unit) => {
    if (!combatState) return;
    setLogs(prev => [...prev, `[PLAYER] ${result.message}`]);

    if (result.success) {
      setActionMode('IDLE');
      setSelectedSkillId(null);
      setPendingMoveCoords(null);
      
      const newState = { 
        ...combatState, 
        playerUnits: combatState.playerUnits.map(u => ({ ...u })), 
        enemyUnits: combatState.enemyUnits.map(u => ({ ...u })),
        turnOrder: combatState.turnOrder.map(u => ({ ...u }))
      };

      updateVisibility(newState);

      if (currentUnit.currentTU <= 0) {
          const turnResult = nextTurn(newState);
          setCombatState({ ...turnResult.state });
          setLogs(prev => [...prev, ...turnResult.messages]);
      } else {
          setCombatState(newState);
      }
    } else {
        setCombatState({ ...combatState });
    }
  };

  const endTurn = () => {
    if (!combatState || isProcessing) return;
    setActionMode('IDLE');
    setSelectedSkillId(null);
    setPendingMoveCoords(null);
    
    const clonedState = {
        ...combatState,
        playerUnits: combatState.playerUnits.map(u => ({ ...u })),
        enemyUnits: combatState.enemyUnits.map(u => ({ ...u })),
        turnOrder: combatState.turnOrder.map(u => ({ ...u }))
    };

    const result = nextTurn(clonedState);
    setCombatState({ ...result.state });
    setLogs(prev => [...prev, ...result.messages]);
  };

  const currentUnit = combatState?.turnOrder[combatState.currentTurnIndex];
  const isPlayerTurn = combatState && currentUnit && combatState.playerUnits.some(p => p.id === currentUnit.id);
  const activeHero = isPlayerTurn ? currentUnit : combatState?.playerUnits[0];

  if (view === 'MAIN_MENU') {
    return <MainMenu 
        onNewGame={() => setView('CHAR_SELECT')} 
        onResume={() => setView('COMBAT')} 
        onOptions={() => setView('OPTIONS')} 
        hasSave={!!combatState} 
    />;
  }

  if (view === 'OPTIONS') {
    return <OptionsMenu 
        settings={settings} 
        onUpdate={(k, v) => setSettings({...settings, [k]: v})} 
        onBack={() => setView('MAIN_MENU')} 
    />;
  }

  if (view === 'CHAR_SELECT') {
    return <CharacterSelect 
        onSelect={startNewGame} 
        onBack={() => setView('MAIN_MENU')} 
    />;
  }

  return (
    <div className="app-container">
      <div className="ui-overlay top">
        <div className="status-panel">
          {currentUnit && (
            <>
              <h3 style={{ color: isPlayerTurn ? '#00f2ff' : '#ff4444' }}>
                {currentUnit.name}'s Turn {isPlayerTurn ? '(YOU)' : '(AI)'}
              </h3>
              <div className="unit-meta">
                <span className="class-tag">{currentUnit.charClass}</span>
                <span className="level-tag">Lvl {currentUnit.level}</span>
              </div>
              <div className="stat-bars">
                <div className="bar-container">
                  <div className="bar hp" style={{ width: `${(currentUnit.currentHp / (currentUnit.maxHp || 1)) * 100}%` }}></div>
                  <span>HP: {currentUnit.currentHp}/{currentUnit.maxHp}</span>
                </div>
                {currentUnit.maxMp > 0 && (
                  <div className="bar-container">
                    <div className="bar mp" style={{ width: `${(currentUnit.currentMp / (currentUnit.maxMp || 1)) * 100}%` }}></div>
                    <span>MP: {currentUnit.currentMp}/{currentUnit.maxMp}</span>
                  </div>
                )}
                <div className="tu-container">
                    <span className="tu-label">TU:</span>
                    {Array.from({ length: currentUnit.totalTU || 2 }).map((_, i) => (
                        <div key={i} className={`tu-pip ${i < (currentUnit.currentTU ?? 0) ? 'filled' : ''}`}></div>
                    ))}
                </div>
              </div>
              {currentUnit.statusEffects.length > 0 && (
                <div className="status-container">
                    {currentUnit.statusEffects.map(s => (
                        <span key={s.id} className={`status-badge ${s.type}`}>{s.name} ({s.duration})</span>
                    ))}
                </div>
              )}
              {actionMode !== 'IDLE' && (
                <p className="targeting-mode">
                    {actionMode === 'MOVE' ? 'Select Destination' : 
                     actionMode === 'CONFIRM_MOVE' ? 'Confirm Destination?' :
                     `Targeting: ${currentUnit.learnedSkills.find(s => s.id === selectedSkillId)?.name}`}
                </p>
              )}
            </>
          )}
        </div>
        <button className="menu-exit-btn" onClick={() => setView('MAIN_MENU')}>PAUSE</button>
      </div>

      <div className="viewport">
        {combatState && (
          <TacticalScene 
            map={combatState.map} 
            playerUnits={combatState.playerUnits}
            enemyUnits={combatState.enemyUnits}
            currentUnit={combatState.turnOrder[combatState.currentTurnIndex]}
            actionMode={actionMode === 'CONFIRM_MOVE' ? 'MOVE' : actionMode}
            selectedSkillId={selectedSkillId}
            pendingMoveCoords={pendingMoveCoords}
            onTileClick={handleTileClick} 
          />
        )}
      </div>

      {isProgressionOpen && activeHero && (
        <ProgressionPanel 
            unit={activeHero} 
            onUpdate={(u) => {
                const newState = {
                    ...combatState!,
                    playerUnits: combatState!.playerUnits.map(p => p.id === u.id ? u : p),
                    turnOrder: combatState!.turnOrder.map(p => p.id === u.id ? u : p)
                };
                setCombatState(newState);
            }} 
            onClose={() => setIsProgressionOpen(false)} 
        />
      )}

      <div className="ui-overlay bottom">
        <div className="log-panel">
          {logs.slice(-5).map((log, i) => (
            <div key={i} className="log-entry">{log}</div>
          ))}
        </div>
        
        {!combatState?.isBattleOver && (
          <div className="action-panel">
            {isPlayerTurn && !isProcessing && (
                <>
                    {actionMode === 'CONFIRM_MOVE' ? (
                        <button className="confirm-btn active" onClick={confirmMove}>Confirm Move</button>
                    ) : (
                        <button 
                            className={actionMode === 'MOVE' ? 'active' : ''}
                            onClick={() => setActionMode(actionMode === 'MOVE' ? 'IDLE' : 'MOVE')}
                        >
                            Move
                        </button>
                    )}
                    {currentUnit.learnedSkills.map(skill => {
                        const isLocked = currentUnit.level < skill.unlockLevel;
                        return (
                            <button 
                            key={skill.id}
                            className={`${(actionMode === 'SKILL' && selectedSkillId === skill.id) ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                            disabled={isLocked || skill.currentCooldown > 0 || (skill.costType === 'mp' && currentUnit.currentMp < skill.baseCost)}
                            onClick={() => {
                                if (actionMode === 'SKILL' && selectedSkillId === skill.id) {
                                    setActionMode('IDLE');
                                    setSelectedSkillId(null);
                                } else {
                                    setActionMode('SKILL');
                                    setSelectedSkillId(skill.id);
                                    setPendingMoveCoords(null);
                                }
                            }}
                            title={isLocked ? `Unlocks at Lvl ${skill.unlockLevel}` : skill.description}
                            >
                            {isLocked ? '???' : `${skill.name} ${skill.currentCooldown > 0 ? `(${skill.currentCooldown})` : ''}`}
                            </button>
                        );
                    })}
                </>
            )}
            <button 
                disabled={isProcessing}
                onClick={endTurn}
            >
                {isPlayerTurn ? "End Turn" : "Wait for AI..."}
            </button>
            <button className="prog-toggle-btn" onClick={() => setIsProgressionOpen(true)}>Squad</button>
          </div>
        )}

        {combatState?.isBattleOver && (
          <div className="game-over-panel">
            <h2>{combatState.victory ? "VICTORY!" : "DEFEAT"}</h2>
            <button onClick={() => window.location.reload()}>Restart</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
