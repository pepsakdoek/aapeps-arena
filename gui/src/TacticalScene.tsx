import React, { useEffect, useRef } from 'react';
import { Engine, Scene, ArcRotateCamera, Vector3, HemisphericLight, MeshBuilder, StandardMaterial, Color3, ActionManager, ExecuteCodeAction, Mesh, Animation } from '@babylonjs/core';
import type { MapGrid, Unit, TileType } from './core/game_models';

interface TacticalSceneProps {
    map: MapGrid;
    playerUnits: Unit[];
    enemyUnits: Unit[];
    onTileClick: (x: number, y: number) => void;
}

const TacticalScene: React.FC<TacticalSceneProps> = ({ map, playerUnits, enemyUnits, onTileClick }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const sceneRef = useRef<Scene | null>(null);
    const unitMeshesRef = useRef<Map<string, Mesh>>(new Map());

    useEffect(() => {
        if (!canvasRef.current) return;

        const engine = new Engine(canvasRef.current, true);
        const scene = new Scene(engine);
        sceneRef.current = scene;
        scene.clearColor = new Color3(0.05, 0.05, 0.1).toColor4(1);

        const camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 3, 15, Vector3.Zero(), scene);
        camera.attachControl(canvasRef.current, true);

        const light = new HemisphericLight("light", new Vector3(0, 1, 0), scene);
        light.intensity = 0.7;

        // Materials
        const walkableMat = new StandardMaterial("walkableMat", scene);
        walkableMat.diffuseColor = new Color3(0.2, 0.4, 0.8);
        walkableMat.emissiveColor = new Color3(0.05, 0.1, 0.2);

        const obstacleMat = new StandardMaterial("obstacleMat", scene);
        obstacleMat.diffuseColor = new Color3(0.4, 0.4, 0.4);

        const playerMat = new StandardMaterial("playerMat", scene);
        playerMat.diffuseColor = new Color3(0, 1, 0.5);
        playerMat.emissiveColor = new Color3(0, 0.2, 0.1);

        const enemyMat = new StandardMaterial("enemyMat", scene);
        enemyMat.diffuseColor = new Color3(1, 0.2, 0.2);
        enemyMat.emissiveColor = new Color3(0.2, 0, 0);

        const offsetX = -(map.width - 1) / 2;
        const offsetY = -(map.height - 1) / 2;

        // Render Map once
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
            box.material = isObstacle ? obstacleMat : walkableMat;

            if (!isObstacle) {
                box.actionManager = new ActionManager(scene);
                box.actionManager.registerAction(new ExecuteCodeAction(
                    ActionManager.OnPickTrigger,
                    () => onTileClick(tile.x, tile.y)
                ));
            }
        });

        engine.runRenderLoop(() => {
            scene.render();
        });

        window.addEventListener('resize', () => engine.resize());

        return () => {
            engine.dispose();
            unitMeshesRef.current.clear();
        };
    }, []); // Run once

    // Handle Unit Updates (Movement & Status)
    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;

        const offsetX = -(map.width - 1) / 2;
        const offsetY = -(map.height - 1) / 2;
        const allUnits = [...playerUnits, ...enemyUnits];

        // 1. Clean up meshes for units no longer in the game
        const currentIds = new Set(allUnits.map(u => u.id));
        unitMeshesRef.current.forEach((mesh, id) => {
            if (!currentIds.has(id)) {
                mesh.dispose();
                unitMeshesRef.current.delete(id);
            }
        });

        // 2. Create or Update meshes
        allUnits.forEach(unit => {
            let mesh = unitMeshesRef.current.get(unit.id);
            const targetX = unit.currentX + offsetX;
            const targetZ = unit.currentY + offsetY;

            if (!mesh) {
                // Create new mesh
                mesh = MeshBuilder.CreateSphere(`unit_${unit.id}`, { diameter: 0.7 }, scene);
                mesh.position.y = 0.5;
                const isPlayer = playerUnits.some(p => p.id === unit.id);
                
                const mat = new StandardMaterial(`mat_${unit.id}`, scene);
                mat.diffuseColor = isPlayer ? new Color3(0, 1, 0.5) : new Color3(1, 0.2, 0.2);
                mat.emissiveColor = isPlayer ? new Color3(0, 0.2, 0.1) : new Color3(0.2, 0, 0);
                mesh.material = mat;

                mesh.position.x = targetX;
                mesh.position.z = targetZ;
                unitMeshesRef.current.set(unit.id, mesh);
            } else {
                // Animate to new position if it moved
                if (mesh.position.x !== targetX || mesh.position.z !== targetZ) {
                    animateMovement(mesh, new Vector3(targetX, 0.5, targetZ), scene);
                }
            }

            // Handle death visualization
            if (unit.currentHp <= 0) {
                mesh.visibility = 0.3;
                mesh.scaling = new Vector3(0.5, 0.5, 0.5);
            } else {
                mesh.visibility = 1.0;
                mesh.scaling = new Vector3(1, 1, 1);
            }
        });

    }, [playerUnits, enemyUnits]);

    const animateMovement = (mesh: Mesh, targetPos: Vector3, scene: Scene) => {
        const frameRate = 30;
        const xSlide = new Animation("xSlide", "position.x", frameRate, Animation.ANIMATIONTYPE_FLOAT, Animation.ANIMATIONLOOPMODE_CONSTANT);
        const zSlide = new Animation("zSlide", "position.z", frameRate, Animation.ANIMATIONTYPE_FLOAT, Animation.ANIMATIONLOOPMODE_CONSTANT);

        const keyFramesX = [
            { frame: 0, value: mesh.position.x },
            { frame: 15, value: targetPos.x }
        ];
        const keyFramesZ = [
            { frame: 0, value: mesh.position.z },
            { frame: 15, value: targetPos.z }
        ];

        xSlide.setKeys(keyFramesX);
        zSlide.setKeys(keyFramesZ);

        scene.beginDirectAnimation(mesh, [xSlide, zSlide], 0, 15, false);
    };

    return (
        <canvas 
            ref={canvasRef} 
            style={{ width: '100%', height: '100%', touchAction: 'none', outline: 'none' }} 
        />
    );
};

export default TacticalScene;
