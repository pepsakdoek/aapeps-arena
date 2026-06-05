import React, { useEffect, useRef } from 'react';
import { Engine, Scene, ArcRotateCamera, Vector3, HemisphericLight, MeshBuilder, StandardMaterial, Color3, ActionManager, ExecuteCodeAction, Mesh, Animation, PointerEventTypes } from '@babylonjs/core';
import type { MapGrid, Unit, TileType } from './core/game_models';
import { getDistance } from './core/combat_engine';

interface TacticalSceneProps {
    map: MapGrid;
    playerUnits: Unit[];
    enemyUnits: Unit[];
    currentUnit: Unit | undefined;
    actionMode: 'IDLE' | 'MOVE' | 'SKILL';
    selectedSkillId: string | null;
    pendingMoveCoords: { x: number, y: number } | null;
    onTileClick: (x: number, y: number) => void;
}

const TacticalScene: React.FC<TacticalSceneProps> = ({ map, playerUnits, enemyUnits, currentUnit, actionMode, selectedSkillId, pendingMoveCoords, onTileClick }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const sceneRef = useRef<Scene | null>(null);
    const unitMeshesRef = useRef<Map<string, Mesh>>(new Map());
    const tileMeshesRef = useRef<Map<string, Mesh>>(new Map());
    const hoverMeshRef = useRef<Mesh | null>(null);

    const propsRef = useRef({ onTileClick, actionMode, selectedSkillId, pendingMoveCoords });
    useEffect(() => {
        propsRef.current = { onTileClick, actionMode, selectedSkillId, pendingMoveCoords };
    }, [onTileClick, actionMode, selectedSkillId, pendingMoveCoords]);

    useEffect(() => {
        if (!canvasRef.current) return;

        const engine = new Engine(canvasRef.current, true);
        const scene = new Scene(engine);
        sceneRef.current = scene;
        scene.clearColor = new Color3(0.02, 0.02, 0.05).toColor4(1);

        const camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 3, 15, Vector3.Zero(), scene);
        camera.attachControl(canvasRef.current, true);

        const light = new HemisphericLight("light", new Vector3(0, 1, 0), scene);
        light.intensity = 0.7;

        const hoverBox = MeshBuilder.CreateBox("hoverBox", { size: 0.9, height: 0.2 }, scene);
        const hoverMat = new StandardMaterial("hoverMat", scene);
        hoverMat.diffuseColor = new Color3(1, 1, 1);
        hoverMat.alpha = 0.4;
        hoverBox.material = hoverMat;
        hoverBox.isVisible = false;
        hoverBox.isPickable = false;
        hoverMeshRef.current = hoverBox;

        const offsetX = -(map.width - 1) / 2;
        const offsetY = -(map.height - 1) / 2;

        map.tiles.forEach(tile => {
            const isObstacle = tile.type === 'obstacle';
            const box = MeshBuilder.CreateBox(`tile_${tile.x}_${tile.y}`, {
                width: 0.9,
                depth: 0.9,
                height: isObstacle ? 1 : 0.05
            }, scene);

            box.position.x = tile.x + offsetX;
            box.position.z = tile.y + offsetY;
            box.position.y = isObstacle ? 0.5 : -0.05;
            box.metadata = { x: tile.x, y: tile.y, isObstacle };
            tileMeshesRef.current.set(`${tile.x},${tile.y}`, box);
        });

        scene.onPointerObservable.add((pointerInfo) => {
            switch (pointerInfo.type) {
                case PointerEventTypes.POINTERMOVE:
                    const pickInfo = pointerInfo.pickInfo;
                    if (pickInfo?.hit && pickInfo.pickedMesh && pickInfo.pickedMesh.name.startsWith('tile_')) {
                        const meta = pickInfo.pickedMesh.metadata;
                        // Always allow hover box on any non-obstacle tile
                        if (meta && !meta.isObstacle) {
                            hoverBox.position.x = pickInfo.pickedMesh.position.x;
                            hoverBox.position.z = pickInfo.pickedMesh.position.z;
                            hoverBox.position.y = 0.1;
                            hoverBox.isVisible = true;
                            return;
                        }
                    }
                    hoverBox.isVisible = false;
                    break;
                
                case PointerEventTypes.POINTERPICK:
                    const pick = pointerInfo.pickInfo;
                    if (pick?.hit && pick.pickedMesh) {
                        let targetX: number | undefined;
                        let targetY: number | undefined;

                        if (pick.pickedMesh.name.startsWith('tile_')) {
                            targetX = pick.pickedMesh.metadata.x;
                            targetY = pick.pickedMesh.metadata.y;
                        } else if (pick.pickedMesh.name.startsWith('unit_')) {
                            // Fix: Use absolutePosition to find the tile beneath the unit
                            const absPos = pick.pickedMesh.absolutePosition;
                            const tileMesh = Array.from(tileMeshesRef.current.values()).find(t => 
                                Math.abs(t.position.x - absPos.x) < 0.1 && 
                                Math.abs(t.position.z - absPos.z) < 0.1
                            );
                            if (tileMesh) {
                                targetX = tileMesh.metadata.x;
                                targetY = tileMesh.metadata.y;
                            }
                        }

                        if (targetX !== undefined && targetY !== undefined) {
                            propsRef.current.onTileClick(targetX, targetY);
                        }
                    }
                    break;
            }
        });

        engine.runRenderLoop(() => {
            scene.render();
        });

        window.addEventListener('resize', () => engine.resize());

        return () => {
            engine.dispose();
            unitMeshesRef.current.clear();
            tileMeshesRef.current.clear();
        };
    }, [map.width, map.height]);

    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene || !currentUnit) return;

        const mats = {
            walkable: new StandardMaterial("walkable", scene),
            obstacle: new StandardMaterial("obstacle", scene),
            fog: new StandardMaterial("fog", scene),
            blue: new StandardMaterial("blue", scene),
            yellow: new StandardMaterial("yellow", scene),
            red: new StandardMaterial("red", scene),
            confirm: new StandardMaterial("confirm", scene)
        };

        mats.walkable.diffuseColor = new Color3(0.2, 0.4, 0.8);
        mats.walkable.emissiveColor = new Color3(0.05, 0.1, 0.2);
        mats.obstacle.diffuseColor = new Color3(0.4, 0.4, 0.4);
        
        mats.fog.diffuseColor = new Color3(0.3, 0.3, 0.5);
        mats.fog.alpha = 0.5;

        mats.blue.diffuseColor = new Color3(0.2, 0.4, 1.0);
        mats.blue.emissiveColor = new Color3(0, 0.2, 0.5);
        mats.yellow.diffuseColor = new Color3(1.0, 0.8, 0.2);
        mats.yellow.emissiveColor = new Color3(0.5, 0.4, 0);
        mats.red.diffuseColor = new Color3(1.0, 0.2, 0.2);
        mats.red.emissiveColor = new Color3(0.5, 0, 0);
        mats.confirm.diffuseColor = new Color3(0.2, 1.0, 0.2);
        mats.confirm.emissiveColor = new Color3(0, 0.5, 0);

        tileMeshesRef.current.forEach((mesh, key) => {
            const [x, y] = key.split(',').map(Number);
            const tile = map.tiles.find(t => t.x === x && t.y === y);
            if (!tile) return;

            if (!tile.isVisible && !tile.isExplored) {
                mesh.isVisible = false;
                return;
            }

            mesh.isVisible = true;

            if (pendingMoveCoords && x === pendingMoveCoords.x && y === pendingMoveCoords.y) {
                mesh.material = mats.confirm;
                return;
            }

            const dist = getDistance(currentUnit.currentX, currentUnit.currentY, x, y);
            const sprintRange = currentUnit.moveRange * 2 + 1;

            if (!tile.isVisible) {
                mesh.material = mats.fog;
            } else if (actionMode === 'MOVE') {
                if (dist <= currentUnit.moveRange && currentUnit.currentTU >= 1) {
                    mesh.material = mats.blue;
                } else if (dist <= sprintRange && currentUnit.currentTU >= 2) {
                    mesh.material = mats.yellow;
                } else {
                    mesh.material = tile.type === 'obstacle' ? mats.obstacle : mats.walkable;
                }
            } else if (actionMode === 'SKILL' && selectedSkillId) {
                const skill = currentUnit.learnedSkills.find(s => s.id === selectedSkillId);
                if (skill && dist <= skill.range && skill.range !== -1) {
                    mesh.material = mats.red;
                } else {
                    mesh.material = tile.type === 'obstacle' ? mats.obstacle : mats.walkable;
                }
            } else {
                mesh.material = tile.type === 'obstacle' ? mats.obstacle : mats.walkable;
            }
        });

    }, [actionMode, selectedSkillId, currentUnit, pendingMoveCoords, map.tiles]);

    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;

        const offsetX = -(map.width - 1) / 2;
        const offsetY = -(map.height - 1) / 2;
        const allUnits = [...playerUnits, ...enemyUnits];

        allUnits.forEach(unit => {
            let mesh = unitMeshesRef.current.get(unit.id);
            const targetX = unit.currentX + offsetX;
            const targetZ = unit.currentY + offsetY;

            const isPlayer = playerUnits.some(p => p.id === unit.id);
            const tile = map.tiles.find(t => t.x === unit.currentX && t.y === unit.currentY);
            const isVisible = isPlayer || (tile?.isVisible ?? false);

            if (!mesh) {
                mesh = new Mesh(`unit_root_${unit.id}`, scene);
                mesh.position.y = 0.5;
                mesh.position.x = targetX;
                mesh.position.z = targetZ;

                const sphere = MeshBuilder.CreateSphere(`unit_${unit.id}`, { diameter: 0.7 }, scene);
                sphere.parent = mesh;
                
                const indicator = MeshBuilder.CreateCylinder(`unit_dir_${unit.id}`, { diameterTop: 0, diameterBottom: 0.3, height: 0.4, tessellation: 3 }, scene);
                indicator.parent = mesh;
                indicator.position.z = 0.4;
                indicator.rotation.x = Math.PI / 2;
                
                const mat = new StandardMaterial(`mat_${unit.id}`, scene);
                mat.diffuseColor = isPlayer ? new Color3(0, 1, 0.5) : new Color3(1, 0.2, 0.2);
                sphere.material = mat;
                indicator.material = mat;

                unitMeshesRef.current.set(unit.id, mesh);
            } else {
                if (mesh.position.x !== targetX || mesh.position.z !== targetZ) {
                    const direction = new Vector3(targetX - mesh.position.x, 0, targetZ - mesh.position.z);
                    if (direction.length() > 0.01) {
                        const angle = Math.atan2(direction.x, direction.z);
                        mesh.rotation.y = angle;
                    }
                    animateMovement(mesh, new Vector3(targetX, 0.5, targetZ), scene);
                }
            }

            mesh.isVisible = isVisible;
            mesh.visibility = unit.currentHp <= 0 ? 0.3 : 1.0;
        });
    }, [playerUnits, enemyUnits, map.tiles]);

    const animateMovement = (mesh: Mesh, targetPos: Vector3, scene: Scene) => {
        const frameRate = 30;
        const xSlide = new Animation("xSlide", "position.x", frameRate, Animation.ANIMATIONTYPE_FLOAT, Animation.ANIMATIONLOOPMODE_CONSTANT);
        const zSlide = new Animation("zSlide", "position.z", frameRate, Animation.ANIMATIONTYPE_FLOAT, Animation.ANIMATIONLOOPMODE_CONSTANT);

        xSlide.setKeys([{ frame: 0, value: mesh.position.x }, { frame: 15, value: targetPos.x }]);
        zSlide.setKeys([{ frame: 0, value: mesh.position.z }, { frame: 15, value: targetPos.z }]);

        scene.beginDirectAnimation(mesh, [xSlide, zSlide], 0, 15, false);
    };

    return (
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', touchAction: 'none', outline: 'none' }} />
    );
};

export default TacticalScene;
