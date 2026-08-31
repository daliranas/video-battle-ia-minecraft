import * as THREE from 'three';
import { BLOCK_TYPES, isSolid } from './constants';

interface Node {
    x: number;
    y: number;
    z: number;
    g: number; // Cost from start
    h: number; // Heuristic to end
    f: number; // Total cost
    parent: Node | null;
}

// Simple Priority Queue implementation for A*
class PriorityQueue {
    nodes: Node[] = [];

    push(node: Node) {
        this.nodes.push(node);
        this.nodes.sort((a, b) => a.f - b.f);
    }

    pop(): Node | undefined {
        return this.nodes.shift();
    }

    isEmpty(): boolean {
        return this.nodes.length === 0;
    }
}

export const findPath = (
    start: THREE.Vector3,
    target: THREE.Vector3,
    getBlock: (x: number, y: number, z: number) => number,
    maxSteps: number = 200
): THREE.Vector3[] | null => {
    const startNode: Node = {
        x: Math.floor(start.x),
        y: Math.floor(start.y),
        z: Math.floor(start.z),
        g: 0,
        h: 0,
        f: 0,
        parent: null
    };

    const targetX = Math.floor(target.x);
    const targetY = Math.floor(target.y);
    const targetZ = Math.floor(target.z);

    const openList = new PriorityQueue();
    const closedSet = new Set<string>();

    openList.push(startNode);

    const getHeuristic = (x: number, y: number, z: number) => {
        return Math.abs(x - targetX) + Math.abs(y - targetY) + Math.abs(z - targetZ); // Manhattan distance
    };

    const isWalkable = (x: number, y: number, z: number) => {
        // Can walk if feet block is not solid and head block is not solid, and there is a block underneath to stand on.
        const feet = getBlock(x, y, z);
        const head = getBlock(x, y + 1, z);
        const ground = getBlock(x, y - 1, z);

        return (!isSolid(feet) || feet === BLOCK_TYPES.AIR) &&
               (!isSolid(head) || head === BLOCK_TYPES.AIR) &&
               (isSolid(ground) && ground !== BLOCK_TYPES.AIR);
    };

    let steps = 0;

    while (!openList.isEmpty() && steps < maxSteps) {
        const current = openList.pop();
        if (!current) break;

        const posKey = `${current.x},${current.y},${current.z}`;

        if (current.x === targetX && current.z === targetZ && Math.abs(current.y - targetY) <= 1) {
            // Path found
            const path: THREE.Vector3[] = [];
            let curr: Node | null = current;
            while (curr) {
                path.push(new THREE.Vector3(curr.x + 0.5, curr.y, curr.z + 0.5));
                curr = curr.parent;
            }
            return path.reverse();
        }

        closedSet.add(posKey);

        // Check neighbors (4 horizontal directions, plus jump up/down)
        const neighbors = [
            { x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 },
            { x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 },
            // Jumps / Drops
            { x: 0, y: 1, z: -1 }, { x: 0, y: 1, z: 1 },
            { x: -1, y: 1, z: 0 }, { x: 1, y: 1, z: 0 },
            { x: 0, y: -1, z: -1 }, { x: 0, y: -1, z: 1 },
            { x: -1, y: -1, z: 0 }, { x: 1, y: -1, z: 0 },
        ];

        for (const dir of neighbors) {
            const nx = current.x + dir.x;
            const ny = current.y + dir.y;
            const nz = current.z + dir.z;
            const nKey = `${nx},${ny},${nz}`;

            if (closedSet.has(nKey)) continue;

            if (isWalkable(nx, ny, nz)) {
                // Cost for moving (penalty for jumping/falling to prefer flat paths)
                const moveCost = dir.y === 0 ? 1 : 1.5;
                const g = current.g + moveCost;
                const h = getHeuristic(nx, ny, nz);

                openList.push({
                    x: nx, y: ny, z: nz,
                    g, h, f: g + h,
                    parent: current
                });
            }
        }
        steps++;
    }

    return null; // No path found within max steps
};
