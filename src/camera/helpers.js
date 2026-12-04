import { TILE_HEIGHT, TILE_WIDTH } from "../../engine/engine_constants.js";

const DEFAULT_HEALTH_COLOR = "#ffffff";

const HEALTH_THRESHOLDS = [
    { "above": 0.75, "color": "#00ff00" },
    { "above": 0.5, "color": "#ffff00"},
    { "above": 0.25, "color": "#ff8800"},
    { "above": 0, "color": "#ff0000" }
];

export const getHealthColor = function(vitality) {
    let healthColor = DEFAULT_HEALTH_COLOR;

    for(let i = 0; i < HEALTH_THRESHOLDS.length; i++) {
        const { above, color } = HEALTH_THRESHOLDS[i];

        if(vitality >= above) {
            healthColor = color;
            break;
        }
    }
    
    return healthColor;
}

const BLOCK_COUNT = 4;
const BLOCK_WIDTH = 4;
const BLOCK_HEIGHT = 8;
const BLOCK_GAP = 1;
const BLOCK_PIXELS = BLOCK_HEIGHT * BLOCK_COUNT;
const WIDTH = (BLOCK_GAP * (BLOCK_COUNT + 1)) + BLOCK_WIDTH * BLOCK_COUNT;
const HEIGHT = BLOCK_GAP * 2 + BLOCK_HEIGHT;
const OFFSET_X = TILE_WIDTH - 5 - WIDTH;
const OFFSET_Y = TILE_HEIGHT - 5 - HEIGHT;
const BACKGROUND_COLOR = "#000000";

export const drawEntityHealth = function(display, drawX, drawY, vitality) {
    const { context } = display;
    const healthX = drawX + OFFSET_X;
    const healthY = drawY + OFFSET_Y;
    const healthColor = getHealthColor(vitality);

    context.fillStyle = BACKGROUND_COLOR;
    context.fillRect(healthX, healthY, WIDTH, HEIGHT);
    context.fillStyle = healthColor;

    const filledPixels = Math.floor(BLOCK_PIXELS * vitality);
    const fullBlocks = Math.floor(filledPixels / BLOCK_HEIGHT);
    const partialPixels = filledPixels % BLOCK_HEIGHT;

    let blockX = healthX + WIDTH;
    const blockY = healthY + BLOCK_GAP;
    const stepX = BLOCK_WIDTH + BLOCK_GAP;

    for(let i = 0; i < fullBlocks; i++) {
        blockX -= stepX;
        context.fillRect(blockX, blockY, BLOCK_WIDTH, BLOCK_HEIGHT);
    }

    if(partialPixels > 0) {
        blockX -= stepX;
        context.fillRect(blockX, blockY + (BLOCK_HEIGHT - partialPixels), BLOCK_WIDTH, partialPixels);
    }
}